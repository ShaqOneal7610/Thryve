import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { useHabits } from '@/context/habits';
import { loadJson, saveJson, StorageKeys } from '@/lib/local-store';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { fetchRemoteSnapshot, pushSnapshot } from '@/lib/sync';

WebBrowser.maybeCompleteAuthSession();

/** How someone uses Thryve: without an account (all on the phone) or signed in. */
export type AccountChoice = 'guest' | 'account';

export type SignInResult =
  | { ok: true; /** They used Thryve as a guest before signing in. */ wasGuest: boolean }
  | { ok: false; message?: string };

type AuthState = {
  configured: boolean;
  hydrated: boolean;
  session: Session | null;
  email: string | null;
  choice: AccountChoice | null;
  /** Whether this phone's habits are synced to the account. */
  syncOn: boolean;
  continueAsGuest: () => void;
  signInWithGoogle: () => Promise<SignInResult>;
  signInWithApple: () => Promise<SignInResult>;
  sendEmailCode: (email: string) => Promise<{ ok: boolean; message?: string }>;
  verifyEmailCode: (email: string, code: string) => Promise<SignInResult>;
  /** Handles a `?code=` that came back through a deep link (magic link or OAuth). */
  completeFromCode: (code: string) => Promise<SignInResult>;
  /** Merges account data into the phone and starts syncing. Never removes anything. */
  startSync: () => Promise<boolean>;
  keepOnPhoneOnly: () => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ ok: boolean; message?: string }>;
};

type SavedAccount = { choice: AccountChoice | null; syncOn: boolean };

const AuthContext = createContext<AuthState | null>(null);

/** Where Google and magic links send people back to: thryve://auth/callback (exp:// in Expo Go). */
export const authRedirectUri = () => makeRedirectUri({ scheme: 'thryve', path: 'auth/callback' });

const notConfigured: SignInResult = {
  ok: false,
  message: 'Sign-in isn’t set up yet. You can continue without an account.',
};

const handledCodes = new Set<string>();

/**
 * Supabase sign-in (Apple, Google, email code) plus guest mode. Guests keep everything on
 * the phone. Signing in later offers to sync; nothing on the phone is ever wiped.
 */
export function AuthProvider({ children }: PropsWithChildren) {
  const { snapshot, mergeIn, hydrated: habitsHydrated } = useHabits();
  const [session, setSession] = useState<Session | null>(null);
  const [choice, setChoice] = useState<AccountChoice | null>(null);
  const [syncOn, setSyncOn] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadJson<SavedAccount>(StorageKeys.account),
      supabase ? supabase.auth.getSession().then(({ data }) => data.session) : null,
    ]).then(([saved, current]) => {
      if (cancelled) return;
      if (saved) {
        setChoice(saved.choice);
        setSyncOn(saved.syncOn);
      }
      setSession(current);
      setHydrated(true);
    });
    const subscription = supabase?.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      cancelled = true;
      subscription?.data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (hydrated) saveJson(StorageKeys.account, { choice, syncOn } satisfies SavedAccount);
  }, [hydrated, choice, syncOn]);

  // While syncing, push changes to the account a moment after they happen.
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId || !syncOn || !habitsHydrated) return;
    const timer = setTimeout(() => {
      pushSnapshot(userId, snapshot).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [userId, syncOn, habitsHydrated, snapshot]);

  const value = useMemo<AuthState>(() => {
    const signedIn = (): SignInResult => {
      const wasGuest = choice === 'guest';
      setChoice('account');
      return { ok: true, wasGuest };
    };

    const completeFromCode = async (code: string): Promise<SignInResult> => {
      if (!supabase) return notConfigured;
      if (handledCodes.has(code)) return { ok: true, wasGuest: choice === 'guest' };
      handledCodes.add(code);
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      return error ? { ok: false, message: 'That sign-in link didn’t work. Try again?' } : signedIn();
    };

    const startSync = async () => {
      const user = (await supabase?.auth.getUser())?.data.user;
      if (!user) return false;
      try {
        const remote = await fetchRemoteSnapshot(user.id);
        const merged = remote ? mergeIn(remote) : snapshot;
        await pushSnapshot(user.id, merged);
        setSyncOn(true);
        return true;
      } catch {
        return false;
      }
    };

    return {
      configured: isSupabaseConfigured,
      hydrated,
      session,
      email: session?.user.email ?? null,
      choice,
      syncOn,
      continueAsGuest: () => setChoice('guest'),
      signInWithGoogle: async () => {
        if (!supabase) return notConfigured;
        const redirectTo = authRedirectUri();
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo, skipBrowserRedirect: true },
        });
        if (error || !data.url) return { ok: false, message: 'Google sign-in isn’t available right now.' };
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (result.type !== 'success') return { ok: false };
        const code = new URL(result.url).searchParams.get('code');
        return code ? completeFromCode(code) : { ok: false, message: 'Google sign-in didn’t finish.' };
      },
      signInWithApple: async () => {
        if (!supabase) return notConfigured;
        try {
          const credential = await AppleAuthentication.signInAsync({
            requestedScopes: [
              AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
              AppleAuthentication.AppleAuthenticationScope.EMAIL,
            ],
          });
          if (!credential.identityToken) return { ok: false };
          const { error } = await supabase.auth.signInWithIdToken({
            provider: 'apple',
            token: credential.identityToken,
          });
          return error ? { ok: false, message: 'Apple sign-in didn’t work. Try again?' } : signedIn();
        } catch {
          // Cancelled by the user, or Apple sign-in isn't available.
          return { ok: false };
        }
      },
      sendEmailCode: async (email) => {
        if (!supabase) return notConfigured;
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: authRedirectUri() },
        });
        return error ? { ok: false, message: 'We couldn’t send a code. Check the address?' } : { ok: true };
      },
      verifyEmailCode: async (email, code) => {
        if (!supabase) return notConfigured;
        const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
        return error ? { ok: false, message: 'That code didn’t match. Try again?' } : signedIn();
      },
      completeFromCode,
      startSync,
      keepOnPhoneOnly: () => setSyncOn(false),
      signOut: async () => {
        await supabase?.auth.signOut();
        setSyncOn(false);
        setChoice('guest');
      },
      deleteAccount: async () => {
        if (!supabase) return notConfigured;
        const { error } = await supabase.rpc('delete_own_account');
        if (error) return { ok: false, message: 'We couldn’t delete your account. Try again?' };
        await supabase.auth.signOut({ scope: 'local' });
        setSyncOn(false);
        setChoice('guest');
        return { ok: true };
      },
    };
  }, [hydrated, session, choice, syncOn, snapshot, mergeIn]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const state = useContext(AuthContext);
  if (!state) throw new Error('useAuth must be used inside <AuthProvider>.');
  return state;
}

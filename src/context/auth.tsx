import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { useHabits } from '@/context/habits';
import { withoutMoods } from '@/data/merge';
import { buildEmpty } from '@/data/seed';
import { loadSaved, saveJson, startFresh, StorageKeys } from '@/lib/local-store';
import { openAccount } from '@/lib/open-account';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  deleteRemoteMoods,
  fetchRemoteSnapshot,
  pushSnapshot,
  replaceRemoteSnapshot,
} from '@/lib/sync';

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
  /** There was a saved sign-in, but it couldn't be read: they can sign in again. */
  signInLost: boolean;
  /** Whether this phone's habits are synced to the account. */
  syncOn: boolean;
  /** Whether check-ins (mood) sync too. Off unless the person turns it on. */
  moodBackupOn: boolean;
  turnOnMoodBackup: () => void;
  /** Stops backing up moods and deletes the check-ins already in the account copy. */
  turnOffMoodBackup: () => Promise<{ ok: boolean; message?: string }>;
  /** Clears this phone and the account copy. */
  deleteEverywhere: () => Promise<{ ok: boolean; message?: string }>;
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

type SavedAccount = { choice: AccountChoice | null; syncOn: boolean; moodBackupOn?: boolean };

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
  const { snapshot, mergeIn, resetTo, hydrated: habitsHydrated } = useHabits();
  const [session, setSession] = useState<Session | null>(null);
  const [choice, setChoice] = useState<AccountChoice | null>(null);
  const [syncOn, setSyncOn] = useState(false);
  const [moodBackupOn, setMoodBackupOn] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Opened as a guest because the saved sign-in couldn't be read. Nothing is saved over the
  // real one until the person signs in, signs out or changes a sync choice themselves.
  const [signInLost, setSignInLost] = useState(false);

  useEffect(() => {
    let cancelled = false;
    openAccount(
      () => loadSaved<SavedAccount>(StorageKeys.account),
      async () => (supabase ? (await supabase.auth.getSession()).data.session : null)
    ).then(({ saved, session: current, asGuest }) => {
      if (cancelled) return;
      if (asGuest) {
        setSignInLost(true);
        setChoice('guest');
      }
      if (saved) {
        setChoice(saved.choice);
        setSyncOn(saved.syncOn);
        // Saves from before the switch existed uploaded check-ins whenever sync was on, so
        // for them it starts on: it should say what's true about the account copy.
        setMoodBackupOn(saved.moodBackupOn ?? saved.syncOn);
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
    if (!hydrated || signInLost) return;
    saveJson(StorageKeys.account, { choice, syncOn, moodBackupOn } satisfies SavedAccount);
  }, [hydrated, signInLost, choice, syncOn, moodBackupOn]);

  // Every write to the account goes through this queue, one at a time, so a push that's
  // still on the network can't land after a delete and bring the deleted data back.
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = <T,>(job: () => Promise<T>): Promise<T> => {
    const next = writes.current.then(job, job);
    writes.current = next.catch(() => {});
    return next;
  };

  // While syncing, push changes to the account a moment after they happen.
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId || !syncOn || !habitsHydrated) return;
    const timer = setTimeout(() => {
      enqueue(() => pushSnapshot(userId, snapshot, { includeMoods: moodBackupOn })).catch(
        () => {}
      );
    }, 1500);
    return () => clearTimeout(timer);
  }, [userId, syncOn, moodBackupOn, habitsHydrated, snapshot]);

  const value = useMemo<AuthState>(() => {
    // The person chose something, so it may be saved again. Text that still can't be read is
    // copied to its backup first; if that fails, the store keeps refusing to replace it.
    const chosen = async () => {
      if (!signInLost) return;
      await loadSaved(StorageKeys.account);
      await startFresh(StorageKeys.account);
      setSignInLost(false);
    };

    const signedIn = (): SignInResult => {
      chosen();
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
        // With mood backup off, moods neither come down from the account nor go up.
        const merged = remote ? mergeIn(moodBackupOn ? remote : withoutMoods(remote)) : snapshot;
        await enqueue(() => pushSnapshot(user.id, merged, { includeMoods: moodBackupOn }));
        setSyncOn(true);
        chosen();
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
      signInLost,
      syncOn,
      moodBackupOn,
      turnOnMoodBackup: () => {
        chosen();
        setMoodBackupOn(true);
      },
      turnOffMoodBackup: async () => {
        if (!userId) {
          if (!syncOn) {
            setMoodBackupOn(false);
            return { ok: true };
          }
          return {
            ok: false,
            message: 'Sign in again to remove your check-ins from your account.',
          };
        }
        setMoodBackupOn(false);
        try {
          await enqueue(() => deleteRemoteMoods(userId));
          return { ok: true };
        } catch {
          // Still in the account, so the switch goes back on: it should say what's true.
          setMoodBackupOn(true);
          return {
            ok: false,
            message:
              'We couldn’t reach your account, so your check-ins are still backed up. Please try again in a moment.',
          };
        }
      },
      deleteEverywhere: async () => {
        if (!userId) return { ok: false, message: 'You’re not signed in.' };
        const cleared = buildEmpty();
        try {
          // The account copy first: if that fails, nothing on the phone is lost either.
          await enqueue(() => replaceRemoteSnapshot(userId, cleared.snapshot));
        } catch {
          return { ok: false, message: 'We couldn’t reach your account. Nothing was deleted.' };
        }
        resetTo(cleared);
        return { ok: true };
      },
      continueAsGuest: () => {
        chosen();
        setChoice('guest');
      },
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
      keepOnPhoneOnly: () => {
        chosen();
        setSyncOn(false);
      },
      signOut: async () => {
        chosen();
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
  }, [hydrated, signInLost, session, userId, choice, syncOn, moodBackupOn, snapshot, mergeIn, resetTo]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const state = useContext(AuthContext);
  if (!state) throw new Error('useAuth must be used inside <AuthProvider>.');
  return state;
}

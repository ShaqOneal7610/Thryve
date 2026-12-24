// Runs in the app and under `node --test`, so keep runtime imports out: types only.
import type { LoadResult } from '@/lib/safe-store';

export type OpenedAccount<Saved, Session> = {
  saved: Saved | null;
  session: Session | null;
  /**
   * The saved sign-in couldn't be read, so this visit runs as a guest. What is saved stays as
   * it is until the person changes something themselves: the next launch may read it.
   */
  asGuest: boolean;
};

const TOO_SLOW = Symbol('too slow');

/**
 * Reads the saved account and session, and always answers: nothing about signing in may stop
 * someone from reaching their habits. Never writes or deletes anything.
 *
 * A session that is only slow (an old token being renewed on a bad connection) isn't
 * unreadable. The app opens without it, and it joins later through `onAuthStateChange`.
 */
export async function openAccount<Saved, Session>(
  loadAccount: () => Promise<LoadResult<Saved>>,
  loadSession: () => Promise<Session | null>,
  patience = 3000
): Promise<OpenedAccount<Saved, Session>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<typeof TOO_SLOW>((resolve) => {
    timer = setTimeout(() => resolve(TOO_SLOW), patience);
  });
  const [account, session] = await Promise.allSettled([
    loadAccount(),
    Promise.race([loadSession(), slow]),
  ]);
  clearTimeout(timer);

  const current =
    session.status === 'fulfilled' && session.value !== TOO_SLOW
      ? (session.value as Session | null)
      : null;
  const accountFailed = account.status === 'rejected' || account.value.status === 'failed';
  if (accountFailed || session.status === 'rejected') {
    return { saved: null, session: current, asGuest: true };
  }
  const saved = account.value.status === 'ok' ? account.value.value : null;
  return { saved, session: current, asGuest: false };
}

import { mergeSnapshots, withoutMoods } from '@/data/merge';
import { supabase } from '@/lib/supabase';
import type { HabitsSnapshot } from '@/types/habits';

/**
 * Account sync: one row per user in `public.user_data` (see docs/supabase-setup.md).
 * Row-level security makes sure each person can only read and write their own row.
 *
 * Mood stays on the phone: check-ins (and Go easy days, which follow a rough check-in)
 * are only uploaded when "Back up my moods" is on.
 */
export async function fetchRemoteSnapshot(userId: string): Promise<HabitsSnapshot | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('user_data')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data?.data as HabitsSnapshot | undefined) ?? null;
}

async function writeRemote(userId: string, snapshot: HabitsSnapshot): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('user_data')
    .upsert({ user_id: userId, data: snapshot, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/**
 * Sends this phone's habits to the account. The push merges with the account copy instead
 * of replacing it, so another phone's ticks and the only-grows counts are never lost.
 */
export async function pushSnapshot(
  userId: string,
  local: HabitsSnapshot,
  { includeMoods }: { includeMoods: boolean }
): Promise<void> {
  if (!supabase) return;
  const outgoing = includeMoods ? local : withoutMoods(local);
  const remote = await fetchRemoteSnapshot(userId);
  await writeRemote(userId, remote ? mergeSnapshots(outgoing, remote) : outgoing);
}

/** Removes every uploaded check-in (and Go easy day) from the account copy. */
export async function deleteRemoteMoods(userId: string): Promise<void> {
  if (!supabase) return;
  const remote = await fetchRemoteSnapshot(userId);
  if (remote) await writeRemote(userId, withoutMoods(remote));
}

/** Replaces the account copy outright. Only for "Delete everywhere". */
export async function replaceRemoteSnapshot(
  userId: string,
  snapshot: HabitsSnapshot
): Promise<void> {
  await writeRemote(userId, snapshot);
}

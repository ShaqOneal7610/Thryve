import { supabase } from '@/lib/supabase';
import type { HabitsSnapshot } from '@/types/habits';

/**
 * Account sync: one row per user in `public.user_data` (see docs/supabase-setup.md).
 * Row-level security makes sure each person can only read and write their own row.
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

export async function pushSnapshot(userId: string, snapshot: HabitsSnapshot): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('user_data')
    .upsert({ user_id: userId, data: snapshot, updated_at: new Date().toISOString() });
  if (error) throw error;
}

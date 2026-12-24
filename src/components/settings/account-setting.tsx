import { router } from 'expo-router';
import { View } from 'react-native';

import { MoodBackupRow } from '@/components/settings/mood-backup-row';
import { SettingsGroup } from '@/components/settings/settings-group';
import { PlainRow } from '@/components/ui/plain-row';
import { useAuth } from '@/context/auth';

/**
 * Account: who's signed in, sync, sign out and delete. Only for people who already have an
 * account; everyone else never sees it, because sign-in is hidden in version 1.
 */
export function AccountSetting() {
  const { session, choice, signInLost, email, syncOn, startSync, signOut } = useAuth();
  if (!session && choice !== 'account' && !signInLost) return null;

  return (
    <SettingsGroup title="Account">
      {!session ? (
        <PlainRow
          title="Sign in"
          detail="Your habits are still on this phone"
          onPress={() => router.push('/account-sign-in')}
        />
      ) : (
        <View>
          <PlainRow
            title={email ?? 'Signed in'}
            detail={syncOn ? 'Your habits sync to this account' : 'Habits stay on this phone only'}
          />
          {syncOn ? (
            <MoodBackupRow />
          ) : (
            <PlainRow
              title="Sync my habits"
              detail="Nothing on this phone is removed"
              onPress={() => startSync()}
            />
          )}
          <PlainRow
            title="Sign out"
            detail="Your habits stay on this phone"
            onPress={() => signOut()}
          />
          <PlainRow title="Delete account" onPress={() => router.push('/delete-account')} />
        </View>
      )}
    </SettingsGroup>
  );
}

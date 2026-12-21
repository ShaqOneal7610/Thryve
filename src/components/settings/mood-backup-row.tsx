import { Alert } from 'react-native';

import { SwitchRow } from '@/components/settings/settings-row';
import { useAuth } from '@/context/auth';

/** What "Back up my moods" uploads, said plainly. */
export const moodBackupDetail =
  'Uploads your check-ins (mood, feeling words and time) and Go easy days to your account. Off: they stay on this phone.';

/**
 * "Back up my moods": off by default. Habits sync without it; check-ins only sync when it's
 * on. Turning it off asks first, then removes the check-ins already in the account copy.
 */
export function MoodBackupRow() {
  const { moodBackupOn, turnOnMoodBackup, turnOffMoodBackup } = useAuth();

  const onChange = (on: boolean) => {
    if (on) {
      turnOnMoodBackup();
      return;
    }
    Alert.alert(
      'Stop backing up your moods?',
      'This removes your check-ins and Go easy days from your account. They stay on this phone. Another phone with Back up my moods on adds its own back.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const result = await turnOffMoodBackup();
            if (!result.ok && result.message) Alert.alert('Not removed yet', result.message);
          },
        },
      ]
    );
  };

  return (
    <SwitchRow
      icon={{ ios: 'face.smiling', android: 'mood', web: 'mood' }}
      title="Back up my moods"
      detail={moodBackupDetail}
      value={moodBackupOn}
      onValueChange={onChange}
    />
  );
}

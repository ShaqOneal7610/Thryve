import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { MoodBackupRow } from '@/components/settings/mood-backup-row';
import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';

type RowProps = {
  icon: IconName;
  title: string;
  detail?: string;
  titleColor?: ThemeColor;
  onPress?: () => void;
  chevron?: boolean;
};

function Row({ icon, title, detail, titleColor = 'text', onPress, chevron }: RowProps) {
  const theme = useTheme();
  const content = (
    <>
      <Icon name={icon} size={22} color="textSecondary" />
      <View style={styles.text}>
        <ThemedText type="callout" themeColor={titleColor}>
          {title}
        </ThemedText>
        {detail ? (
          <ThemedText type="footnote" themeColor="textTertiary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      {chevron ? (
        <Icon
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={16}
          color="textTertiary"
        />
      ) : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.surfaceMuted }]}>
      {content}
    </Pressable>
  );
}

/** Account: who's signed in, sync, sign out and delete. Guests see a quiet way to sign in. */
export function AccountSetting() {
  const { session, email, syncOn, startSync, signOut, configured } = useAuth();

  if (!session) {
    return (
      <View style={styles.wrap}>
        <GroupedList>
          {[
            <Row
              key="sign-in"
              icon={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }}
              title="Sign in"
              titleColor="accentText"
              detail="Keep your habits safe across phones"
              chevron
              onPress={() => router.push('/account-sign-in')}
            />,
          ]}
        </GroupedList>
        <ThemedText type="footnote" themeColor="textTertiary" style={styles.note}>
          {configured
            ? 'You’re using Thryve without an account, so everything stays on this phone.'
            : 'Everything stays on this phone. Accounts aren’t set up yet.'}
        </ThemedText>
      </View>
    );
  }

  return (
    <GroupedList>
      {[
        <Row
          key="email"
          icon={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }}
          title={email ?? 'Signed in'}
          detail={syncOn ? 'Your habits sync to this account' : 'Habits stay on this phone only'}
        />,
        ...(syncOn
          ? [<MoodBackupRow key="moods" />]
          : [
              <Row
                key="sync"
                icon={{ ios: 'arrow.triangle.2.circlepath', android: 'sync', web: 'sync' }}
                title="Sync my habits"
                titleColor="accentText"
                detail="Nothing on this phone is removed"
                onPress={() => startSync()}
              />,
            ]),
        <Row
          key="sign-out"
          icon={{
            ios: 'rectangle.portrait.and.arrow.right',
            android: 'logout',
            web: 'logout',
          }}
          title="Sign out"
          detail="Your habits stay on this phone"
          onPress={() => signOut()}
        />,
        <Row
          key="delete"
          icon={{ ios: 'trash', android: 'delete', web: 'delete' }}
          title="Delete account"
          chevron
          onPress={() => router.push('/delete-account')}
        />,
      ]}
    </GroupedList>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 64,
  },
  text: {
    flex: 1,
    gap: Spacing.xxs,
  },
  note: {
    paddingHorizontal: Spacing.lg,
  },
});

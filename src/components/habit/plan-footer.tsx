import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import type { PlanSentence } from '@/data/sentence';

type PlanFooterProps = {
  plan: PlanSentence;
  archived: boolean;
  onEdit: () => void;
  onBringBack: () => void;
  /** Only for the breathing habit. */
  onBreathe?: () => void;
};

/** The foot of the habit page: the plan as one sentence, and Edit. */
export function PlanFooter({ plan, archived, onEdit, onBringBack, onBreathe }: PlanFooterProps) {
  return (
    <View style={styles.footer}>
      {onBreathe ? (
        <View style={styles.breathe}>
          <Button label="Start breathing" variant="soft" onPress={onBreathe} />
        </View>
      ) : null}
      <View style={styles.row}>
        <View style={styles.sentence}>
          {archived ? (
            <ThemedText type="subhead" themeColor="textSecondary">
              Archived
            </ThemedText>
          ) : null}
          <ThemedText type="plan">
            {plan.cue ? `${plan.cue}\n${plan.action}` : plan.action}
          </ThemedText>
        </View>
        {archived ? (
          <Button label="Bring it back" variant="soft" onPress={onBringBack} />
        ) : (
          <Button label="Edit" variant="soft" accessibilityLabel="Edit this habit" onPress={onEdit} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: 'auto',
    paddingTop: Spacing.xxxl,
    gap: Spacing.xxl,
  },
  breathe: {
    alignItems: 'flex-start',
  },
  // At large text the button drops under the sentence instead of squeezing it.
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: Spacing.lg,
    rowGap: Spacing.lg,
  },
  sentence: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 190,
    gap: Spacing.xs,
  },
});

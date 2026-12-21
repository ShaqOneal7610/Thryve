import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { Layout, Radius, Spacing } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { quizQuestions, reminderFor, suggestHabits, type QuizAnswers } from '@/data/quiz';
import { useTheme } from '@/hooks/use-theme';
import { softTap } from '@/utils/haptics';

const TOTAL = quizQuestions.length;
const ADVANCE_DELAY = 280;

const checkIcon = { ios: 'checkmark', android: 'check', web: 'check' } as const;

/**
 * The habit quiz: eight quick questions, one per screen, then a few habits to try. No score
 * and no grade; it only suggests. Reachable on first launch and again from Settings.
 */
export default function QuizScreen() {
  const theme = useTheme();
  const { onboarded } = usePreferences();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const onResults = step >= TOTAL;

  const back = () => {
    if (step > 0) setStep(step - 1);
    else router.back();
  };

  // Android's back button steps back through the questions rather than leaving the quiz.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 0) return false;
      setStep(step - 1);
      return true;
    });
    return () => sub.remove();
  }, [step]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          onPress={back}
          style={styles.backButton}>
          <Icon
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={22}
            color="textSecondary"
          />
        </Pressable>
        {!onResults ? (
          <Button label="Skip" variant="plain" onPress={() => setStep(step + 1)} />
        ) : null}
      </View>

      {onResults ? (
        <Results answers={answers} retake={onboarded} />
      ) : (
        <Question
          key={step}
          step={step}
          selected={answers[quizQuestions[step].id]}
          onAnswer={(optionId) => {
            softTap();
            setAnswers((current) => ({ ...current, [quizQuestions[step].id]: optionId }));
            setTimeout(() => setStep((s) => (s === step ? s + 1 : s)), ADVANCE_DELAY);
          }}
        />
      )}
    </SafeAreaView>
  );
}

function ProgressBar({ step }: { step: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(step / TOTAL);

  useEffect(() => {
    const target = (step + 1) / TOTAL;
    progress.set(reduceMotion ? target : withTiming(target, { duration: 360 }));
  }, [step, reduceMotion, progress]);

  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`Question ${step + 1} of ${TOTAL}`}
      style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
      <Animated.View style={[styles.fill, { backgroundColor: theme.accent }, fill]} />
    </View>
  );
}

type QuestionProps = {
  step: number;
  selected?: string;
  onAnswer: (optionId: string) => void;
};

function Question({ step, selected, onAnswer }: QuestionProps) {
  const theme = useTheme();
  const question = quizQuestions[step];

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.progress}>
        <ProgressBar step={step} />
        <ThemedText type="footnote" themeColor="textTertiary">
          {step + 1} of {TOTAL}
        </ThemedText>
      </View>

      <Animated.View entering={FadeIn.duration(260)} style={styles.questionBlock}>
        <View style={styles.header}>
          <ThemedText type="title" accessibilityRole="header">
            {question.prompt}
          </ThemedText>
          {question.note ? (
            <ThemedText type="subhead" themeColor="textSecondary">
              {question.note}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.options} accessibilityRole="radiogroup">
          {question.options.map((option) => {
            const isSelected = option.id === selected;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                onPress={() => onAnswer(option.id)}
                style={({ pressed }) => [
                  styles.option,
                  {
                    backgroundColor: isSelected
                      ? theme.accentSoft
                      : pressed
                        ? theme.surfaceMuted
                        : theme.surface,
                    borderColor: isSelected ? theme.accentText : theme.separator,
                  },
                ]}>
                <ThemedText type="body" themeColor={isSelected ? 'accentText' : 'text'}>
                  {option.label}
                </ThemedText>
                {isSelected ? <Icon name={checkIcon} size={18} color="accentText" /> : null}
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

function Results({ answers, retake }: { answers: QuizAnswers; retake: boolean }) {
  const theme = useTheme();
  const { library, setActiveHabits, setHabitActive } = useHabits();
  const { setReminder } = usePreferences();
  const suggestions = useMemo(() => {
    const ids = suggestHabits(answers);
    return ids.flatMap((id) => library.filter((habit) => habit.id === id));
  }, [answers, library]);
  const [chosen, setChosen] = useState<string[]>(() => suggestions.map((habit) => habit.id));

  const start = () => {
    if (retake) {
      // Adds to what's already there; nothing the person built up is removed.
      chosen.forEach((id) => setHabitActive(id, true));
      router.back();
      return;
    }
    setActiveHabits(chosen);
    const reminder = reminderFor(answers);
    if (reminder) setReminder(reminder);
    router.push('/onboarding');
  };

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Animated.View entering={FadeIn.duration(260)} style={styles.resultsBlock}>
        <View style={styles.header}>
          <ThemedText type="largeTitle" accessibilityRole="header">
            Habits you could try
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary">
            A few small ideas from your answers. Turn off any you’d rather skip.
          </ThemedText>
        </View>

        <GroupedList>
          {suggestions.map((habit) => {
            const on = chosen.includes(habit.id);
            return (
              <Pressable
                key={habit.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${habit.title}. ${habit.detail}`}
                onPress={() => {
                  if (!on) softTap();
                  setChosen((current) =>
                    on ? current.filter((id) => id !== habit.id) : [...current, habit.id],
                  );
                }}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: theme.surfaceMuted },
                ]}>
                <Icon name={habit.icon} size={22} color="textSecondary" />
                <View style={styles.rowText}>
                  <ThemedText type="callout">{habit.title}</ThemedText>
                  <ThemedText type="footnote" themeColor="textTertiary">
                    {habit.detail}
                  </ThemedText>
                </View>
                <View
                  style={[
                    styles.check,
                    on
                      ? { backgroundColor: theme.accent, borderColor: theme.accent }
                      : { borderColor: theme.separator },
                  ]}>
                  {on ? (
                    <Icon name={checkIcon} size={14} color="onAccent" weight="bold" />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </GroupedList>

        <ThemedText type="footnote" themeColor="textTertiary" style={styles.disclaimer}>
          This isn’t a medical test. It just picks a few small habits to start with, and you
          can change them any time.
        </ThemedText>
      </Animated.View>

      <View style={styles.actions}>
        <Button
          label={retake ? 'Add these habits' : 'Start with these'}
          disabled={chosen.length === 0}
          onPress={start}
        />
        {retake ? (
          <Button label="Keep my habits as they are" variant="plain" onPress={() => router.back()} />
        ) : null}
      </View>
    </ScrollView>
  );
}

const CHECK = 26;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.screenPadding - Spacing.sm,
    paddingTop: Spacing.sm,
    minHeight: 52,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xxl,
  },
  progress: {
    gap: Spacing.sm,
  },
  track: {
    height: 6,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  questionBlock: {
    gap: Spacing.xxl,
  },
  resultsBlock: {
    gap: Spacing.xl,
  },
  header: {
    gap: Spacing.sm,
  },
  options: {
    gap: Spacing.md,
  },
  option: {
    minHeight: 64,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    paddingHorizontal: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 64,
  },
  rowText: {
    flex: 1,
    gap: Spacing.xxs,
  },
  check: {
    width: CHECK,
    height: CHECK,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimer: {
    paddingHorizontal: Spacing.lg,
  },
  actions: {
    marginTop: 'auto',
    gap: Spacing.xs,
  },
});

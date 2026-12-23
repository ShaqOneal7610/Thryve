import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeSwatch } from '@/components/settings/theme-picker';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { GroupedList } from '@/components/ui/list-row';
import { TimePickerSheet } from '@/components/ui/time-picker-sheet';
import { Layout, Radius, Spacing, ThemeOptions, type ThemeName } from '@/constants/theme';
import { useHabits } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import {
  emptyAnswers,
  faithOptions,
  goalOptions,
  hardestOptions,
  MAX_GOALS,
  minutesOptions,
  reminderFor,
  starterHabitId,
  type QuizAnswers,
} from '@/data/quiz';
import { describeReminder, type Reminder } from '@/data/reminders';
import { pickerStartMinutes } from '@/data/sleep';
import { useTheme } from '@/hooks/use-theme';
import { isQuietTime, requestReminderPermission } from '@/lib/reminder-scheduler';
import { formatClockTime, toDayKey } from '@/utils/date';
import { softTap } from '@/utils/haptics';

const QUESTIONS = 7;
const SUMMARY = QUESTIONS;
const ADVANCE_DELAY = 280;

const checkIcon = { ios: 'checkmark', android: 'check', web: 'check' } as const;

/** The seven questions, in order. Also read out by screen readers when each one opens. */
const PROMPTS = [
  'What would you like more of?',
  'When is your day hardest?',
  'How much time can you give each day?',
  'What time do you usually go to bed?',
  'Would you like gentle reminders?',
  'Would you like faith study in the app?',
  'Pick a look',
] as const;

/** True while a screen reader (TalkBack or VoiceOver) is on. */
function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isScreenReaderEnabled().then((value) => live && setOn(value));
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return on;
}

/** Simple names for the three looks in the quiz. Settings uses the longer ones. */
const LOOK_LABELS: Record<ThemeName, string> = { ink: 'Ink', inkDark: 'Ink dark', sky: 'Sky' };

/**
 * "Let's get to know you": seven quick questions, one per screen, then "Here's your Thryve"
 * with everything the answers set up. Back on every screen, Skip in the corner. Retaking
 * from Settings updates the setup and only ever adds a habit; history is never touched.
 */
export default function QuizScreen() {
  const theme = useTheme();
  const prefs = usePreferences();
  const retake = prefs.onboarded;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>(() => ({
    ...emptyAnswers,
    ...prefs.quizAnswers,
    bedtime: prefs.quizAnswers?.bedtime ?? prefs.bedtime,
    // A retake starts from how things are set up now.
    reminders: prefs.quizAnswers?.reminders ?? (prefs.onboarded ? prefs.reminderOn : null),
    theme: prefs.themeName,
  }));
  // Set when a summary line sends the person back to one question: answering it returns.
  const [editing, setEditing] = useState(false);
  // "Not sure" on the bedtime question, so it can show as the chosen answer.
  const [bedtimeUnsure, setBedtimeUnsure] = useState(false);
  // With a screen reader on, answers don't move on by themselves: a Next button does.
  const screenReader = useScreenReader();
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(advance.current ?? undefined), []);

  // Each new screen is read out, since the question changes in place.
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(
      step === SUMMARY
        ? 'Here’s your Thryve. Tap any line to change it.'
        : `Question ${step + 1} of ${QUESTIONS}. ${PROMPTS[step]}`
    );
  }, [step]);

  const update = (patch: Partial<QuizAnswers>) =>
    setAnswers((current) => ({ ...current, ...patch }));

  const next = () => {
    if (editing) {
      setEditing(false);
      setStep(SUMMARY);
    } else {
      setStep((current) => Math.min(SUMMARY, current + 1));
    }
  };

  /** Records a single-choice answer and moves on after a short beat (not with a screen reader). */
  const choose = (patch: Partial<QuizAnswers>) => {
    softTap();
    update(patch);
    if (screenReader) return;
    const from = step;
    const toSummary = editing;
    clearTimeout(advance.current ?? undefined);
    advance.current = setTimeout(
      () => setStep((current) => (current === from ? (toSummary ? SUMMARY : from + 1) : current)),
      ADVANCE_DELAY
    );
    if (editing) setEditing(false);
  };

  const back = () => {
    if (editing) {
      setEditing(false);
      setStep(SUMMARY);
    } else if (step > 0) setStep(step - 1);
    else router.back();
  };

  // Android's back button steps back through the questions rather than leaving the quiz.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 0 && !editing) return false;
      if (editing) {
        setEditing(false);
        setStep(SUMMARY);
      } else setStep(step - 1);
      return true;
    });
    return () => sub.remove();
  }, [step, editing]);

  const edit = (question: number) => {
    setEditing(true);
    setStep(question);
  };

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
        {step < SUMMARY ? (
          <Button
            label="Skip"
            variant="plain"
            accessibilityHint="Skips the rest of the questions"
            onPress={() => {
              setEditing(false);
              setStep(SUMMARY);
            }}
          />
        ) : null}
      </View>

      {step === SUMMARY ? (
        <Summary answers={answers} update={update} edit={edit} retake={retake} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ProgressDots step={step} />
          <Animated.View key={step} entering={FadeIn.duration(260)} style={styles.questionBlock}>
            <QuestionBody
              step={step}
              answers={answers}
              update={update}
              choose={choose}
              next={next}
              manual={screenReader}
              bedtimeUnsure={bedtimeUnsure}
              setBedtimeUnsure={setBedtimeUnsure}
            />
          </Animated.View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function ProgressDots({ step }: { step: number }) {
  const theme = useTheme();
  return (
    <View
      style={styles.dots}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Progress"
      accessibilityValue={{
        min: 1,
        max: QUESTIONS,
        now: step + 1,
        text: `Question ${step + 1} of ${QUESTIONS}`,
      }}>
      {Array.from({ length: QUESTIONS }, (_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            {
              backgroundColor: index <= step ? theme.accentText : theme.controlBorder,
              width: index === step ? 20 : 8,
            },
          ]}
        />
      ))}
    </View>
  );
}

type BodyProps = {
  step: number;
  answers: QuizAnswers;
  update: (patch: Partial<QuizAnswers>) => void;
  choose: (patch: Partial<QuizAnswers>) => void;
  next: () => void;
  /** No auto-advance (a screen reader is on): single-choice questions get a Next button. */
  manual: boolean;
  bedtimeUnsure: boolean;
  setBedtimeUnsure: (unsure: boolean) => void;
};

function QuestionBody(props: BodyProps) {
  const { step, manual, next } = props;
  return (
    <>
      <QuestionContent {...props} />
      {manual && step >= 1 && step <= 5 ? <Button label="Next" onPress={next} /> : null}
    </>
  );
}

function QuestionContent({
  step,
  answers,
  update,
  choose,
  next,
  bedtimeUnsure,
  setBedtimeUnsure,
}: BodyProps) {
  const prefs = usePreferences();
  const [picking, setPicking] = useState(false);

  switch (step) {
    case 0: {
      return (
        <>
          <Prompt intro="Let’s get to know you" note="Pick up to 2.">
            {PROMPTS[0]}
          </Prompt>
          <View style={styles.options}>
            {goalOptions.map((option) => {
              const selected = answers.goals.includes(option.id);
              return (
                <Choice
                  key={option.id}
                  label={option.label}
                  selected={selected}
                  multiple
                  onPress={() => {
                    softTap();
                    // A third pick takes the place of the first one, so there are never more than 2.
                    const dropped =
                      !selected && answers.goals.length >= MAX_GOALS
                        ? goalOptions.find((goal) => goal.id === answers.goals[0])
                        : undefined;
                    if (dropped) {
                      AccessibilityInfo.announceForAccessibility(
                        `${option.label} picked. ${dropped.label} unpicked, since it's up to 2.`
                      );
                    }
                    update({
                      goals: selected
                        ? answers.goals.filter((goal) => goal !== option.id)
                        : [...answers.goals, option.id].slice(-MAX_GOALS),
                    });
                  }}
                />
              );
            })}
          </View>
          <Button label="Next" onPress={next} />
        </>
      );
    }
    case 1:
      return (
        <>
          <Prompt note="Your one reminder comes around then.">{PROMPTS[1]}</Prompt>
          <Choices
            options={hardestOptions}
            value={answers.hardest}
            onChoose={(hardest) => choose({ hardest })}
          />
        </>
      );
    case 2:
      return (
        <>
          <Prompt>{PROMPTS[2]}</Prompt>
          <Choices
            options={minutesOptions}
            value={answers.minutes}
            onChoose={(minutes) => choose({ minutes })}
          />
        </>
      );
    case 3:
      return (
        <>
          <Prompt note="Quiet hours start then: no reminders after it.">{PROMPTS[3]}</Prompt>
          <View style={styles.options}>
            <Choice
              role="button"
              label={answers.bedtime === null ? 'Choose a time' : formatClockTime(answers.bedtime)}
              accessibilityLabel={
                answers.bedtime === null
                  ? 'Choose a time'
                  : `Bedtime, ${formatClockTime(answers.bedtime)}. Change`
              }
              selected={answers.bedtime !== null}
              onPress={() => setPicking(true)}
            />
            <Choice
              label="Not sure"
              selected={answers.bedtime === null && bedtimeUnsure}
              onPress={() => {
                setBedtimeUnsure(true);
                choose({ bedtime: null });
              }}
            />
          </View>
          <TimePickerSheet
            visible={picking}
            title="Usual bedtime"
            initialMinutes={answers.bedtime ?? pickerStartMinutes}
            confirmLabel="Set bedtime"
            onConfirm={(bedtime) => {
              setBedtimeUnsure(false);
              choose({ bedtime });
            }}
            onClose={() => setPicking(false)}
          />
        </>
      );
    case 4:
      return (
        <>
          <Prompt note="One a day at most, and never at night.">{PROMPTS[4]}</Prompt>
          <Choices
            options={[
              { id: true, label: 'Yes' },
              { id: false, label: 'No' },
            ]}
            value={answers.reminders}
            onChoose={(reminders) => choose({ reminders })}
          />
        </>
      );
    case 5:
      return (
        <>
          <Prompt note="A short daily reading habit. You can change your answer later in Settings.">
            {PROMPTS[5]}
          </Prompt>
          <Choices
            options={faithOptions}
            value={answers.faith}
            onChoose={(faith) => choose({ faith })}
          />
        </>
      );
    default:
      return (
        <>
          <Prompt note="You’ll see it right away.">{PROMPTS[6]}</Prompt>
          <View style={styles.options} accessibilityRole="radiogroup">
            {ThemeOptions.map((option) => (
              <Choice
                key={option.name}
                label={LOOK_LABELS[option.name]}
                selected={answers.theme === option.name}
                leading={<ThemeSwatch name={option.name} />}
                onPress={() => {
                  softTap();
                  // A live preview: the whole quiz switches to the look straight away.
                  prefs.setThemeName(option.name);
                  update({ theme: option.name });
                }}
              />
            ))}
          </View>
          <Button label="Next" onPress={next} />
        </>
      );
  }
}

function Prompt({ intro, note, children }: { intro?: string; note?: string; children: ReactNode }) {
  return (
    <View style={styles.header}>
      {intro ? (
        <ThemedText type="subhead" themeColor="textSecondary">
          {intro}
        </ThemedText>
      ) : null}
      <ThemedText type="title" accessibilityRole="header">
        {children}
      </ThemedText>
      {note ? (
        <ThemedText type="subhead" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Choices<T extends string | number | boolean>({
  options,
  value,
  onChoose,
}: {
  options: { id: T; label: string }[];
  value: T | null;
  onChoose: (id: T) => void;
}) {
  return (
    <View style={styles.options} accessibilityRole="radiogroup">
      {options.map((option) => (
        <Choice
          key={String(option.id)}
          label={option.label}
          selected={option.id === value}
          onPress={() => onChoose(option.id)}
        />
      ))}
    </View>
  );
}

type ChoiceProps = {
  label: string;
  /** What a screen reader says, when it should differ from the label. */
  accessibilityLabel?: string;
  /** A row that opens something (like a time picker) rather than picking an answer. */
  role?: 'button';
  selected: boolean;
  onPress: () => void;
  /** A checkbox (pick several) rather than a radio. */
  multiple?: boolean;
  leading?: ReactNode;
};

/** One big, easy-to-tap answer. */
function Choice({
  label,
  accessibilityLabel,
  role,
  selected,
  onPress,
  multiple,
  leading,
}: ChoiceProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={role ?? (multiple ? 'checkbox' : 'radio')}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={role ? undefined : multiple ? { checked: selected } : { selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: selected
            ? theme.accentSoft
            : pressed
              ? theme.surfaceMuted
              : theme.surface,
          borderColor: selected ? theme.accentText : theme.controlBorder,
        },
      ]}>
      {leading}
      <ThemedText
        type="body"
        themeColor={selected ? 'accentText' : 'text'}
        style={styles.optionLabel}>
        {label}
      </ThemedText>
      {selected ? <Icon name={checkIcon} size={18} color="accentText" /> : null}
    </Pressable>
  );
}

type SummaryProps = {
  answers: QuizAnswers;
  update: (patch: Partial<QuizAnswers>) => void;
  edit: (question: number) => void;
  retake: boolean;
};

/** "Here's your Thryve": what the answers set up. Every line can be changed with a tap. */
function Summary({ answers, update, edit, retake }: SummaryProps) {
  const prefs = usePreferences();
  const { library, setActiveHabits, setHabitActive } = useHabits();
  const [picking, setPicking] = useState<'bedtime' | 'reminder' | null>(null);
  const [reminderTime, setReminderTime] = useState<Reminder | null>(null);
  const [saving, setSaving] = useState(false);

  const habit = useMemo(() => {
    const id = starterHabitId(answers);
    return library.find((item) => item.id === id) ?? library[0];
  }, [answers, library]);
  // "Not sure" keeps a bedtime chosen before (on a retake); a new user has none yet.
  const bedtime = answers.bedtime ?? prefs.bedtime;
  // On a retake with the same hardest time, the reminder the person already has stays.
  const keepCurrent =
    retake && prefs.reminderOn && answers.hardest === (prefs.quizAnswers?.hardest ?? null);
  const reminder =
    reminderTime ??
    (keepCurrent ? prefs.reminder : reminderFor(answers.hardest, bedtime, prefs.wakeTime));
  const remindersOn = answers.reminders === true;
  // A time picked by hand (or kept from before) can fall in quiet hours: say so plainly.
  const reminderQuiet = remindersOn && isQuietTime(reminder.minutes, bedtime, prefs.wakeTime);
  const look = answers.theme ?? prefs.themeName;
  // A Yes to faith study adds it as the second habit: never more than two on day one.
  const faithHabit =
    answers.faith === 'yes' && habit.id !== 'faith'
      ? library.find((item) => item.id === 'faith')
      : undefined;

  const finish = async () => {
    softTap();
    setSaving(true);
    if (remindersOn) await requestReminderPermission().catch(() => false);
    prefs.setQuizAnswers({ ...answers, theme: look });
    prefs.setThemeName(look);
    if (bedtime !== null) prefs.setBedtime(bedtime);
    if (answers.reminders !== null || !retake) {
      prefs.setReminderOn(remindersOn);
      if (remindersOn) prefs.setReminder(reminder);
    }
    if (retake) {
      // Adds the habit; nothing already there is removed, and history stays as it is.
      setHabitActive(habit.id, true);
      // Faith study shows only for a Yes. Switching it off keeps its history.
      if (faithHabit) setHabitActive(faithHabit.id, true);
      else if (answers.faith !== null && answers.faith !== 'yes') setHabitActive('faith', false);
      router.back();
      return;
    }
    setActiveHabits(faithHabit ? [habit.id, faithHabit.id] : [habit.id]);
    if (!prefs.firstUsedOn) prefs.setFirstUsedOn(toDayKey(new Date()));
    prefs.setOnboarded(true);
    router.replace('/');
  };

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Animated.View entering={FadeIn.duration(260)} style={styles.questionBlock}>
        <View style={styles.header}>
          <ThemedText type="largeTitle" accessibilityRole="header">
            Here’s your Thryve
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary">
            Tap any line to change it.
          </ThemedText>
        </View>

        <GroupedList>
          {[
            <SummaryLine
              key="habit"
              icon={habit.icon}
              label="Your starter habit"
              value={habit.title}
              detail={
                habit.tinyAction ? `On busy days: ${habit.tinyAction.toLowerCase()}` : undefined
              }
              onPress={() => edit(0)}
            />,
            ...(faithHabit
              ? [
                  <SummaryLine
                    key="faith"
                    icon={faithHabit.icon}
                    label="Faith study"
                    value={faithHabit.title}
                    onPress={() => edit(5)}
                  />,
                ]
              : []),
            <SummaryLine
              key="reminder"
              icon={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
              label="Reminder"
              value={remindersOn ? describeReminder(reminder) : 'No reminder'}
              detail={
                reminderQuiet
                  ? 'That’s in quiet hours, so it won’t arrive. Tap to choose another time.'
                  : undefined
              }
              onPress={() => (remindersOn ? setPicking('reminder') : edit(4))}
            />,
            <SummaryLine
              key="bedtime"
              icon={{ ios: 'moon', android: 'bedtime', web: 'bedtime' }}
              label="Bedtime"
              value={bedtime === null ? 'Not set yet' : formatClockTime(bedtime)}
              detail={bedtime === null ? undefined : 'Quiet hours start then'}
              onPress={() => setPicking('bedtime')}
            />,
            <SummaryLine
              key="look"
              icon={{ ios: 'paintpalette', android: 'palette', web: 'palette' }}
              label="Look"
              value={LOOK_LABELS[look]}
              onPress={() => edit(6)}
            />,
          ]}
        </GroupedList>

        <ThemedText type="footnote" themeColor="textTertiary" style={styles.note}>
          {retake
            ? 'All your history stays. Your habits only change where your answers did.'
            : `${faithHabit ? 'Two habits are' : 'One habit is'} plenty to start. You can add more from Home, or retake this from Settings.`}
        </ThemedText>
      </Animated.View>

      <View style={styles.actions}>
        <Button label="Looks good" disabled={saving} onPress={finish} />
      </View>

      <TimePickerSheet
        visible={picking === 'bedtime'}
        title="Usual bedtime"
        initialMinutes={bedtime ?? pickerStartMinutes}
        confirmLabel="Set bedtime"
        onConfirm={(minutes) => update({ bedtime: minutes })}
        onClose={() => setPicking(null)}
      />
      <TimePickerSheet
        visible={picking === 'reminder'}
        title="Reminder time"
        initialMinutes={reminder.minutes}
        confirmLabel="Set reminder"
        onConfirm={(minutes) => setReminderTime({ anchor: 'time', minutes })}
        onClose={() => setPicking(null)}
      />
    </ScrollView>
  );
}

type SummaryLineProps = {
  icon: IconName;
  label: string;
  value: string;
  detail?: string;
  onPress: () => void;
};

function SummaryLine({ icon, label, value, detail, onPress }: SummaryLineProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}${detail ? `. ${detail}` : ''}`}
      accessibilityHint="Change this"
      onPress={onPress}
      style={({ pressed }) => [styles.line, pressed && { backgroundColor: theme.surfaceMuted }]}>
      <Icon name={icon} size={22} color="textSecondary" />
      <View style={styles.lineText}>
        <ThemedText type="footnote" themeColor="textSecondary">
          {label}
        </ThemedText>
        <ThemedText type="headline">{value}</ThemedText>
        {detail ? (
          <ThemedText type="footnote" themeColor="textTertiary">
            {detail}
          </ThemedText>
        ) : null}
      </View>
      <Icon
        name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        size={16}
        color="textTertiary"
      />
    </Pressable>
  );
}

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
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: Radius.full,
  },
  questionBlock: {
    gap: Spacing.xxl,
  },
  header: {
    gap: Spacing.sm,
  },
  options: {
    gap: Spacing.md,
  },
  option: {
    minHeight: 64,
    // Answers are controls, so they take the control radius, not the card one.
    borderRadius: Radius.md,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  optionLabel: {
    flex: 1,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    minHeight: 64,
  },
  lineText: {
    flex: 1,
    gap: Spacing.xxs,
  },
  note: {
    paddingHorizontal: Spacing.xs,
  },
  actions: {
    marginTop: 'auto',
  },
});

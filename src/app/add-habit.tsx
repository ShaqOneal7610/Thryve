import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  TextInput,
  type Text,
  View,
} from 'react-native';
import Animated, { FadeIn, LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChoiceChips } from '@/components/add-habit/choice-chips';
import {
  CUES,
  ideaFor,
  ideasFor,
  restDaysForTarget,
  sameCue,
  savedPlan,
  tidyAction,
  tidyCue,
  withCue,
} from '@/components/add-habit/plan-text';
import { SentenceInput, type Part } from '@/components/add-habit/sentence-input';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { CloseGlyph, LessGlyph, MoreGlyph } from '@/components/ui/glyphs';
import { IconButton } from '@/components/ui/icon-button';
import { Layout, Spacing, Typography } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { useHabits, type HabitChanges } from '@/context/habits';
import { usePreferences } from '@/context/preferences';
import { DEFAULT_WEEKLY_TARGET, habitLibrary, targetFor } from '@/data/habits';
import { joinCue, titleOf, type CueParts } from '@/data/sentence';
import { useTheme } from '@/hooks/use-theme';
import type { Habit } from '@/types/habits';
import { closeScreen as close } from '@/utils/close-screen';
import { softTap } from '@/utils/haptics';
import { moveFocusTo } from '@/utils/move-focus';

/** How long a picked cue stays on show before the ideas for the second half come in. */
const NEXT_PART_DELAY = 450;

const libraryTitleOf = (id: string) => habitLibrary.find((habit) => habit.id === id)?.title;

/**
 * One habit as one if-then sentence: "After my last class, I will walk outside." If-then
 * plans are the best-supported habit technique. `?id=` edits that habit instead, and
 * before the first habit exists this is the last step of first launch.
 */
export default function AddHabitScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { library } = useHabits();
  const habit = id ? library.find((item) => item.id === id) : undefined;
  if (id && !habit) return <Redirect href="/" />;
  return <HabitForm key={id ?? 'new'} habit={habit} />;
}

type Plan = {
  cue: CueParts;
  action: string;
  /** Null until it's typed: then the idea's own tiny version is used. */
  tiny: string | null;
  target: number;
};

function planFor(habit?: Habit): Plan {
  if (!habit) {
    return {
      cue: { lead: 'After', moment: '' },
      action: '',
      tiny: null,
      target: DEFAULT_WEEKLY_TARGET,
    };
  }
  return { ...savedPlan(habit, libraryTitleOf(habit.id)), target: targetFor(habit) };
}

function HabitForm({ habit }: { habit?: Habit }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const {
    habits, archived, log, isActive, addCustomHabit, updateHabit, setHabitActive, setActiveHabits, ledger,
  } = useHabits();
  const { choice, continueAsGuest } = useAuth();
  const { onboarded, firstUsedOn, setOnboarded, setFirstUsedOn } = usePreferences();

  const [start] = useState(() => planFor(habit));
  // Kept together: leaving the cue field and tapping a chip can happen in the same moment.
  const [words, setWords] = useState({ cue: start.cue, action: start.action, tapped: false });
  const { cue, action } = words;
  const [typedTiny, setTypedTiny] = useState(start.tiny);
  const [typedTarget, setTarget] = useState<number | null>(null);

  /** Which half of the sentence the chips are for. */
  const [part, setPart] = useState<Part>('cue');
  const [focused, setFocused] = useState<Part | null>(null);
  const [picks, setPicks] = useState({ cue: 0, action: 0 });
  const [asking, setAsking] = useState<'leave' | 'archive' | null>(null);

  const cueRef = useRef<ComponentRef<typeof TextInput>>(null);
  const actionRef = useRef<ComponentRef<typeof TextInput>>(null);
  const headingRef = useRef<ComponentRef<typeof Text>>(null);
  const questionRef = useRef<ComponentRef<typeof Text>>(null);
  const nextPart = useRef<ReturnType<typeof setTimeout>>(undefined);
  const finished = useRef(false);

  const idea = habit ? undefined : ideaFor(action);
  /** The breathing habit, when it's on the list or was before: its own choices are kept. */
  const saved = idea?.libraryId
    ? [...habits, ...archived].find((item) => item.id === idea.libraryId)
    : undefined;
  // Renamed, it's another habit by now. Then this one is made new, beside it.
  const renamed = !!saved && saved.title !== libraryTitleOf(saved.id);
  const existing = renamed ? undefined : saved;
  const tiny = typedTiny ?? existing?.tinyAction ?? idea?.tiny ?? '';
  const target = typedTarget ?? (existing ? targetFor(existing) : start.target);
  const tidy = { cue: tidyCue(cue), action: tidyAction(action) };
  const ideas = ideasFor(tidy.cue);
  // A habit made before cues existed can still be saved without one.
  const ready = !!titleOf(tidy.action) && (!!tidy.cue.moment || (!!habit && !start.cue.moment));
  const changed =
    !sameCue(tidy.cue, tidyCue(start.cue)) ||
    tidy.action !== tidyAction(start.action) ||
    typedTiny !== start.tiny ||
    target !== start.target;

  const { scrollRef, scroll, keyboardUp } = useKeyboardScroll();

  useEffect(() => () => clearTimeout(nextPart.current), []);

  const ask = (question: 'leave' | 'archive') => {
    Keyboard.dismiss();
    setAsking(question);
    moveFocusTo(questionRef);
  };
  const stay = () => {
    setAsking(null);
    moveFocusTo(headingRef);
  };
  const leave = () => {
    if (changed) ask('leave');
    else close();
  };

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (asking) {
        setAsking(null);
        return true;
      }
      if (!changed) return false;
      Keyboard.dismiss();
      setAsking('leave');
      moveFocusTo(questionRef);
      return true;
    });
    return () => back.remove();
  }, [asking, changed]);

  const goTo = (next: Part) => {
    clearTimeout(nextPart.current);
    setAsking(null);
    setPart(next);
  };

  const pickCue = (index: number) => {
    softTap();
    goTo('cue');
    const next = withCue(words, CUES[index], !!habit);
    setWords(next);
    setPicks((now) => ({ ...now, cue: now.cue + 1 }));
    Keyboard.dismiss();
    if (!tidyAction(next.action)) {
      nextPart.current = setTimeout(() => {
        setPart('action');
        moveFocusTo(headingRef);
      }, NEXT_PART_DELAY);
    }
  };
  const pickIdea = (index: number) => {
    softTap();
    goTo('action');
    setWords((now) => ({ ...now, action: ideas[index].action, tapped: true }));
    setPicks((now) => ({ ...now, action: now.action + 1 }));
    Keyboard.dismiss();
  };

  const changeTarget = (next: number) => {
    softTap();
    setAsking(null);
    setTarget(next);
    // Android reads the live region; iOS needs telling.
    if (process.env.EXPO_OS === 'ios') AccessibilityInfo.announceForAccessibility(daysText(next));
  };

  const save = () => {
    // A second tap while the screen closes must not make a second habit.
    if (!ready || finished.current) return;
    finished.current = true;
    softTap();
    Keyboard.dismiss();

    if (habit) {
      const changes: HabitChanges = {};
      if (!sameCue(tidy.cue, tidyCue(start.cue))) changes.cue = joinCue(tidy.cue);
      // Only new words rename it, so "10-minute walk" survives a change of cue.
      if (tidy.action !== tidyAction(start.action)) changes.title = titleOf(tidy.action);
      if (tiny !== start.tiny) changes.tinyAction = tiny.trim();
      if (target !== start.target) {
        changes.weeklyTarget = target;
        changes.restDaysPerWeek = restDaysForTarget(target);
      }
      updateHabit(habit.id, changes);
      close();
      return;
    }

    const title = titleOf(tidy.action);
    const plan = {
      cue: joinCue(tidy.cue),
      tinyAction: tiny.trim() || idea?.tiny || '',
      weeklyTarget: target,
      restDaysPerWeek: restDaysForTarget(target),
    };
    let id = renamed ? undefined : idea?.libraryId;
    if (id) {
      // Already on the list, or archived earlier: the same habit, with its days.
      updateHabit(id, plan);
      setHabitActive(id, true);
    } else {
      id = addCustomHabit({ title, ...plan });
    }

    // Older versions started three habits before setup was finished. Nobody chose those.
    if (!onboarded && Object.values(log).every((done) => done.length === 0)) {
      setActiveHabits([...habits.filter((item) => item.custom).map((item) => item.id), id]);
    }

    if (!onboarded) {
      if (choice === null) continueAsGuest();
      if (!firstUsedOn) setFirstUsedOn(ledger.today);
      setOnboarded(true);
      router.replace('/');
      return;
    }
    router.dismissTo('/');
  };

  const archive = () => {
    if (!habit || finished.current) return;
    finished.current = true;
    softTap();
    setHabitActive(habit.id, false);
    router.dismissTo('/');
  };

  const heading =
    part === 'action' ? 'What will you do?' : cue.lead === 'When' ? 'When?' : `${cue.lead} what?`;
  const question = asking ? QUESTIONS[asking] : null;

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, { backgroundColor: theme.background }]}>
      {/* The screen underneath may have set its own over the big face. */}
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <ScrollView
        ref={scrollRef}
        {...scroll.view}
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(Spacing.xl, insets.top + Spacing.sm) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <IconButton label="Close" onPress={leave} style={styles.close}>
          <CloseGlyph color="text" />
        </IconButton>
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={habit ? 'Edit habit' : 'New habit'}
          style={styles.title}
        />

        <SentenceInput
          cue={cue}
          action={action}
          part={part}
          focused={focused}
          picks={picks}
          cueRef={cueRef}
          actionRef={actionRef}
          onChangeCue={(moment) =>
            // Starting over also drops a "When" that came with a chip.
            setWords((now) => ({
              ...now,
              cue: { lead: moment ? now.cue.lead : 'After', moment },
            }))
          }
          onChangeAction={(text) => setWords((now) => ({ ...now, action: text, tapped: false }))}
          onPick={(next) => {
            goTo(next);
            (next === 'cue' ? cueRef : actionRef).current?.focus();
          }}
          onFocus={(next) => {
            goTo(next);
            setFocused(next);
            scroll.show(next);
          }}
          onBlur={(left) => {
            setFocused((now) => (now === left ? null : now));
            setWords((now) =>
              left === 'cue'
                ? withCue(now, tidyCue(now.cue), !!habit)
                : { ...now, action: tidyAction(now.action) }
            );
          }}
          onLayout={scroll.onSentence}
        />

        <Animated.View key={part} entering={reduceMotion ? undefined : FadeIn.duration(220)}>
          <ThemedText
            ref={headingRef}
            type="label"
            themeColor="textSecondary"
            accessibilityRole="header"
            style={styles.heading}>
            {heading}
          </ThemedText>
          {part === 'cue' ? (
            <ChoiceChips
              label={heading}
              choices={CUES.map((item) => item.moment)}
              selected={CUES.findIndex((item) => sameCue(item, tidy.cue))}
              onSelect={pickCue}
            />
          ) : ideas.length > 0 ? (
            <ChoiceChips
              label={heading}
              choices={ideas.map((item) => item.action)}
              selected={ideas.findIndex((item) => item === ideaFor(action, ideas))}
              onSelect={pickIdea}
            />
          ) : (
            <ThemedText type="body" themeColor="textSecondary">
              Something small you can do right then.
            </ThemedText>
          )}
        </Animated.View>
        {existing ? (
          <ThemedText type="footnote" themeColor="textSecondary" style={styles.note}>
            {isActive(existing.id)
              ? 'This one is already on your list. Starting it here changes when you do it.'
              : 'You had this one before. Starting it brings it back with its days.'}
          </ThemedText>
        ) : null}

        <View style={styles.tiny} onLayout={scroll.onTiny}>
          <ThemedText type="label" themeColor="textSecondary">
            Tiny version for hard days
          </ThemedText>
          <TextInput
            value={tiny}
            onChangeText={setTypedTiny}
            onFocus={() => {
              setAsking(null);
              scroll.show('tiny');
            }}
            placeholder="Something that takes a minute"
            placeholderTextColor={theme.textQuiet}
            selectionColor={theme.text}
            maxLength={Math.max(40, tiny.length)}
            returnKeyType="done"
            accessibilityLabel="Tiny version for hard days"
            style={[styles.input, { color: theme.text, borderBottomColor: theme.text }]}
          />
        </View>

        {/* Out of the way while the archive question covers this part of the screen. */}
        <View style={[styles.days, asking === 'archive' && styles.away]}>
          <ThemedText type="row" accessibilityLiveRegion="polite" style={styles.daysText}>
            {daysText(target)}
          </ThemedText>
          <IconButton
            label="Fewer days"
            soft
            disabled={target <= 1}
            onPress={() => changeTarget(target - 1)}>
            <LessGlyph color="text" />
          </IconButton>
          <IconButton
            label="More days"
            soft
            disabled={target >= 7}
            onPress={() => changeTarget(target + 1)}>
            <MoreGlyph color="text" />
          </IconButton>
        </View>

        {habit && isActive(habit.id) && asking !== 'archive' ? (
          <View style={styles.archive}>
            <Button label="Archive this habit" variant="plain" onPress={() => ask('archive')} />
          </View>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: keyboardUp
              ? Spacing.md
              : Math.max(Spacing.xxxl, insets.bottom + Spacing.lg),
          },
        ]}>
        <LayoutAnimationConfig skipEntering>
          {question ? (
            <Animated.View
              key={asking}
              entering={reduceMotion ? undefined : FadeIn.duration(220)}
              style={styles.question}>
              <ThemedText ref={questionRef} type="row" accessibilityRole="header">
                {question.title}
              </ThemedText>
              {question.line ? (
                <ThemedText type="body" themeColor="textSecondary">
                  {question.line}
                </ThemedText>
              ) : null}
              <View style={styles.answers}>
                {asking === 'leave' ? (
                  <>
                    <Button label="Keep editing" onPress={stay} />
                    <Button label="Discard" variant="plain" onPress={close} />
                  </>
                ) : (
                  <>
                    <Button label="Archive" onPress={archive} />
                    <Button label="Keep it" variant="plain" onPress={stay} />
                  </>
                )}
              </View>
            </Animated.View>
          ) : (
            <Button
              label={habit ? 'Save changes' : 'Start this habit'}
              disabled={!ready}
              accessibilityHint={ready ? undefined : 'Fill in both parts of the sentence first'}
              onPress={save}
            />
          )}
        </LayoutAnimationConfig>
      </View>
    </KeyboardAvoidingView>
  );
}

const QUESTIONS = {
  leave: { title: 'Leave without saving?', line: null },
  archive: {
    title: 'Archive this habit?',
    line: 'Its days are kept. You can bring it back in Settings.',
  },
} as const;

const daysText = (target: number) => (target === 1 ? '1 day a week' : `${target} days a week`);

type Spot = Part | 'tiny';

/** Keeps the part being typed in view above the keyboard, on both platforms. */
function useKeyboardScroll() {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [keyboardUp, setKeyboardUp] = useState(false);
  const spots = useRef({ cue: 0, action: 0, tiny: 0 });
  const viewport = useRef(0);
  const current = useRef<Spot | null>(null);

  const reveal = () => {
    if (!current.current) return;
    // Bottom of the part, with a little air under it.
    const bottom = spots.current[current.current] + Spacing.lg;
    scrollRef.current?.scrollTo({ y: Math.max(0, bottom - viewport.current), animated: true });
  };

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setKeyboardUp(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      current.current = null;
      setKeyboardUp(false);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  return {
    scrollRef,
    keyboardUp,
    scroll: {
      view: {
        onLayout: (event: { nativeEvent: { layout: { height: number } } }) => {
          const { height } = event.nativeEvent.layout;
          const shrank = height < viewport.current;
          viewport.current = height;
          // The keyboard just took the bottom of the screen.
          if (shrank) reveal();
        },
      },
      show: (spot: Spot) => {
        current.current = spot;
        reveal();
      },
      onSentence: (event: { nativeEvent: { layout: { y: number; height: number } } }) => {
        const { y, height } = event.nativeEvent.layout;
        spots.current.cue = y + height / 2;
        spots.current.action = y + height;
      },
      onTiny: (event: { nativeEvent: { layout: { y: number; height: number } } }) => {
        const { y, height } = event.nativeEvent.layout;
        spots.current.tiny = y + height;
      },
    },
  };
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Spacing.xxl,
  },
  close: {
    marginLeft: -14,
  },
  title: {
    height: Spacing.xl,
  },
  heading: {
    // The picture's 15 px lines are 1 px taller than ours.
    marginTop: Spacing.xl + 1,
    marginBottom: Spacing.md,
  },
  note: {
    marginTop: Spacing.md,
  },
  tiny: {
    marginTop: Spacing.xxxl + 1,
  },
  input: {
    ...Typography.row,
    // A set line height clips typed text on iPhone.
    lineHeight: undefined,
    minHeight: 48,
    padding: 0,
    borderBottomWidth: 2,
    outlineColor: 'transparent',
  },
  days: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  away: {
    opacity: 0,
    pointerEvents: 'none',
  },
  daysText: {
    flex: 1,
  },
  archive: {
    marginTop: Spacing.xxl,
    alignItems: 'flex-start',
    marginLeft: -Spacing.lg,
  },
  footer: {
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Spacing.sm,
  },
  question: {
    paddingTop: Spacing.xxl,
    gap: Spacing.xs,
  },
  answers: {
    marginTop: Spacing.lg,
    gap: Spacing.xs,
  },
});

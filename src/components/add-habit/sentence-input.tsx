import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  FadeInDown,
  LayoutAnimationConfig,
  useReducedMotion,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Layout, Typography } from '@/constants/theme';
import type { CueParts } from '@/data/sentence';
import { useTheme } from '@/hooks/use-theme';

export type Part = 'cue' | 'action';

type Input = ComponentRef<typeof TextInput>;

const MAX_LENGTH = 40;
/** Room for one long word ("something") at the sentence size, so it never breaks in two. */
const LONG_WORD = 200;

const PLACEHOLDER: Record<Part, string> = {
  cue: 'something you already do',
  action: 'do one small thing',
};

/** The pieces of the sentence, bottom layer first. The fixed words sit on top and take taps. */
type Piece = Part | 'will' | 'lead';

type SentenceInputProps = {
  cue: CueParts;
  action: string;
  focused: Part | null;
  /** The part being filled in. */
  part: Part;
  /** Goes up each time a chip fills a part, so the new words can fade in. */
  picks: Record<Part, number>;
  cueRef: RefObject<Input | null>;
  actionRef: RefObject<Input | null>;
  onChangeCue: (moment: string) => void;
  onChangeAction: (action: string) => void;
  /** Tapping either part of the sentence. */
  onPick: (part: Part) => void;
  onFocus: (part: Part) => void;
  onBlur: (part: Part) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
};

/**
 * "After my last class, I will walk outside.", typed straight into the sentence.
 *
 * The sentence is one real paragraph, so it wraps like one. Two see-through text inputs lie
 * under it: they hold the keyboard focus and are what screen readers use. The paragraph is
 * drawn once per piece with the other pieces see-through, which lets one piece fade in
 * without breaking the line wrapping.
 */
export function SentenceInput({
  cue,
  action,
  focused,
  part,
  picks,
  cueRef,
  actionRef,
  onChangeCue,
  onChangeAction,
  onPick,
  onFocus,
  onBlur,
  onLayout,
}: SentenceInputProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const screenReader = useScreenReader();

  // The second half arrives once the first has something in it.
  const showAction = !!cue.moment.trim() || !!action.trim() || part === 'action';
  const pieces: Piece[] = showAction ? ['cue', 'action', 'will', 'lead'] : ['cue', 'lead'];
  const maxScale = Math.min(2, Math.max(1.2, (width - Layout.screenPadding * 2) / LONG_WORD));

  const words = (piece: Part, value: string, shown: boolean) => {
    const empty = !value.trim();
    const marked = focused === piece || (empty && part === piece);
    return (
      <Text
        onPress={() => onPick(piece)}
        style={[
          { color: !shown ? 'transparent' : empty ? theme.textQuiet : theme.text },
          shown && marked && styles.marked,
        ]}>
        {empty ? PLACEHOLDER[piece] : value}
      </Text>
    );
  };
  const paragraph = (piece: Piece) => {
    const quiet = (own: Piece) => ({ color: own === piece ? theme.textQuiet : 'transparent' });
    const mark = (own: Part, empty: boolean) => ({
      color: own !== piece ? 'transparent' : empty ? theme.textQuiet : theme.text,
    });
    return (
      <ThemedText type="sentence" suppressHighlighting maxFontSizeMultiplier={maxScale}>
        <Text onPress={() => onPick('cue')} style={quiet('lead')}>
          {`${cue.lead} `}
        </Text>
        {words('cue', cue.moment, piece === 'cue')}
        <Text style={mark('cue', !cue.moment.trim())}>,</Text>
        {showAction ? (
          <>
            <Text onPress={() => onPick('action')} style={quiet('will')}>
              {' I\u00A0will '}
            </Text>
            {words('action', action, piece === 'action')}
            <Text style={mark('action', !action.trim())}>.</Text>
          </>
        ) : null}
      </ThemedText>
    );
  };

  const appear = reduceMotion
    ? undefined
    : FadeInDown.duration(280).withInitialValues({ opacity: 0, transform: [{ translateY: 10 }] });

  const input = {
    caretHidden: true,
    autoCapitalize: 'none',
    selectionColor: 'transparent',
    underlineColorAndroid: 'transparent',
    allowFontScaling: false,
    style: styles.input,
  } as const;

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      {/* Touches go to the words. A screen reader taps the inputs themselves. */}
      <View style={[StyleSheet.absoluteFill, { pointerEvents: screenReader ? 'auto' : 'none' }]}>
        <TextInput
          {...input}
          ref={cueRef}
          value={cue.moment}
          onChangeText={onChangeCue}
          onFocus={() => {
            caretToEnd(cueRef.current, cue.moment.length);
            onFocus('cue');
          }}
          onBlur={() => onBlur('cue')}
          maxLength={Math.max(MAX_LENGTH, cue.moment.length)}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => actionRef.current?.focus()}
          accessibilityLabel={`${cue.lead} what? A moment you already have`}
        />
        <TextInput
          {...input}
          ref={actionRef}
          value={action}
          onChangeText={onChangeAction}
          onFocus={() => {
            caretToEnd(actionRef.current, action.length);
            onFocus('action');
          }}
          onBlur={() => onBlur('action')}
          maxLength={Math.max(MAX_LENGTH, action.length)}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          accessibilityLabel="I will do what? One small thing"
        />
      </View>
      <View aria-hidden style={{ pointerEvents: screenReader ? 'none' : 'box-none' }}>
        <LayoutAnimationConfig skipEntering>
          {pieces.map((piece) => (
            <Animated.View
              key={piece === 'cue' || piece === 'action' ? `${piece}${picks[piece]}` : piece}
              entering={appear}
              style={piece === 'lead' ? undefined : styles.layer}>
              {paragraph(piece)}
            </Animated.View>
          ))}
        </LayoutAnimationConfig>
      </View>
    </View>
  );
}

/** The caret itself is hidden, so typing always carries on from the end. */
function caretToEnd(input: Input | null, end: number) {
  if (process.env.EXPO_OS === 'web') {
    (input as unknown as HTMLInputElement | null)?.setSelectionRange(end, end);
  } else {
    input?.setSelection(end, end);
  }
}

function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // Browsers can't tell, and a click there reaches the input either way.
    if (process.env.EXPO_OS === 'web') return;
    AccessibilityInfo.isScreenReaderEnabled().then(setOn);
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => listener.remove();
  }, []);
  return on;
}

const styles = StyleSheet.create({
  wrap: {
    minHeight: Typography.sentence.lineHeight * 3,
  },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    pointerEvents: 'none',
  },
  marked: {
    textDecorationLine: 'underline',
  },
  input: {
    flex: 1,
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: 'transparent',
    fontSize: 16,
    outlineColor: 'transparent',
  },
});

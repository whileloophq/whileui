import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { View, TextInput, type TextInputInstance, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cn } from '../../lib/cn';
import { useAgentTextField } from '../../lib/agent-control';
import { focusField, focusFieldWrapper } from '../../lib/focus-ring';
import { useKeyboardHeight } from '../../lib/keyboard-height';
import { useThemeColors } from '../../lib/theme-colors';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useMotionPolicy } from '../../lib/motion-policy';
import { useVisualTokens } from '../../lib/visual-tokens';
import { webAutofillField } from '../../lib/web-autofill';
import { useFieldFont } from '../../lib/font-context';
import {
  controlRecipe,
  shadowStyle,
  surfaceRadius,
  textCursorColors,
  typographyStyle,
} from '../../lib/recipes';
import { withoutClassOverrides } from '../../lib/class-overrides';
import type { ForwardRefComponent } from '../../lib/ref-types';

export interface SmartInputProps extends TextInputProps {
  /** Left slot: emoji, attach, etc. */
  leftSlot?: React.ReactNode;
  /** Center slot: intent selector, model picker, etc. */
  centerSlot?: React.ReactNode;
  /** Right slot: send button, etc. */
  rightSlot?: React.ReactNode;
  /** Bar = sticky bottom with border-t. Card = floating, no top border, rounded. */
  variant?: 'bar' | 'card';
  /** Container className */
  className?: string;
  /** Input field className */
  inputClassName?: string;
  /** 'newline' = Enter adds newline. 'submit' = Enter triggers onSubmitEditing. Default 'newline'. */
  submitBehavior?: 'newline' | 'submit' | 'blurAndSubmit';
  /** Use safe area insets for bottom padding */
  safeArea?: boolean;
  /** Rotating examples used as the placeholder when `placeholder` is omitted. */
  placeholderExamples?: readonly string[];
  placeholderPrefix?: string;
  placeholderTypingInterval?: number;
  placeholderPauseDuration?: number;
  placeholderClearInterval?: number;
}

// The examples list is joined into one string so it can be an effect dependency without
// re-running on every render. A NUL byte cannot appear in a placeholder.
const SEPARATOR = '\0';

interface RotatingPlaceholderOptions {
  active: boolean;
  examplesKey: string;
  prefix: string;
  typingInterval: number;
  pauseDuration: number;
  clearInterval: number;
}

interface SmartInputPlaceholderOptions {
  value: string | undefined;
  defaultValue: string | undefined;
  placeholder: string | undefined;
  examples: readonly string[] | undefined;
  prefix: string;
  typingInterval: number;
  pauseDuration: number;
  clearInterval: number;
  onChangeText: TextInputProps['onChangeText'];
}

function useRotatingPlaceholder({
  active,
  examplesKey,
  prefix,
  typingInterval,
  pauseDuration,
  clearInterval: clearIntervalMs,
}: RotatingPlaceholderOptions) {
  const [animatedPlaceholder, setAnimatedPlaceholder] = useState('');
  const exampleIndexRef = useRef(0);
  const { reduceMotion } = useMotionPolicy();

  useEffect(() => {
    const examples = examplesKey ? examplesKey.split(SEPARATOR) : [];
    // Under reduced motion the placeholder is derived below, with no timer.
    if (!active || reduceMotion || examples.length === 0) return;

    // One timeout at a time, each due when its own step is: a character typed, the pause
    // on the whole example, a character cleared. Nothing runs between steps.
    let exampleIndex = exampleIndexRef.current;
    let chars = 0;
    let timer: ReturnType<typeof setTimeout>;
    const example = () => examples[exampleIndex % examples.length]!;
    const after = (delay: number, step: () => void) => {
      timer = setTimeout(step, Math.max(delay, 1));
    };
    const type = () => {
      chars += 1;
      setAnimatedPlaceholder(example().slice(0, chars));
      if (chars < example().length) after(typingInterval, type);
      else after(pauseDuration, clear);
    };
    const clear = () => {
      chars -= 1;
      setAnimatedPlaceholder(example().slice(0, Math.max(0, chars)));
      if (chars > 0) {
        after(clearIntervalMs, clear);
        return;
      }
      exampleIndex += 1;
      exampleIndexRef.current = exampleIndex;
      after(typingInterval, type);
    };

    // eslint-disable-next-line react-hooks/set-state-in-effect -- clearing before the first step is part of starting the animation; without it the previous example's tail stays until the first character
    setAnimatedPlaceholder('');
    after(typingInterval, type);
    return () => clearTimeout(timer);
  }, [active, clearIntervalMs, examplesKey, pauseDuration, reduceMotion, typingInterval]);

  if (!active) return '';
  if (reduceMotion) {
    const examples = examplesKey ? examplesKey.split(SEPARATOR) : [];
    return examples.length > 0 ? `${prefix}${examples[0]}` : prefix;
  }
  // The prefix stays; only the example after it is typed and cleared.
  return `${prefix}${animatedPlaceholder}`;
}

function useSmartInputPlaceholder({
  value,
  defaultValue,
  placeholder,
  examples,
  prefix,
  typingInterval,
  pauseDuration,
  clearInterval,
  onChangeText,
}: SmartInputPlaceholderOptions) {
  const [uncontrolledHasText, setUncontrolledHasText] = useState(() => Boolean(defaultValue));
  const hasText = value !== undefined ? Boolean(value) : uncontrolledHasText;
  const examplesKey = examples?.join(SEPARATOR) ?? '';
  const animatedPlaceholder = useRotatingPlaceholder({
    active: placeholder === undefined && !hasText && Boolean(examplesKey),
    examplesKey,
    prefix,
    typingInterval,
    pauseDuration,
    clearInterval,
  });

  return {
    placeholder: placeholder ?? (hasText || !examplesKey ? undefined : animatedPlaceholder),
    onChangeText: (text: string) => {
      if (value === undefined) setUncontrolledHasText(Boolean(text));
      onChangeText?.(text);
    },
  };
}

function SmartInputSlot({ children }: { children: React.ReactNode }) {
  return children ? <View className="shrink-0">{children}</View> : null;
}

export const SmartInput: ForwardRefComponent<TextInputInstance, SmartInputProps> = forwardRef(
  function SmartInput(
    {
      leftSlot,
      centerSlot,
      rightSlot,
      variant = 'bar',
      className,
      inputClassName,
      submitBehavior = 'newline',
      safeArea = true,
      placeholderExamples,
      placeholderPrefix = 'e.g. ',
      placeholderTypingInterval = 65,
      placeholderPauseDuration = 2200,
      placeholderClearInterval = 25,
      placeholderTextColor,
      placeholder,
      value,
      defaultValue,
      onChangeText,
      editable = true,
      style,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) {
    const insets = useSafeAreaInsets();
    const colors = useThemeColors();
    const interaction = useInteractionTokens();
    const visual = useVisualTokens();
    const font = useFieldFont(inputClassName);
    const card = variant === 'card';
    // A card is one surface, so its controls sit an even inset from its edge. Beside a slot
    // the field keeps only enough padding not to clip a glyph's overhang.
    const inset = card ? visual.controlPaddingYSm : visual.controlPaddingXSm;
    const textInset = visual.controlPaddingYSm / 2;
    const lineHeight = Math.round(visual.fontSizeSm * 1.4);
    const fieldBorder = card ? 0 : visual.borderWidthControl;
    // Above the keyboard, the bar is clear of the home indicator.
    const keyboardUp = useKeyboardHeight() > 0;
    const bottomPadding =
      safeArea && !keyboardUp
        ? Math.max(insets.bottom, visual.controlPaddingYSm)
        : visual.controlPaddingYSm;
    // A card shows focus on its own border; the field inside it has none to colour.
    const [focused, setFocused] = useState(false);
    const placeholderState = useSmartInputPlaceholder({
      value,
      defaultValue,
      placeholder,
      examples: placeholderExamples,
      prefix: placeholderPrefix,
      typingInterval: placeholderTypingInterval,
      pauseDuration: placeholderPauseDuration,
      clearInterval: placeholderClearInterval,
      onChangeText,
    });
    const text = useAgentTextField({
      label: () => props['aria-label'] ?? props.accessibilityLabel ?? placeholder,
      value,
      defaultValue,
      onChangeText:
        value !== undefined && !onChangeText ? undefined : placeholderState.onChangeText,
      editable: editable && !props.readOnly,
      secret: props.secureTextEntry,
      maxLength: props.maxLength,
    });

    return (
      <View
        className={cn(
          // Slots stay on the last line as the field grows, where the thumb is.
          'w-full flex-row items-end border-border bg-background',
          !card && 'gap-2',
          card && focused && focusFieldWrapper,
          className
        )}
        style={[
          withoutClassOverrides(
            {
              paddingHorizontal: inset,
              paddingTop: visual.controlPaddingYSm,
              ...(safeArea ? null : { paddingBottom: bottomPadding }),
              ...(variant === 'bar' ? { borderTopWidth: visual.borderWidthHairline } : null),
              ...(card
                ? {
                    borderRadius: surfaceRadius(visual, 'xl'),
                    borderWidth: visual.borderWidthHairline,
                    ...shadowStyle(visual, colors, 'md'),
                  }
                : null),
            },
            className
          ),
          // Outside the override: a padding class has no way to add the home indicator's inset.
          safeArea ? { paddingBottom: bottomPadding } : null,
        ]}
      >
        <SmartInputSlot>{leftSlot}</SmartInputSlot>
        <SmartInputSlot>{centerSlot}</SmartInputSlot>
        <TextInput
          ref={ref}
          style={[
            withoutClassOverrides(controlRecipe(visual, 'default'), inputClassName),
            withoutClassOverrides(typographyStyle(visual, 'label'), inputClassName),
            font.style,
            withoutClassOverrides(
              {
                borderWidth: fieldBorder,
                // One line sits on the slots' centre line: the padding is what the line
                // leaves of the control height, not a fixed value that leaves it high.
                lineHeight,
                paddingVertical: (visual.controlHeightDefault - lineHeight) / 2 - fieldBorder,
              },
              inputClassName
            ),
            card
              ? withoutClassOverrides(
                  {
                    paddingLeft: leftSlot || centerSlot ? textInset : visual.controlPaddingXSm,
                    paddingRight: rightSlot ? textInset : visual.controlPaddingXSm,
                  },
                  inputClassName
                )
              : null,
            { maxHeight: visual.smartInputMaxHeight },
            !editable ? { opacity: interaction.disabledOpacity } : null,
            style,
          ]}
          className={cn(
            'flex-1 text-foreground placeholder:text-muted-foreground',
            // A browser textarea is two rows tall with a resize grip; a composer is one
            // line that grows with what is typed, as it does on iOS and Android.
            'web:resize-none web:field-sizing-content',
            card ? 'bg-transparent web:outline-none' : focusField,
            variant === 'bar' && 'border-border bg-muted',
            variant === 'bar' && webAutofillField,
            font.className
          )}
          multiline
          // Android turns a landscape phone's keyboard into a full-screen editor that hides
          // the app, send button included; a composer keeps its own row in view.
          disableFullscreenUI
          submitBehavior={submitBehavior}
          textAlignVertical="top"
          placeholderTextColor={placeholderTextColor ?? colors.placeholder}
          {...textCursorColors(colors)}
          placeholder={placeholderState.placeholder}
          value={text.value}
          defaultValue={text.value === undefined ? defaultValue : undefined}
          onChangeText={text.onChangeText}
          editable={editable}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...props}
        />
        <SmartInputSlot>{rightSlot}</SmartInputSlot>
      </View>
    );
  }
);

import { useEffect, useState } from 'react';
import { Platform, TextInput, View, type ViewProps } from 'react-native';
import Animated, {
  cancelAnimation,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Text } from '../text';
import { useAgentControl } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { tv } from '../../lib/tv';
import { useThemeColors } from '../../lib/theme-colors';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useMotionPolicy } from '../../lib/motion-policy';
import { useVisualTokens } from '../../lib/visual-tokens';
import { typographyStyle } from '../../lib/recipes';
import { settle } from '../../lib/pending-action';

// class-overrides: none -- token styles sit only on the internal cells and digits; the caller's class goes to the root, which has no token style

const otpCellVariants = tv({
  base: 'items-center justify-center border bg-muted',
  variants: {
    size: { default: 'w-11', compact: 'w-9' },
    state: {
      idle: 'border-border',
      focused: 'border-primary',
      error: 'border-destructive',
      errorFocused: 'border-destructive',
    },
  },
  defaultVariants: { size: 'default', state: 'idle' },
});

export interface OTPInputProps extends Omit<ViewProps, 'children'> {
  /** Number of digit cells. */
  length?: number;
  /** Controlled value. */
  value?: string;
  /** Called on each digit change. */
  onValueChange?: (value: string) => void;
  /**
   * Called when all digits are filled. A rejection is caught and the field stays editable,
   * so the person can enter the code again. Show why it failed yourself, such as with
   * `variant="error"`.
   */
  onComplete?: (code: string) => void | Promise<void>;
  /** Error variant triggers shake. */
  variant?: 'default' | 'error';
  /** Cell size. */
  size?: 'default' | 'compact';
  /** Mask digits with dots. */
  secure?: boolean;
  disabled?: boolean;
  /** Focus first cell on mount. */
  autoFocus?: boolean;
  className?: string;
}

function OTPInput({
  length = 6,
  value: controlledValue,
  onValueChange,
  onComplete,
  variant = 'default',
  size = 'default',
  secure = false,
  disabled = false,
  autoFocus = false,
  className,
  'aria-label': ariaLabel,
  accessibilityLabel,
  ...props
}: OTPInputProps) {
  const [internalValue, setInternalValue] = useState('');
  const isControlled = controlledValue !== undefined;
  const val = isControlled ? controlledValue : internalValue;
  const [focused, setFocused] = useState(false);
  const colors = useThemeColors();
  const interaction = useInteractionTokens();
  const visual = useVisualTokens();

  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (variant !== 'error') return;
    const d = Math.round(interaction.motionFast / 4);
    shakeX.value = withSequence(
      withTiming(8, { duration: d, easing: Easing.linear }),
      withTiming(-8, { duration: d, easing: Easing.linear }),
      withTiming(6, { duration: d, easing: Easing.linear }),
      withTiming(-6, { duration: d, easing: Easing.linear }),
      withTiming(0, { duration: d, easing: Easing.linear })
    );
  }, [variant, shakeX, interaction.motionFast]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const update = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, length);
    if (!isControlled) setInternalValue(cleaned);
    onValueChange?.(cleaned);
    if (cleaned.length === length && onComplete) settle(() => onComplete(cleaned));
  };
  // The caller's name goes to the field, which is what a screen reader reaches; on the
  // wrapper it would name nothing.
  const fieldLabel = ariaLabel ?? accessibilityLabel ?? `Enter ${length}-digit verification code`;
  const agentLabel = () => ariaLabel ?? accessibilityLabel ?? `${length}-digit verification code`;
  useAgentControl({
    kind: 'code-field',
    label: agentLabel,
    // A secure code is never read back; how much of it is filled is.
    read: () => ({
      ...(secure ? { secret: true, filled: val.length } : { value: val }),
      length,
      ...(disabled ? { disabled: true } : null),
    }),
    actions: {
      set: (input) => {
        const code = String(input);
        if (disabled) throw new Error(`"${agentLabel()}" is disabled.`);
        if (!/^\d*$/.test(code) || code.length > length) {
          throw new Error(`"${agentLabel()}" takes up to ${length} digits.`);
        }
        update(code);
      },
    },
  });

  const isError = variant === 'error';
  const cursorAt = focused ? Math.min(val.length, length - 1) : -1;

  return (
    <View
      className={cn(className)}
      style={disabled ? { opacity: interaction.disabledOpacity } : undefined}
      {...props}
    >
      <Animated.View style={shakeStyle} className="flex-row items-center justify-center gap-2">
        {Array.from({ length }).map((_, i) => {
          const digit = val[i];
          const isCursor = cursorAt === i;
          const state = isError
            ? isCursor
              ? 'errorFocused'
              : 'error'
            : isCursor
              ? 'focused'
              : 'idle';

          return (
            <View
              key={i}
              className={otpCellVariants({ size, state })}
              style={{
                height: size === 'compact' ? visual.controlHeightDefault : visual.controlHeightLg,
                borderRadius: visual.radiusMd,
                borderWidth: isCursor ? visual.borderWidthEmphasis : visual.borderWidthControl,
              }}
            >
              {digit ? (
                <Text
                  className={cn('text-foreground font-semibold')}
                  style={typographyStyle(visual, size === 'compact' ? 'body' : 'emphasis')}
                >
                  {secure ? '●' : digit}
                </Text>
              ) : isCursor ? (
                <CursorBlink color={isError ? colors.destructive : colors.primary} />
              ) : null}
            </View>
          );
        })}
      </Animated.View>

      {/* Keep the native input full-size so every cell is tappable. Its opacity stays just
          above 0.01: below that iOS gives a view no touches, and both iOS and Android leave
          it out of the accessibility tree, so the cells could not focus the field and
          neither VoiceOver nor TalkBack could reach it. At 1% any composing text Android
          paints is invisible; the text is transparent and the caret hidden besides. */}
      <TextInput
        value={val}
        onChangeText={update}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        maxLength={length}
        autoFocus={autoFocus}
        editable={!disabled}
        caretHidden
        // The cells are the field's UI; Android's landscape full-screen editor would hide them.
        disableFullscreenUI
        // eslint-disable-next-line no-restricted-syntax -- visually hidden input; the cell cursor shows focus
        className="outline-none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: 0.011,
          color: 'transparent',
        }}
        accessibilityLabel={fieldLabel}
        aria-invalid={isError}
        aria-disabled={disabled}
      />
    </View>
  );
}

function CursorBlink({ color }: { color: string }) {
  const motion = useMotionPolicy();
  const animate = motion.animationsEnabled && !motion.reduceMotion;
  const opacity = useSharedValue(1);

  // On the animation clock, repeated without end: no JS timer restarts it.
  useEffect(() => {
    if (!animate) return;
    opacity.value = withRepeat(
      withSequence(withTiming(0, { duration: 400 }), withTiming(1, { duration: 400 })),
      -1
    );
    return () => {
      cancelAnimation(opacity);
      opacity.value = 1;
    };
  }, [animate, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[{ width: 2, height: 20, borderRadius: 1, backgroundColor: color }, style]}
    />
  );
}

OTPInput.displayName = 'OTPInput';

export { OTPInput, otpCellVariants };

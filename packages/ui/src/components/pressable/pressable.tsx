import React from 'react';
import {
  Platform,
  Pressable as RNPressable,
  type PressableInstance,
  type PressableProps as RNPressableProps,
  type GestureResponderEvent,
  type PressableStateCallbackType,
  type ViewStyle,
} from 'react-native';
import { agentNameOf, useAgentButton } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { focusRing, focusRingInset } from '../../lib/focus-ring';
import {
  useInteractionTokens,
  type DisabledVariant,
  type PressedVariant,
} from '../../lib/interaction-tokens';
import { useMotionPolicy } from '../../lib/motion-policy';
import type { ForwardRefComponent } from '../../lib/ref-types';

export type FocusIndicator = 'ring' | 'inset' | 'none';

export interface PressableProps extends RNPressableProps {
  /** Additional classes. */
  className?: string;
  /** Semantic press feedback. `none` preserves a plain React Native Pressable. */
  feedback?: PressedVariant;
  /** Opacity used while the control is unavailable. */
  disabledFeedback?: DisabledVariant;
  /** Loading controls are busy and non-interactive, just like disabled controls. */
  loading?: boolean;
  /**
   * Web only: the keyboard focus style. `inset` inside a track, `none` when a proxy
   * draws it. No effect on iOS or Android, where the platform draws focus itself.
   * @default 'ring'
   */
  focusIndicator?: FocusIndicator;
  /**
   * What a person must approve before an agent presses this, as a short sentence such as
   * `Delete the project`; `true` uses its label. The bridge's guard sees it, and without a
   * guard the press is refused. No effect on a person's press.
   */
  agentConfirm?: string | boolean;
}

const FOCUS_CLASSES: Record<FocusIndicator, string | undefined> = {
  ring: focusRing,
  inset: focusRingInset,
  none: undefined,
};

/** WCAG 2.5.8 on web, where `hitSlop` does nothing. Native targets use `hitSlop`. */
const WEB_MIN_TARGET = 'web:min-h-6 web:min-w-6';

/**
 * Roles Space must activate. React Native Web presses on Space only for `button` and
 * `menuitem`, while the WAI-ARIA patterns have Space activate these roles too.
 */
const SPACE_ROLES = new Set([
  'checkbox',
  'switch',
  'radio',
  'tab',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
]);
const isSpace = (key: string) => key === ' ' || key === 'Spacebar';

function pressedOpacity(variant: PressedVariant, tokens: ReturnType<typeof useInteractionTokens>) {
  if (variant === 'none') return 1;
  return variant === 'strong' ? tokens.pressOpacityStrong : tokens.pressOpacity;
}

function disabledOpacity(
  variant: DisabledVariant,
  tokens: ReturnType<typeof useInteractionTokens>
) {
  if (variant === 'none') return 1;
  if (variant === 'soft') return tokens.disabledOpacitySoft;
  if (variant === 'subtle') return tokens.disabledOpacitySubtle;
  return tokens.disabledOpacity;
}

// A pressable that carries state, or a role with its own meaning, is registered by the
// component that owns that state, as a checkbox, a tab or a disclosure: not as a button.
const STATE_PROPS = [
  'aria-checked',
  'aria-pressed',
  'aria-expanded',
  'aria-selected',
  'aria-current',
] as const;
const STATEFUL_ROLES = new Set(['checkbox', 'switch', 'radio', 'tab', 'option', 'combobox']);

/**
 * The base every control renders through.
 *
 * It decides from the handlers whether it is a control at all. With a press handler it
 * is a `button` unless told otherwise, a Tab stop on web, shows a focus ring and is at
 * least 24px there. Without one it is plain content: no role, no feedback, and not a
 * Tab stop (React Native Web otherwise makes every Pressable focusable).
 *
 * State goes through `aria-*` props (`aria-checked`, `aria-selected`, `aria-expanded`).
 * React Native folds them into native accessibility state and React Native Web emits
 * them as written, so one prop serves every target.
 */
const Pressable: ForwardRefComponent<PressableInstance, PressableProps> = React.forwardRef(
  (
    {
      className,
      feedback = 'none',
      disabledFeedback = 'default',
      focusIndicator = 'ring',
      loading = false,
      disabled = false,
      accessibilityRole,
      role,
      tabIndex,
      style,
      onKeyDown,
      onKeyUp,
      agentConfirm,
      ...props
    },
    ref
  ) => {
    const interaction = useInteractionTokens();
    const motion = useMotionPolicy();
    const interactive = Boolean(
      props.onPress || props.onLongPress || props.onPressIn || props.onPressOut
    );
    const unavailable = disabled || loading;
    const restingOpacity = unavailable ? disabledOpacity(disabledFeedback, interaction) : 1;
    const activeOpacity = pressedOpacity(feedback, interaction);
    const resolveStyle = (state: PressableStateCallbackType) => {
      const callerStyle = typeof style === 'function' ? style(state) : style;
      const feedbackOpacity = unavailable
        ? restingOpacity
        : state.pressed && feedback !== 'none'
          ? activeOpacity
          : undefined;
      const feedbackStyle =
        feedbackOpacity === undefined ? null : ({ opacity: feedbackOpacity } as ViewStyle);

      if (Platform.OS !== 'web') return [callerStyle, feedbackStyle];

      const transition = motion.animationsEnabled
        ? ({
            transitionProperty: 'opacity',
            transitionDuration: `${motion.durations.fast}ms`,
            transitionTimingFunction: 'ease-out',
          } as ViewStyle)
        : null;
      return [callerStyle, transition, feedbackStyle];
    };

    const resolvedRole = role ?? accessibilityRole;
    const stateful =
      STATE_PROPS.some((key) => (props as Record<string, unknown>)[key] !== undefined) ||
      STATEFUL_ROLES.has(resolvedRole ?? '');
    const hiddenFromAccessibility =
      props['aria-hidden'] === true ||
      props.accessibilityElementsHidden === true ||
      props.importantForAccessibility === 'no-hide-descendants';
    // Every press in the library and its apps lands here, so this is where agents reach it.
    useAgentButton({
      kind: resolvedRole === 'link' || resolvedRole === 'menuitem' ? resolvedRole : 'button',
      label: () => agentNameOf(props),
      onPress: stateful || hiddenFromAccessibility ? undefined : props.onPress,
      disabled,
      busy: loading,
      confirm: agentConfirm,
    });
    const spaceActivates =
      Platform.OS === 'web' && interactive && !unavailable && SPACE_ROLES.has(resolvedRole ?? '');
    // Keydown only stops the page scrolling; the press lands on keyup, as on a native
    // button, so holding Space does not repeat it.
    const handleKeyDown: PressableProps['onKeyDown'] = (event) => {
      onKeyDown?.(event);
      if (spaceActivates && isSpace(event.nativeEvent.key)) event.preventDefault();
    };
    const handleKeyUp: PressableProps['onKeyUp'] = (event) => {
      onKeyUp?.(event);
      if (spaceActivates && isSpace(event.nativeEvent.key) && !event.defaultPrevented) {
        props.onPress?.(event as unknown as GestureResponderEvent);
      }
    };

    return (
      <RNPressable
        ref={ref}
        className={cn(interactive && [FOCUS_CLASSES[focusIndicator], WEB_MIN_TARGET], className)}
        accessibilityRole={accessibilityRole ?? (role || !interactive ? undefined : 'button')}
        role={role}
        tabIndex={tabIndex ?? (Platform.OS === 'web' && !interactive ? -1 : undefined)}
        disabled={unavailable}
        aria-busy={loading || undefined}
        style={resolveStyle}
        onKeyDown={spaceActivates ? handleKeyDown : onKeyDown}
        onKeyUp={spaceActivates ? handleKeyUp : onKeyUp}
        {...props}
      />
    );
  }
);

Pressable.displayName = 'Pressable';

export { Pressable };

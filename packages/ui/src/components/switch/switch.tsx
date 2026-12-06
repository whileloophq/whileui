import React from 'react';
import { View, type PressableInstance, type ViewProps } from 'react-native';
import { useToggle } from '../../behavior/toggle';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useThemeColors } from '../../lib/theme-colors';
import { blendOver, contrastRatio, parseColor } from '../../core/color';
import { Pressable } from '../pressable';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { ControlLabel } from '../checkbox/control-label';

export interface SwitchProps extends Omit<ViewProps, 'children'> {
  /** Controlled state. Leave unset to let the control hold its own. */
  checked?: boolean;
  /** Initial state when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the next state on every press. */
  onCheckedChange?: (checked: boolean) => void;
  /** Ignore presses and dim the control. */
  disabled?: boolean;
  /**
   * Text before the switch. The row becomes one pressable switch named by it, so do not
   * wrap a labelled switch in another pressable.
   */
  label?: string;
  /** Secondary text under `label`. Ignored without a `label`. */
  description?: string;
  /**
   * Before the label, such as a person's avatar: part of the one pressable row, and
   * hidden from screen readers, since `label` names it. Ignored without a `label`.
   */
  leading?: React.ReactNode;
  /** Classes for the control itself (the box or the track), not the labelled row. */
  className?: string;
}

const Switch: ForwardRefComponent<PressableInstance, SwitchProps> = React.forwardRef(
  function Switch(
    {
      checked: controlledChecked,
      defaultChecked = false,
      onCheckedChange,
      disabled = false,
      label,
      description,
      leading,
      className,
      style,
      ...props
    },
    ref
  ) {
    const control = useToggle({
      role: 'switch',
      checked: controlledChecked,
      defaultChecked,
      onCheckedChange,
      disabled,
      label: props['aria-label'] ?? props.accessibilityLabel ?? label,
    });
    const isChecked = control.checked;
    const visual = useVisualTokens();
    const colors = useThemeColors();
    const offThumb = OFF_THUMB[offThumbFor(colors)];
    const trackHeight = Math.max(24, Math.round(visual.controlHeightSm * 0.9));
    const trackWidth = Math.round(trackHeight * 1.45);
    const inset = Math.max(2, Math.round(trackHeight * 0.08));
    const thumbSize = trackHeight - inset * 2 - 2;
    const thumbOffset = Math.max(0, trackWidth - thumbSize - inset * 2 - 2);
    // A pill unless the theme squares it; a squared thumb keeps the track's corner, inset.
    const trackRadius = Math.min(visual.trackRadius, trackHeight / 2);
    const thumbRadius =
      trackRadius >= trackHeight / 2
        ? thumbSize / 2
        : Math.max(0, trackRadius - inset - visual.borderWidthEmphasis);

    return (
      <Pressable
        ref={ref}
        {...control.getToggleProps()}
        feedback="default"
        // The ring sits on the pressable, which is what takes keyboard focus.
        style={{ borderRadius: label ? visual.radiusSm : trackRadius }}
        className={label ? 'flex-row items-center gap-3' : undefined}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        // With something before the label, the name is stated: text in that slot (an
        // avatar's initials) would otherwise join it. React Native reads `aria-label`
        // before `accessibilityLabel`, so it is built only when the caller named neither.
        aria-label={
          label &&
          leading &&
          props['aria-label'] === undefined &&
          props.accessibilityLabel === undefined
            ? [label, description].filter(Boolean).join(', ')
            : undefined
        }
        // The pressable is the control, so names, test IDs and layout handlers belong on it.
        // Spread on the inner view, a caller's `accessibilityLabel` would name nothing on web.
        {...props}
      >
        {label ? <ControlLabel label={label} description={description} leading={leading} /> : null}
        <View
          className={cn(
            'flex-row items-center justify-start',
            // Off keeps the field fill, which sits close to the surface by design, inside
            // an outline in the quiet ink, which every theme keeps readable on its surfaces.
            isChecked ? 'border-primary bg-primary' : 'border-muted-foreground bg-input',
            className
          )}
          style={[
            withoutClassOverrides(
              {
                width: trackWidth,
                height: trackHeight,
                borderWidth: visual.borderWidthEmphasis,
                borderRadius: trackRadius,
                padding: inset,
              },
              className
            ),
            style,
          ]}
        >
          {/* On, the thumb takes the colour drawn against the brand colour, ringed by the
              track. Off, it is smaller and in a colour chosen to stand 3:1 from the track's
              fill, so on and off differ in shape as well as colour, in any theme. */}
          <View
            className={isChecked ? 'border-primary bg-primary-foreground shadow-sm' : offThumb}
            style={{
              width: thumbSize,
              height: thumbSize,
              borderWidth: visual.borderWidthEmphasis,
              borderRadius: thumbRadius,
              transform: [
                { translateX: isChecked ? thumbOffset : 0 },
                { scale: isChecked ? 1 : OFF_THUMB_SCALE },
              ],
            }}
          />
        </View>
      </Pressable>
    );
  }
);

/** How much smaller the thumb is while off. */
const OFF_THUMB_SCALE = 0.72;

const OFF_THUMB = {
  mutedForeground: 'border-muted-foreground bg-muted-foreground',
  foreground: 'border-foreground bg-foreground',
  background: 'border-background bg-background',
} as const;

/**
 * The off thumb's colour: the quiet ink, as the outline is, where it stands 3:1 from the
 * track's fill (WCAG 1.4.11); otherwise whichever of ink and page stands further from it,
 * as on a theme whose field fill is its ink.
 */
function offThumbFor(colors: {
  background: string;
  foreground: string;
  mutedForeground: string;
  input: string;
}): keyof typeof OFF_THUMB {
  const page = parseColor(colors.background);
  const fill = parseColor(colors.input);
  if (!page || !fill) return 'mutedForeground';
  const track = blendOver(fill, page);
  const against = (color: string) => {
    const parsed = parseColor(color);
    return parsed ? contrastRatio(blendOver(parsed, page), track) : 0;
  };
  if (against(colors.mutedForeground) >= 3) return 'mutedForeground';
  return against(colors.foreground) >= against(colors.background) ? 'foreground' : 'background';
}

Switch.displayName = 'Switch';

export { Switch };

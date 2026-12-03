import React, { useState } from 'react';
import { View, type PressableInstance, type ViewProps } from 'react-native';
import { useToggle } from '../../behavior/toggle';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { touchHitSlop } from '../../lib/recipes';
import { useVisualTokens } from '../../lib/visual-tokens';
import { Pressable } from '../pressable';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { ControlLabel } from './control-label';

export interface CheckboxProps extends Omit<ViewProps, 'children'> {
  /** Controlled state. Leave unset to let the control hold its own. */
  checked?: boolean;
  /** Initial state when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the next state on every press. */
  onCheckedChange?: (checked: boolean) => void;
  /** Ignore presses and dim the control. */
  disabled?: boolean;
  /**
   * Text beside the box. The row becomes one pressable checkbox named by it, so do not
   * wrap a labelled checkbox in another pressable.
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

const Checkbox: ForwardRefComponent<PressableInstance, CheckboxProps> = React.forwardRef(
  function Checkbox(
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
      onLayout,
      ...props
    },
    ref
  ) {
    const control = useToggle({
      role: 'checkbox',
      checked: controlledChecked,
      defaultChecked,
      onCheckedChange,
      disabled,
      label: props['aria-label'] ?? props.accessibilityLabel ?? label,
    });
    const isChecked = control.checked;
    const visual = useVisualTokens();
    const size = Math.max(18, Math.round(visual.controlHeightSm * 0.55));
    const boxRadius = Math.max(6, Math.round(visual.radiusSm * 0.7));
    const tickStroke = Math.max(2, Math.round(size * 0.12));
    // A labelled row is the pressable, so its slop is worked out from the row's own height,
    // measured, and only above and below it: slop sized for the box overlapped the rows
    // beside it in a list.
    const [rowHeight, setRowHeight] = useState<number | undefined>(undefined);

    return (
      <Pressable
        ref={ref}
        {...control.getToggleProps()}
        feedback="default"
        // The ring sits on the pressable, which is what takes keyboard focus.
        style={{ borderRadius: label ? visual.radiusSm : boxRadius }}
        className={label ? 'flex-row items-start gap-3' : 'items-center justify-center'}
        // Worked out from the box, which is smaller than the minimum on every side; a fixed
        // 12 left the default 18pt box at 42.
        hitSlop={label ? touchHitSlop(rowHeight ?? size) : touchHitSlop(size, size)}
        onLayout={
          label
            ? (event) => {
                setRowHeight(event.nativeEvent.layout.height);
                onLayout?.(event);
              }
            : onLayout
        }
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
        // Spread on the inner view, a caller's `accessibilityLabel` named nothing on web.
        {...props}
      >
        <View
          className={cn(
            'items-center justify-center',
            isChecked ? 'border-primary bg-primary' : 'border-border bg-muted',
            className
          )}
          style={[
            withoutClassOverrides(
              {
                width: size,
                height: size,
                borderWidth: visual.borderWidthControl,
                borderRadius: boxRadius,
              },
              className
            ),
            style,
          ]}
        >
          {/* A tick, drawn as the bottom and right edges of a rotated box: the package
            carries no icon set. A filled inner square, which this used to draw, reads
            as a radio or as unchecked. */}
          {isChecked && (
            <View
              testID="checkbox-tick"
              className="border-primary-foreground"
              style={{
                width: Math.round(size * 0.3),
                height: Math.round(size * 0.55),
                borderRightWidth: tickStroke,
                borderBottomWidth: tickStroke,
                transform: [{ translateY: -Math.round(size * 0.06) }, { rotate: '45deg' }],
              }}
            />
          )}
        </View>
        {label ? <ControlLabel label={label} description={description} leading={leading} /> : null}
      </Pressable>
    );
  }
);

Checkbox.displayName = 'Checkbox';

export { Checkbox };

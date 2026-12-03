import { useState } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { cn } from '../../lib/cn';
import { shadowStyle } from '../../lib/recipes';
import { useSlider, type Slider as SliderBehavior } from '../../behavior/slider';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';

// class-overrides: none -- the track and thumbs size from the preset; `className` places the whole slider

interface SliderCommonProps extends Omit<ViewProps, 'children'> {
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** The distance between values a thumb can rest on. @default 1 */
  step?: number;
  /** Refuses touches, keys and agent steps, and dims the slider. @default false */
  disabled?: boolean;
  /** Names the slider for screen readers and agents; a visible label beside it says the same. */
  label: string;
  /** How a value is spoken, such as a currency or a percentage. @default String */
  formatValue?: (value: number) => string;
  className?: string;
}

export interface SliderProps extends SliderCommonProps {
  /** The value, supplied by the caller. Omit for an uncontrolled slider. */
  value?: number;
  /** The value at first, in uncontrolled mode. @default min */
  defaultValue?: number;
  /** Called while the thumb moves, each time it lands on a new step. */
  onValueChange?: (value: number) => void;
  /** Called once a drag, tap, key press or agent step has finished. */
  onValueCommit?: (value: number) => void;
}

export interface RangeSliderProps extends SliderCommonProps {
  /** Both ends, supplied by the caller. Omit for an uncontrolled range. */
  value?: readonly [number, number];
  /** Both ends at first, in uncontrolled mode. @default [min, max] */
  defaultValue?: readonly [number, number];
  /** Called while either thumb moves, each time it lands on a new step. */
  onValueChange?: (value: [number, number]) => void;
  /** Called once a drag, tap, key press or agent step has finished. */
  onValueCommit?: (value: [number, number]) => void;
  /**
   * Names each thumb.
   * @default "<label>, lowest" and "<label>, highest"
   */
  thumbLabels?: readonly [string, string];
}

/** The drawing both sliders share: a track, its filled part, and the thumbs. */
function SliderTrack({
  slider,
  disabled,
  className,
  style,
  ...props
}: Omit<ViewProps, 'children'> & {
  slider: SliderBehavior;
  disabled: boolean;
  className?: string;
}) {
  const visual = useVisualTokens();
  const colors = useThemeColors();
  // At least 24 points, the smallest target the web allows (WCAG 2.5.8).
  const thumb = Math.max(24, Math.round(visual.controlHeightSm * 0.6));
  const bar = Math.max(4, Math.round(thumb / 5));
  // The touch area is a full target tall; the track inside it is as wide as a thumb's
  // centre can travel, so a touch's position maps straight to a value.
  const area = Math.max(48, visual.touchTargetMinSize);
  const width = useSharedValue(0);
  const { fractions } = slider;
  const range = slider.values.length > 1;

  const fill = useAnimatedStyle(() => {
    const positions = fractions.get();
    const start = range ? positions[0]! : 0;
    const end = positions[positions.length - 1]!;
    return { left: start * width.get(), width: (end - start) * width.get() };
  });

  return (
    <GestureHandlerRootView
      className={cn('w-full', className)}
      style={[{ opacity: disabled ? 0.5 : 1 }, style]}
      {...props}
    >
      <GestureDetector gesture={slider.trackGesture}>
        <View style={{ height: area, justifyContent: 'center', marginHorizontal: thumb / 2 }}>
          <View
            onLayout={(event) => {
              slider.onTrackLayout(event);
              width.set(event.nativeEvent.layout.width);
            }}
            className="w-full bg-muted"
            style={{ height: bar, borderRadius: visual.trackRadius }}
          >
            <Animated.View
              className="absolute top-0 bottom-0 bg-primary"
              style={[{ borderRadius: visual.trackRadius }, fill]}
            />
          </View>
          {slider.values.map((_, index) => (
            <SliderThumb
              key={index}
              index={index}
              size={thumb}
              width={width}
              slider={slider}
              shadow={shadowStyle(visual, colors, 'sm')}
              ring={colors.ring}
            />
          ))}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

function SliderThumb({
  index,
  size,
  width,
  slider,
  shadow,
  ring,
}: {
  index: number;
  size: number;
  width: ReturnType<typeof useSharedValue<number>>;
  slider: SliderBehavior;
  shadow: ReturnType<typeof shadowStyle>;
  ring: string;
}) {
  const { fractions } = slider;
  // A thumb is a view, not a pressable, so the drag owns its touches; it shows keyboard
  // focus itself, with the same ring colour every control uses.
  const [focused, setFocused] = useState(false);
  const position = useAnimatedStyle(() => ({
    transform: [{ translateX: (fractions.get()[index] ?? 0) * width.get() - size / 2 }],
  }));
  return (
    <Animated.View
      {...slider.getThumbProps(index)}
      {...(Platform.OS === 'web'
        ? { onFocus: () => setFocused(true), onBlur: () => setFocused(false) }
        : null)}
      className="absolute left-0 rounded-full border-2 border-primary bg-background"
      style={[
        { width: size, height: size },
        focused
          ? { outlineColor: ring, outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 2 }
          : null,
        shadow,
        position,
      ]}
    />
  );
}

/** One value along a track: volume, a budget, a radius. Drag, tap, keys and agents set it. */
export function Slider({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  label,
  formatValue,
  ...props
}: SliderProps) {
  const slider = useSlider({
    value: value === undefined ? undefined : [value],
    defaultValue: [defaultValue ?? min],
    onValueChange: onValueChange && ((next) => onValueChange(next[0]!)),
    onValueCommit: onValueCommit && ((next) => onValueCommit(next[0]!)),
    min,
    max,
    step,
    disabled,
    label,
    formatValue,
  });
  return <SliderTrack slider={slider} disabled={disabled} {...props} />;
}

/** Two values along a track, the low end and the high: a price range, opening hours. */
export function RangeSlider({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  label,
  thumbLabels,
  formatValue,
  ...props
}: RangeSliderProps) {
  const slider = useSlider({
    value,
    defaultValue: defaultValue ?? [min, max],
    onValueChange: onValueChange && ((next) => onValueChange([next[0]!, next[1]!])),
    onValueCommit: onValueCommit && ((next) => onValueCommit([next[0]!, next[1]!])),
    min,
    max,
    step,
    disabled,
    label,
    thumbLabels: thumbLabels ?? [`${label}, lowest`, `${label}, highest`],
    formatValue,
  });
  return <SliderTrack slider={slider} disabled={disabled} {...props} />;
}

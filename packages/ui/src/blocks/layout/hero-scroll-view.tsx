import React, { useCallback, useLayoutEffect, useRef } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  Extrapolation,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Text } from '../../components/text';
import { cn } from '../../lib/cn';
import { useMotionPolicy } from '../../lib/motion-policy';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { surfaceRadius } from '../../lib/recipes';
import { withoutClassOverrides } from '../../lib/class-overrides';

export interface HeroScrollViewProps extends Omit<ScrollViewProps, 'children' | 'onScroll'> {
  /**
   * The picture, edge to edge under the status bar: usually an image filling its box. It
   * drifts at half the scroll speed and stretches when pulled down; with reduced motion it
   * moves with the page.
   */
  hero: React.ReactNode;
  /** The hero's height: a fraction of the window's height, or points. @default 0.62 */
  heroHeight?: number;
  /**
   * Laid on the bottom of the hero over a soft gradient, and scrolled with the page: the
   * screen's title, a line under it. Light text reads on the gradient. It pads its own
   * sides, to line up with the content below.
   */
  overlay?: React.ReactNode;
  /** The gradient under `overlay`, in the hero's darkest tone. @default true */
  scrim?: boolean;
  /**
   * Shown in a bar across the top once the hero has scrolled away, so the reader keeps
   * their place. It repeats the title, so it is hidden from screen readers.
   */
  title?: string;
  /** Floating controls in the top corners, over the hero and over the bar: back, share. */
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  /** Called when the bar appears (`true`) or goes (`false`), to switch the status bar. */
  onCompactChange?: (compact: boolean) => void;
  /**
   * Called when the reader changes scroll direction: `down` to read, `up` to look back. For
   * a floating control that shrinks while reading. Called on a change, not every frame.
   */
  onScrollDirectionChange?: (direction: 'up' | 'down') => void;
  /** Classes for the sheet the content sits on. */
  sheetClassName?: string;
  children: React.ReactNode;
}

/** Scroll distance a direction must hold before it counts, so a jitter never flips it. */
const DIRECTION_SLOP = 12;

/**
 * Where the hero sits for a scroll offset `y`. It drifts up at half the page's speed, or
 * with the page under reduced motion. Pulled down past the top, it stretches from its top
 * edge to follow the sheet: a scale about the centre grows it by the pull at both ends, so
 * it moves down by half the pull to keep its top at the top of the screen and reach `y`
 * further down, still under the sheet's corner.
 */
export function heroTransform(y: number, height: number, moving: boolean) {
  'worklet';
  if (!moving) return [{ translateY: -y }];
  if (y < 0) return [{ translateY: -y / 2 }, { scale: (height - y) / height }];
  return [{ translateY: -y / 2 }];
}

/**
 * A screen led by a picture: the hero fills the top of the screen under the status bar, the
 * content rises over it on a sheet, and a compact bar with the title takes over once the
 * hero has gone. One scroll view; the hero is drawn behind it, so it never takes a touch.
 */
export function HeroScrollView({
  hero,
  heroHeight = 0.62,
  overlay,
  scrim = true,
  title,
  leading,
  trailing,
  onCompactChange,
  onScrollDirectionChange,
  sheetClassName,
  className,
  contentContainerStyle,
  children,
  ...props
}: HeroScrollViewProps) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const motion = useMotionPolicy();
  const height = heroHeight <= 1 ? Math.round(windowHeight * heroHeight) : heroHeight;
  // A bar as tall as a large control, with a corner control centred in it.
  const bar = visual.controlHeightLg;
  const barHeight = insets.top + bar;
  const sheetRadius = surfaceRadius(visual, 'xl');
  // The sheet rises over the picture by its corner, so the corner curves over the picture.
  const overlap = sheetRadius;
  const moving = motion.animationsEnabled;

  const scrollY = useSharedValue(0);
  const compact = useSharedValue(false);
  const direction = useSharedValue<'up' | 'down'>('up');
  const turnAt = useSharedValue(0);

  // The callbacks change identity with the parent's renders; the worklet calls through refs.
  const compactRef = useRef(onCompactChange);
  const directionRef = useRef(onScrollDirectionChange);
  useLayoutEffect(() => {
    compactRef.current = onCompactChange;
    directionRef.current = onScrollDirectionChange;
  });
  const reportCompact = useCallback((next: boolean) => compactRef.current?.(next), []);
  const reportDirection = useCallback((next: 'up' | 'down') => directionRef.current?.(next), []);

  const threshold = height - barHeight - overlap;
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      const last = scrollY.get();
      scrollY.set(y);
      const isCompact = y > threshold;
      if (isCompact !== compact.get()) {
        compact.set(isCompact);
        scheduleOnRN(reportCompact, isCompact);
      }
      // A direction counts once it has held for a few points, and never above the top.
      if (y <= 0) {
        if (direction.get() !== 'up') {
          direction.set('up');
          scheduleOnRN(reportDirection, 'up');
        }
        turnAt.set(y);
        return;
      }
      const goingDown = y > last;
      if ((goingDown ? 'down' : 'up') === direction.get()) {
        turnAt.set(y);
      } else if (Math.abs(y - turnAt.get()) > DIRECTION_SLOP) {
        const next = goingDown ? 'down' : 'up';
        direction.set(next);
        turnAt.set(y);
        scheduleOnRN(reportDirection, next);
      }
    },
  });

  const heroStyle = useAnimatedStyle(() => ({
    transform: heroTransform(scrollY.get(), height, moving),
  }));

  const barStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [threshold - 48, threshold], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View className={cn('flex-1 bg-background', className)}>
      <Animated.View pointerEvents="none" style={[styles.hero, { height }, heroStyle]}>
        {hero}
      </Animated.View>

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[{ minHeight: windowHeight + threshold }, contentContainerStyle]}
        {...props}
      >
        <View style={{ height: height - overlap }} pointerEvents="box-none">
          {scrim ? (
            <View
              pointerEvents="none"
              style={[
                styles.scrim,
                {
                  // A gradient is a style in React Native 0.88: no gradient package. Photos
                  // darken toward black whatever the theme, so light text reads on any.
                  backgroundImage:
                    'linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.28) 45%, rgba(0, 0, 0, 0.72) 100%)',
                } as ViewStyle,
              ]}
            />
          ) : null}
          {overlay ? (
            <View style={[styles.overlay, { paddingBottom: overlap + visual.surfacePaddingSm }]}>
              {overlay}
            </View>
          ) : null}
        </View>
        <View
          className={cn('bg-background', sheetClassName)}
          style={[
            withoutClassOverrides(
              { borderTopLeftRadius: sheetRadius, borderTopRightRadius: sheetRadius },
              sheetClassName
            ),
            { minHeight: windowHeight - barHeight },
          ]}
        >
          {children}
        </View>
      </Animated.ScrollView>

      <Animated.View
        pointerEvents="none"
        aria-hidden
        style={[
          styles.bar,
          {
            height: barHeight,
            paddingTop: insets.top,
            // Clear of a control in each corner.
            paddingHorizontal: visual.surfacePaddingSm * 2 + visual.controlHeightDefault,
            backgroundColor: colors.background,
            borderBottomWidth: visual.borderWidthHairline,
            borderColor: colors.border,
          },
          barStyle,
        ]}
      >
        {title ? (
          <Text variant="title" numberOfLines={1} className="text-center">
            {title}
          </Text>
        ) : null}
      </Animated.View>

      {leading || trailing ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.controls,
            { top: insets.top, height: bar, paddingHorizontal: visual.surfacePaddingSm },
          ]}
        >
          <View pointerEvents="box-none">{leading}</View>
          <View pointerEvents="box-none">{trailing}</View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%' },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

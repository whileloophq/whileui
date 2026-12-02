import React, { createContext, useContext, useEffect } from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  makeMutable,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useMotionPolicy } from '../../lib/motion-policy';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv, type VariantProps } from '../../lib/tv';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';

const skeletonVariants = tv({
  base: 'bg-muted',
  variants: {
    variant: {
      pulse: '',
      shimmer: '',
    },
  },
  defaultVariants: { variant: 'pulse' },
});

export interface SkeletonProps extends ViewProps, VariantProps<typeof skeletonVariants> {
  className?: string;
}

type SkeletonVariant = 'pulse' | 'shimmer';

/**
 * One clock per variant for every skeleton on screen, started by the first to mount and
 * stopped by the last to unmount. A loading page holds dozens of skeletons; each running
 * its own endless animation kept the UI thread busy for one pulse, and they drifted out of
 * step.
 */
const CLOCKS: Record<
  SkeletonVariant,
  { progress: SharedValue<number>; users: number; duration: number }
> = {
  pulse: { progress: makeMutable(0), users: 0, duration: 1500 },
  shimmer: { progress: makeMutable(0), users: 0, duration: 1400 },
};

function useSkeletonClock(variant: SkeletonVariant, animate: boolean) {
  const clock = CLOCKS[variant];
  useEffect(() => {
    if (!animate) return;
    clock.users += 1;
    if (clock.users === 1) {
      clock.progress.value = withRepeat(
        withTiming(1, { duration: clock.duration, easing: Easing.linear }),
        -1,
        false
      );
    }
    return () => {
      clock.users -= 1;
      if (clock.users === 0) {
        cancelAnimation(clock.progress);
        clock.progress.value = 0;
      }
    };
  }, [animate, clock]);
  return clock.progress;
}

const SkeletonGroupContext = createContext(false);

/**
 * Pulses a whole placeholder as one view, and the skeletons inside it hold still. Each
 * skeleton animating on its own cost the UI thread one style update per skeleton per
 * frame: a loading page of thirty kept an idle iPhone simulator above 60% CPU. Internal,
 * for the skeleton blocks.
 */
export function SkeletonGroup({
  className,
  style,
  children,
  ...props
}: ViewProps & { className?: string; children?: React.ReactNode }) {
  const motion = useMotionPolicy();
  const animate = motion.animationsEnabled && !motion.reduceMotion;
  const progress = useSkeletonClock('pulse', animate);
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: animate ? interpolate(progress.value, [0, 0.5, 1], [1, 0.35, 1]) : 1,
  }));
  return (
    <SkeletonGroupContext.Provider value={true}>
      <Animated.View className={className} style={[style, pulseStyle]} {...props}>
        {children}
      </Animated.View>
    </SkeletonGroupContext.Provider>
  );
}

function Skeleton({ className, variant = 'pulse', style, ...props }: SkeletonProps) {
  const motion = useMotionPolicy();
  // Inside a group the group pulses; a pulse here too would double it.
  const grouped = useContext(SkeletonGroupContext) && variant === 'pulse';
  // Under reduced or disabled motion a skeleton holds still: no pulse, no sweep.
  const animate = motion.animationsEnabled && !motion.reduceMotion && !grouped;
  const progress = useSkeletonClock(variant ?? 'pulse', animate);
  const colors = useThemeColors();
  const visual = useVisualTokens();

  // A radius class (a circular avatar placeholder's `rounded-full`) beats the token radius.
  const radiusStyle = withoutClassOverrides({ borderRadius: visual.radiusMd }, className);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity:
      animate && variant === 'pulse' ? interpolate(progress.value, [0, 0.5, 1], [1, 0.35, 1]) : 1,
  }));

  const shimmerBandWidth = visual.skeletonShimmerBandWidth;
  const shimmerStyle = useAnimatedStyle(() => {
    if (variant !== 'shimmer') return {};
    if (!animate) return { opacity: 0 };
    return {
      transform: [{ translateX: interpolate(progress.value, [0, 1], [-shimmerBandWidth, 999]) }],
    };
  });

  if (variant === 'shimmer') {
    return (
      <View
        className={cn(skeletonVariants({ variant }), 'overflow-hidden', className)}
        style={[radiusStyle, style]}
        {...props}
      >
        <Animated.View
          style={[
            shimmerStyle,
            {
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: shimmerBandWidth,
              backgroundColor: colors.surfaceHighlight,
            },
          ]}
        />
      </View>
    );
  }

  if (grouped) {
    return (
      <View
        style={[radiusStyle, style]}
        className={cn(skeletonVariants({ variant }), className)}
        {...props}
      />
    );
  }

  return (
    <Animated.View
      style={[pulseStyle, radiusStyle, style]}
      className={cn(skeletonVariants({ variant }), className)}
      {...props}
    />
  );
}

Skeleton.displayName = 'Skeleton';

export { Skeleton, skeletonVariants };

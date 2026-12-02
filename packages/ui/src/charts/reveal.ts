import { useEffect, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { useMotionPolicy } from '../lib/motion-policy';

/**
 * 0 to 1 once, when a chart first appears: the line draws, the bars grow, the ring fills.
 * Instant under reduced or disabled motion. Nothing repeats, so a chart on screen costs
 * nothing once it has drawn.
 */
export function useChartReveal() {
  const motion = useMotionPolicy();
  const animate = motion.animationsEnabled && !motion.reduceMotion;
  const progress = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    progress.value = animate
      ? withTiming(1, {
          duration: Math.round(motion.durations.slow * 1.6),
          easing: Easing.out(Easing.cubic),
          reduceMotion: motion.reanimatedReduceMotion,
        })
      : 1;
  }, [animate, motion.durations.slow, motion.reanimatedReduceMotion, progress]);
  return progress;
}

/** A chart's drawing width, which only layout knows. */
export function useChartWidth(fixed?: number) {
  const [measured, setMeasured] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setMeasured(event.nativeEvent.layout.width);
  return { width: fixed ?? measured, onLayout: fixed === undefined ? onLayout : undefined };
}

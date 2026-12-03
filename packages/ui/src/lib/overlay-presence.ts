import { useEffect, useRef, useState } from 'react';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useMotionPolicy } from './motion-policy';

interface OverlayPresenceOptions {
  visible: boolean;
  openDuration: number;
  closeDuration: number;
}

/**
 * Keeps an overlay mounted through its exit animation. `progress` runs 0 → 1 on open and
 * back to 0 on close; `mounted` drops when the exit animation reports it finished, not on
 * a timer beside it, which a busy JS thread let fire early or late. Only the latest
 * animation may unmount it, so an exit that an opening interrupted never does. Reduced
 * motion and the disabled test policy collapse both durations to zero.
 */
export function useOverlayPresence({
  visible,
  openDuration,
  closeDuration,
}: OverlayPresenceOptions) {
  const motion = useMotionPolicy();
  const progress = useSharedValue(0);
  const [mounted, setMounted] = useState(visible);
  const [prevVisible, setPrevVisible] = useState(visible);
  const latest = useRef(0);

  // Open in the prop-change render so the first animation frame has a mounted panel.
  if (prevVisible !== visible) {
    setPrevVisible(visible);
    if (visible) setMounted(true);
  }

  useEffect(() => {
    if (!mounted) return;
    latest.current += 1;
    const run = latest.current;
    const unmountIfLatest = () => {
      if (latest.current === run) setMounted(false);
    };
    const duration =
      motion.reduceMotion || !motion.animationsEnabled ? 0 : visible ? openDuration : closeDuration;
    progress.value = withTiming(
      visible ? 1 : 0,
      {
        duration,
        reduceMotion: motion.reanimatedReduceMotion,
        easing: visible ? Easing.bezier(0.2, 0.8, 0.2, 1) : Easing.bezier(0.4, 0, 1, 1),
      },
      (finished) => {
        'worklet';
        if (finished && !visible) scheduleOnRN(unmountIfLatest);
      }
    );
  }, [
    mounted,
    visible,
    progress,
    openDuration,
    closeDuration,
    motion.animationsEnabled,
    motion.reduceMotion,
    motion.reanimatedReduceMotion,
  ]);

  return { mounted, progress };
}

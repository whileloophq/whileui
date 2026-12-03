import React, { createContext, useContext, useEffect } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ScrollViewProps,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  useNativeGesture,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { cn } from '../lib/cn';
import { useMotionPolicy } from '../lib/motion-policy';

/** Share of the panel's height a drag must pass for the sheet to close on release. */
const CLOSE_DISTANCE = 0.3;
/** A downward flick at this speed (points per second) closes the sheet from any distance. */
const CLOSE_VELOCITY = 1000;

export interface SheetDrag {
  /** How far the panel has been dragged down, in points; 0 at rest. */
  offset: SharedValue<number>;
  /** The panel's height, for turning `offset` into a share. */
  height: SharedValue<number>;
  /** False on the web, where a sheet closes with Escape or a click outside. */
  enabled: boolean;
  pan: ReturnType<typeof usePanGesture>;
  onPanelLayout: (event: LayoutChangeEvent) => void;
  scroll: {
    gesture: ReturnType<typeof useNativeGesture>;
    /** The list, for holding it at its top while the panel is pulled down. */
    node: ReturnType<typeof useAnimatedRef<Animated.ScrollView>>;
    /** The list's scroll position, written by `SheetDragScrollView`. */
    y: SharedValue<number>;
  };
}

/**
 * Drag-to-dismiss for a bottom sheet, on the UI thread. The panel follows the finger
 * down, and on release closes past `CLOSE_DISTANCE` of its height or on a fast flick,
 * otherwise springs back.
 *
 * A drag that starts in the sheet's scroll view moves the panel only once the list is at
 * its top, as iOS's own sheets do; until then the list scrolls. While the panel is pulled
 * down the list is held at its top, so the two never move at once, and pushing back up
 * past the starting point hands the finger back to the list. The backdrop, Android back
 * and the close button stay the non-drag ways out.
 */
export function useSheetDrag({ open, onDismiss }: { open: boolean; onDismiss: () => void }) {
  const enabled = Platform.OS !== 'web';
  const motion = useMotionPolicy();
  const spring = motion.springs.responsive;
  const offset = useSharedValue(0);
  const height = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const touchInList = useSharedValue(false);
  const following = useSharedValue(false);
  const fromList = useSharedValue(false);
  const anchor = useSharedValue(0);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  // Each opening starts at rest, wherever the last drag left the panel.
  useEffect(() => {
    if (open) offset.value = 0;
  }, [open, offset]);

  // Only says whether the finger is in the list; the list's own scrolling is untouched.
  const scrollGesture = useNativeGesture({
    enabled,
    onBegin: () => {
      'worklet';
      touchInList.set(true);
    },
    onFinalize: () => {
      'worklet';
      touchInList.set(false);
    },
  });

  const pan = usePanGesture({
    enabled,
    testID: 'sheet-drag',
    // Vertical only: a horizontal swipe in the content, such as a carousel, keeps working.
    activeOffsetY: [-10, 10],
    failOffsetX: [-20, 20],
    simultaneousWith: scrollGesture,
    onBegin: () => {
      'worklet';
      following.set(false);
    },
    onUpdate: (event) => {
      'worklet';
      if (!following.get() && (!touchInList.get() || scrollY.get() <= 0)) {
        following.set(true);
        fromList.set(touchInList.get());
        anchor.set(event.translationY);
      }
      if (!following.get()) return;
      const pulled = event.translationY - anchor.get();
      offset.set(Math.max(0, pulled));
      if (!fromList.get()) return;
      // Pushed back above where the pull began: the list scrolls again. Hold the list at
      // its top only while the panel is actually down, or an upward swipe from the top
      // would be pinned there.
      if (pulled < 0) following.set(false);
      else if (pulled > 0) scrollTo(scrollRef, 0, 0, false);
    },
    onDeactivate: (event) => {
      'worklet';
      following.set(false);
      if (offset.get() === 0) return;
      const pastDistance = offset.get() > height.get() * CLOSE_DISTANCE;
      const flicked = event.velocityY > CLOSE_VELOCITY;
      if (!event.canceled && (pastDistance || flicked)) {
        // The panel stays where the finger left it; the close animation carries it out.
        scheduleOnRN(onDismiss);
      } else {
        offset.set(withSpring(0, spring));
      }
    },
  });

  const onPanelLayout = (event: LayoutChangeEvent) => {
    height.set(event.nativeEvent.layout.height);
  };

  return {
    offset,
    height,
    enabled,
    pan,
    onPanelLayout,
    scroll: { gesture: scrollGesture, node: scrollRef, y: scrollY },
  } satisfies SheetDrag;
}

/**
 * Inside a Modal, gestures need a root of their own on Android, because the Modal is a
 * separate window from the app's root view.
 */
export function SheetDragRoot({ children }: { children: React.ReactNode }) {
  return <GestureHandlerRootView style={styles.fill}>{children}</GestureHandlerRootView>;
}

/** The panel's draggable area, which is the whole panel. */
export function SheetDragArea({ drag, children }: { drag: SheetDrag; children: React.ReactNode }) {
  return <GestureDetector gesture={drag.pan}>{children}</GestureDetector>;
}

/** The small bar at the top of a sheet that says it can be pulled down. */
export function SheetGrabber({ className }: { className?: string }) {
  return (
    <View
      testID="sheet-grabber"
      aria-hidden
      pointerEvents="none"
      className="items-center pt-2 pb-1"
    >
      <View className={cn('h-1 w-9 rounded-full bg-border', className)} />
    </View>
  );
}

const SheetDragContext = createContext<SheetDrag | null>(null);
export const SheetDragProvider = SheetDragContext.Provider;
export const useSheetDragContext = () => useContext(SheetDragContext);

export type SheetDragScrollProps = ScrollViewProps & { className?: string };

/**
 * A scroll view that takes part in the sheet's drag: it reports its position and is held
 * at the top while the panel is pulled down. A caller's `onScroll` still runs.
 */
export function SheetDragScrollView({
  drag,
  onScroll: callerOnScroll,
  ...props
}: SheetDragScrollProps & { drag: SheetDrag }) {
  const scrollY = drag.scroll.y;
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
      if (callerOnScroll) scheduleOnRN(callerOnScroll, { nativeEvent: event } as never);
    },
  });
  // `drag` carries a Reanimated animated ref, which the React Compiler rule reads as a
  // React ref; nothing here reads `.current`, it is handed to the views that own it.
  return (
    // eslint-disable-next-line react-hooks/refs -- a gesture object, not a ref read
    <GestureDetector gesture={drag.scroll.gesture}>
      <Animated.ScrollView
        // eslint-disable-next-line react-hooks/refs -- the animated ref, given to its view
        ref={drag.scroll.node}
        onScroll={onScroll}
        scrollEventThrottle={16}
        // The panel takes the pull at the top, so the list must not bounce or stretch there.
        bounces={false}
        overScrollMode="never"
        {...props}
      />
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });

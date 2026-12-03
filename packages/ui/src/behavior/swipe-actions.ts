import { useState } from 'react';
import { Platform } from 'react-native';
import { usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import { useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useAgentControl } from '../lib/agent-control';
import { useMotionPolicy } from '../lib/motion-policy';

/** One action behind a row. */
export interface SwipeAction {
  /** Identifies the action; an agent runs it by this name. */
  id: string;
  /** Its name, on its button and in a screen reader's actions menu. */
  label: string;
  /** Runs the action. The row closes first. */
  onPress: () => void;
  /** Draws it as destructive, such as Delete. @default false */
  destructive?: boolean;
}

export type SwipeSide = 'leading' | 'trailing';

export interface UseSwipeActionsProps {
  /** Revealed by a swipe toward the end, from the leading edge. */
  leading?: readonly SwipeAction[];
  /** Revealed by a swipe toward the start, from the trailing edge. */
  trailing?: readonly SwipeAction[];
  /** Names the row for agents, as its content reads. */
  label: string;
  /** The width of one action's button, in points. */
  actionWidth: number;
  /** Refuses swipes and actions. @default false */
  disabled?: boolean;
  /** The row's own press, such as opening the item. A press on an open row closes it. */
  onPress?: () => void;
}

export interface SwipeActionsRow {
  /** Which side is open, if either. */
  open: SwipeSide | null;
  /** How far the content has moved, on the UI thread: translate the content by it. */
  offset: SharedValue<number>;
  /** Put on the row with a `GestureDetector`. */
  gesture: PanGesture;
  /** Opens a side, as a swipe would, or closes with `null`. */
  setOpen: (side: SwipeSide | null) => void;
  /** Spread on the row's content: its press, and the actions a screen reader offers. */
  getContentProps: () => {
    /** Absent while the row is closed and has no press of its own: it is not a button then. */
    onPress?: () => void;
    accessibilityActions: { name: string; label: string }[];
    onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => void;
  };
  /** Spread on an action's `Pressable`. Focusing it on the web opens its side. */
  getActionProps: (id: string) => {
    'aria-label': string;
    onPress: () => void;
    onFocus?: () => void;
    disabled: boolean;
  };
  /** Whether a side's buttons are hidden from native screen readers, which use the menu. */
  hiddenFromReaders: (side: SwipeSide) => boolean;
}

/**
 * Swipe actions for a list row: archive, flag, delete. Put `gesture` on the row, translate
 * the content by `offset`, and lay each side's buttons under it. A swipe opens a side and
 * a short one springs back. Screen readers get every action in the row's actions menu,
 * the web reaches the buttons by keyboard and opens a side as one takes focus, and agents
 * run an action by its `id`. A full swipe never fires an action: a delete is always a
 * second, deliberate press.
 */
export function useSwipeActions({
  leading = [],
  trailing = [],
  label,
  actionWidth,
  disabled = false,
  onPress,
}: UseSwipeActionsProps): SwipeActionsRow {
  const motion = useMotionPolicy();
  const spring = motion.springs.responsive;
  const [open, setOpenState] = useState<SwipeSide | null>(null);
  const offset = useSharedValue(0);
  const start = useSharedValue(0);
  const leadingWidth = leading.length * actionWidth;
  const trailingWidth = trailing.length * actionWidth;

  const restingOffset = (side: SwipeSide | null) =>
    side === 'leading' ? leadingWidth : side === 'trailing' ? -trailingWidth : 0;

  function setOpen(side: SwipeSide | null) {
    setOpenState(side);
    const to = restingOffset(side);
    offset.set(motion.animationsEnabled ? withSpring(to, spring) : to);
  }

  /** Where a drag of `travel` puts the content: past the actions, it resists. */
  const reach = (travel: number) => {
    'worklet';
    const next = start.get() + travel;
    const max = leadingWidth;
    const min = -trailingWidth;
    return next > max ? max + (next - max) * 0.2 : next < min ? min + (next - min) * 0.2 : next;
  };

  const gesture = usePanGesture({
    enabled: !disabled,
    // Sideways only, so the list still scrolls under a vertical swipe.
    activeOffsetX: [-10, 10],
    failOffsetY: [-8, 8],
    onBegin: () => {
      'worklet';
      start.set(offset.get());
    },
    onUpdate: (event) => {
      'worklet';
      offset.set(reach(event.translationX));
    },
    onDeactivate: (event) => {
      'worklet';
      // From the release itself: a quick flick can lift with movement no update has seen.
      const at = reach(event.translationX);
      const flick = event.velocityX;
      const side: SwipeSide | null =
        leadingWidth > 0 && (at > leadingWidth / 2 || (flick > 600 && at > 0))
          ? 'leading'
          : trailingWidth > 0 && (at < -trailingWidth / 2 || (flick < -600 && at < 0))
            ? 'trailing'
            : null;
      scheduleOnRN(setOpen, side);
    },
  });

  const all = [...leading, ...trailing];
  const sideOf = (id: string): SwipeSide =>
    leading.some((action) => action.id === id) ? 'leading' : 'trailing';

  function press() {
    if (open) setOpen(null);
    else if (!disabled) onPress?.();
  }

  function run(id: string) {
    const action = all.find((entry) => entry.id === id);
    if (!action || disabled) return;
    setOpen(null);
    action.onPress();
  }

  useAgentControl({
    kind: 'swipe-row',
    label,
    read: () => ({
      open,
      actions: all.map(({ id, label: actionLabel, destructive }) => ({
        id,
        label: actionLabel,
        ...(destructive ? { destructive: true } : null),
      })),
      ...(disabled ? { disabled: true } : null),
    }),
    actions: disabled
      ? {}
      : {
          ...(onPress ? { press: () => onPress() } : null),
          ...Object.fromEntries(all.map((action) => [action.id, () => run(action.id)])),
        },
  });

  return {
    open,
    offset,
    gesture,
    setOpen,
    getContentProps: () => ({
      ...(onPress || open ? { onPress: press } : null),
      accessibilityActions: all.map(({ id, label: actionLabel }) => ({
        name: id,
        label: actionLabel,
      })),
      onAccessibilityAction: (event) => run(event.nativeEvent.actionName),
    }),
    getActionProps: (id) => ({
      // The button's word first, then its row: "Delete, Inbox: …" tells one row's Delete
      // from the next, and still begins with what voice control sees.
      'aria-label': `${all.find((action) => action.id === id)?.label ?? id}, ${label}`,
      onPress: () => run(id),
      ...(Platform.OS === 'web' ? { onFocus: () => setOpen(sideOf(id)) } : null),
      disabled,
    }),
    // On the web the buttons stay in the tab order and a side opens as one takes focus;
    // native readers reach them through the row's actions menu instead.
    hiddenFromReaders: (side) => Platform.OS !== 'web' && open !== side,
  };
}

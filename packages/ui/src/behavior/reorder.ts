import { useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, type LayoutChangeEvent } from 'react-native';
import { usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useAgentControl } from '../lib/agent-control';

/** One item of a reorderable list. */
export interface ReorderItem {
  id: string;
  /** What the item is called: in its handle's name, in announcements, and for agents. */
  label: string;
}

export interface UseReorderProps {
  /** The items in their current order. */
  items: readonly ReorderItem[];
  /** Called with every ID in the new order once an item lands somewhere else. */
  onReorder: (order: string[]) => void;
  /** Names the list for agents. */
  label: string;
  /** Refuses drags, keys and agent steps. @default false */
  disabled?: boolean;
}

/** The list's shared state, handed to each row's `useReorderRow`. */
export interface ReorderList {
  items: readonly ReorderItem[];
  disabled: boolean;
  /** Moves an item to an index, as a drag would. */
  move: (id: string, to: number) => void;
  /** The dragged row's index, on the UI thread; -1 when none. */
  dragging: SharedValue<number>;
  /** Every row's height, by index. */
  heights: SharedValue<number[]>;
  /** How far every row sits from its place, by index, on the UI thread. */
  offsets: SharedValue<number[]>;
  /** The last move, in words: render it in a web live region. Native is told directly. */
  announcement: string;
}

export interface ReorderHandleProps {
  accessible: true;
  accessibilityRole: 'button';
  'aria-label': string;
  accessibilityHint: string;
  accessibilityActions: { name: 'moveUp' | 'moveDown'; label: string }[];
  onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => void;
  tabIndex?: 0 | -1;
  onKeyDown?: (event: { nativeEvent: { key: string }; preventDefault(): void }) => void;
}

export interface ReorderRow {
  /** Put on the row's handle with a `GestureDetector`. */
  gesture: PanGesture;
  /** Put on the row: it follows a drag, steps aside for one, and rises while dragged. */
  style: ReturnType<typeof useAnimatedStyle>;
  /** Put on the row: its height tells the others how far to move. */
  onLayout: (event: LayoutChangeEvent) => void;
  /** Spread on the row's handle. */
  handleProps: ReorderHandleProps;
}

/**
 * Drag-to-reorder for a list's order: the list calls this, and each row component calls
 * `useReorderRow(list, index)`. Screen readers move a row with its handle's Move up and Move
 * down actions and hear its new place, the web moves it with the arrow keys on its handle,
 * and agents with `move(id, index)`.
 */
export function useReorder({
  items,
  onReorder,
  label,
  disabled = false,
}: UseReorderProps): ReorderList {
  const dragging = useSharedValue(-1);
  const heights = useSharedValue<number[]>([]);
  const offsets = useSharedValue<number[]>([]);
  const [announcement, setAnnouncement] = useState('');

  const latest = useRef({ items, onReorder });
  useLayoutEffect(() => {
    latest.current = { items, onReorder };
  });

  // Once React has drawn the new order, every row is in its place again.
  const orderKey = items.map((item) => item.id).join('|');
  useLayoutEffect(() => {
    dragging.set(-1);
    offsets.set([]);
  }, [dragging, offsets, orderKey]);

  function move(id: string, to: number) {
    const current = latest.current.items.map((item) => item.id);
    const from = current.indexOf(id);
    if (from < 0 || disabled) return;
    const target = Math.max(0, Math.min(current.length - 1, to));
    if (target === from) {
      offsets.set([]);
      dragging.set(-1);
      return;
    }
    current.splice(target, 0, ...current.splice(from, 1));
    latest.current.onReorder(current);
    const said = `${latest.current.items[from]!.label}, position ${target + 1} of ${current.length}`;
    if (Platform.OS === 'web') setAnnouncement(said);
    else AccessibilityInfo.announceForAccessibility(said);
  }

  useAgentControl({
    kind: 'reorderable-list',
    label,
    read: () => ({
      order: items.map(({ id, label: itemLabel }) => ({ id, label: itemLabel })),
      ...(disabled ? { disabled: true } : null),
    }),
    actions: disabled
      ? {}
      : {
          move: (id, to) => {
            const index = Number(to);
            if (!items.some((item) => item.id === String(id))) {
              throw new Error(`No item "${String(id)}" in "${label}".`);
            }
            if (!Number.isInteger(index) || index < 0 || index >= items.length) {
              throw new Error(`"${label}" takes an index from 0 to ${items.length - 1}.`);
            }
            move(String(id), index);
          },
        },
  });

  return { items, disabled, move, dragging, heights, offsets, announcement };
}

/**
 * One row of a `useReorder` list. A drag on its handle carries it and slides the rows it
 * passes, all on the UI thread, and the list's order changes once, when it lands.
 */
export function useReorderRow(list: ReorderList, index: number): ReorderRow {
  const { items, disabled, move, dragging, heights, offsets } = list;
  const count = items.length;
  const item = items[index]!;

  /** Where the dragged row would land, from how far it has travelled. */
  const targetFor = (travel: number) => {
    'worklet';
    const sizes = heights.get();
    let target = index;
    let passed = 0;
    if (travel > 0) {
      for (let row = index + 1; row < count; row += 1) {
        const size = sizes[row] ?? 0;
        if (travel > passed + size / 2) target = row;
        passed += size;
      }
    } else {
      for (let row = index - 1; row >= 0; row -= 1) {
        const size = sizes[row] ?? 0;
        if (-travel > passed + size / 2) target = row;
        passed += size;
      }
    }
    return target;
  };

  const gesture = usePanGesture({
    enabled: !disabled,
    // Vertical: the handle is for moving the row; the rest of the row scrolls the list.
    activeOffsetY: [-4, 4],
    onActivate: () => {
      'worklet';
      dragging.set(index);
    },
    onUpdate: (event) => {
      'worklet';
      const travel = event.translationY;
      const target = targetFor(travel);
      const size = heights.get()[index] ?? 0;
      const next: number[] = [];
      for (let row = 0; row < count; row += 1) {
        // The rows between the dragged row's place and its target step aside by its height.
        next[row] =
          row === index
            ? travel
            : index < row && row <= target
              ? -size
              : target <= row && row < index
                ? size
                : 0;
      }
      offsets.set(next);
    },
    onDeactivate: (event) => {
      'worklet';
      const id = items[index]!.id;
      scheduleOnRN(move, id, targetFor(event.translationY));
    },
    onFinalize: (event) => {
      'worklet';
      if (event.canceled) {
        offsets.set([]);
        dragging.set(-1);
      }
    },
  });

  const style = useAnimatedStyle(() => {
    const lifted = dragging.get() === index;
    return {
      transform: [{ translateY: offsets.get()[index] ?? 0 }],
      zIndex: lifted ? 1 : 0,
      opacity: lifted ? 0.92 : 1,
    };
  });

  function onLayout(event: LayoutChangeEvent) {
    const height = event.nativeEvent.layout.height;
    // On the UI thread, in place: every row lays out in the same frame, and a copy read on
    // the JS thread is stale on native, so each row's write would drop the others'.
    heights.modify((sizes) => {
      'worklet';
      sizes[index] = height;
      return sizes;
    }, true);
  }

  const toward = (by: -1 | 1) => move(item.id, index + by);

  const handleProps: ReorderHandleProps = {
    accessible: true,
    accessibilityRole: 'button',
    'aria-label': `Reorder ${item.label}`,
    accessibilityHint: `Position ${index + 1} of ${count}. Drag, or use the move actions.`,
    accessibilityActions: [
      ...(index > 0 ? [{ name: 'moveUp' as const, label: 'Move up' }] : []),
      ...(index < count - 1 ? [{ name: 'moveDown' as const, label: 'Move down' }] : []),
    ],
    onAccessibilityAction: (event) => toward(event.nativeEvent.actionName === 'moveUp' ? -1 : 1),
    ...(Platform.OS === 'web'
      ? {
          tabIndex: disabled ? -1 : 0,
          onKeyDown: (event) => {
            const key = event.nativeEvent.key;
            if (key === 'ArrowUp') toward(-1);
            else if (key === 'ArrowDown') toward(1);
            else return;
            event.preventDefault();
          },
        }
      : null),
  };

  return { gesture, style, onLayout, handleProps };
}

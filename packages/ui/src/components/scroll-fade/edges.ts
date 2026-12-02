import { useRef, useState } from 'react';
import type { ScrollViewProps } from 'react-native';

/** Which ends of a scrolling row have more beyond them, and so fade. */
export interface FadingEdges {
  start: boolean;
  end: boolean;
}

/** How far each fade reaches into the row, in points. */
export const FADE_SIZE = 24;

/** Scrolling rests on fractions of a point; within this of an end counts as the end. */
const AT_END = 1;

/**
 * The ends with more to scroll toward them, from where the row is and how big it is. A
 * browser counts a right-to-left row's offset below zero, so the distance is its size.
 */
export function fadingEdges({
  offset,
  viewport,
  content,
}: {
  offset: number;
  viewport: number;
  content: number;
}): FadingEdges {
  const scrolled = Math.abs(offset);
  return { start: scrolled > AT_END, end: scrolled + viewport < content - AT_END };
}

type EdgeHandlers = Pick<
  ScrollViewProps,
  'onLayout' | 'onContentSizeChange' | 'onScroll' | 'scrollEventThrottle'
>;

/**
 * Follows a horizontal scroll row's size and position, and gives which ends fade. It sets
 * state only when an end changes, so scrolling re-renders nothing in between.
 */
export function useFadingEdges(caller: EdgeHandlers) {
  const size = useRef({ offset: 0, viewport: 0, content: 0 });
  const [edges, setEdges] = useState<FadingEdges>({ start: false, end: false });
  const shown = useRef(edges);
  const update = () => {
    const next = fadingEdges(size.current);
    if (next.start === shown.current.start && next.end === shown.current.end) return;
    shown.current = next;
    setEdges(next);
  };
  const handlers: Required<EdgeHandlers> = {
    onLayout: (event) => {
      size.current.viewport = event.nativeEvent.layout.width;
      update();
      caller.onLayout?.(event);
    },
    onContentSizeChange: (width, height) => {
      size.current.content = width;
      update();
      caller.onContentSizeChange?.(width, height);
    },
    onScroll: (event) => {
      size.current.offset = event.nativeEvent.contentOffset.x;
      update();
      caller.onScroll?.(event);
    },
    scrollEventThrottle: caller.scrollEventThrottle ?? 16,
  };
  return { edges, handlers };
}

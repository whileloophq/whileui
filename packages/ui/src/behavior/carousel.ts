import { useEffect, useRef, useState } from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from 'react-native';
import { useAgentControl } from '../lib/agent-control';

/** One slide. */
export interface CarouselSlide {
  id: string;
  /** What the slide shows, in a few words: its dot's name and its announcement. */
  label: string;
}

export interface UseCarouselProps {
  slides: readonly CarouselSlide[];
  /** Names the carousel for screen readers and agents. */
  label: string;
  /** The current slide's index, supplied by the caller. Omit for uncontrolled. */
  index?: number;
  /** The slide shown first, in uncontrolled mode. @default 0 */
  defaultIndex?: number;
  /** Called with the index a swipe, a dot or an agent moved to. */
  onIndexChange?: (index: number) => void;
}

export interface CarouselScrollProps {
  ref: React.RefObject<ScrollViewInstance | null>;
  horizontal: true;
  pagingEnabled: true;
  showsHorizontalScrollIndicator: false;
  scrollEventThrottle: number;
  onLayout: (event: LayoutChangeEvent) => void;
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onScrollBeginDrag: () => void;
}

export interface CarouselSlideProps {
  role: 'group';
  'aria-roledescription': 'slide';
  'aria-label': string;
  style: { width: number };
}

export interface Carousel {
  /** The slide in view. */
  index: number;
  /** Shows a slide, as a dot does. */
  go: (index: number) => void;
  /** Spread on the horizontal `ScrollView`. */
  getScrollProps: () => CarouselScrollProps;
  /** Spread on each slide's container: one page wide, and announced as a slide. */
  getSlideProps: (index: number) => CarouselSlideProps;
}

/**
 * Carousel behavior: slides a page wide in a horizontal scroll view that snaps. A swipe,
 * `go` and agents all move it, and the slide in view follows each. Draw dots or arrows
 * that call `go`: `useSingleSelection` with `role: 'tab'` makes dots a keyboard can reach.
 * It never moves on its own: autoplay takes the page from someone still reading it.
 */
export function useCarousel({
  slides,
  label,
  index: controlled,
  defaultIndex = 0,
  onIndexChange,
}: UseCarouselProps): Carousel {
  const scroll = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [internal, setInternal] = useState(defaultIndex);
  const index = Math.min(Math.max(controlled ?? internal, 0), Math.max(slides.length - 1, 0));
  // Where the scroll view rests, so a swipe's own scroll is not answered with a scrollTo.
  const shown = useRef(index);
  // A dot's jump scrolls past the slides between; they are not stops on the way.
  const heading = useRef<number | null>(null);

  function settle(next: number) {
    if (next === index) return;
    if (controlled === undefined) setInternal(next);
    onIndexChange?.(next);
  }

  function go(next: number) {
    const target = Math.min(Math.max(next, 0), slides.length - 1);
    settle(target);
  }

  // A dot, an agent or the caller moved the index: bring that slide into view.
  useEffect(() => {
    if (width === 0 || shown.current === index) return;
    shown.current = index;
    heading.current = index;
    scroll.current?.scrollTo({ x: index * width, animated: true });
  }, [index, width]);

  useAgentControl({
    kind: 'carousel',
    label,
    read: () => ({
      index,
      count: slides.length,
      slides: slides.map(({ id, label: slideLabel }) => ({ id, label: slideLabel })),
    }),
    actions: {
      go: (input) => {
        const next = Number(input);
        if (!Number.isInteger(next) || next < 0 || next >= slides.length) {
          throw new Error(`"${label}" takes an index from 0 to ${slides.length - 1}.`);
        }
        go(next);
      },
    },
  });

  return {
    index,
    go,
    getScrollProps: () => ({
      ref: scroll,
      horizontal: true,
      pagingEnabled: true,
      showsHorizontalScrollIndicator: false,
      scrollEventThrottle: 16,
      onLayout: (event) => setWidth(event.nativeEvent.layout.width),
      onScroll: (event) => {
        if (width === 0) return;
        const resting = Math.round(event.nativeEvent.contentOffset.x / width);
        if (heading.current !== null) {
          if (resting === heading.current) heading.current = null;
          return;
        }
        if (resting === shown.current) return;
        shown.current = resting;
        settle(Math.min(Math.max(resting, 0), slides.length - 1));
      },
      // A finger takes over from a jump still on its way.
      onScrollBeginDrag: () => {
        heading.current = null;
      },
    }),
    getSlideProps: (at) => ({
      role: 'group',
      'aria-roledescription': 'slide',
      'aria-label': `${at + 1} of ${slides.length}: ${slides[at]?.label ?? ''}`,
      style: { width },
    }),
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import {
  Platform,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewProps,
} from 'react-native';
import { AgentHidden } from '../../lib/agent-control';
import { useCarousel, type CarouselSlide, type UseCarouselProps } from '../../behavior/carousel';
import { cn } from '../../lib/cn';
import { focusRingInset } from '../../lib/focus-ring';
import { useSingleSelection } from '../../behavior/single-selection';
import { Pressable } from '../pressable';

// class-overrides: none -- the dots size from classes the caller does not reach; `className` places the carousel

export interface CarouselProps<T extends CarouselSlide> extends UseCarouselProps {
  slides: readonly T[];
  /** Draws one slide, a page wide. */
  renderSlide: (slide: T, index: number) => React.ReactNode;
  className?: string;
}

/** The dots: a tab list, one Tab stop with arrow keys between dots on the web. */
function CarouselDots({
  slides,
  index,
  label,
  go,
}: {
  slides: readonly CarouselSlide[];
  index: number;
  label: string;
  go: (index: number) => void;
}) {
  const dots = useSingleSelection({
    items: slides,
    role: 'tab',
    label: `${label}, choose a slide`,
    value: slides[index]?.id,
    onValueChange: (id) => go(slides.findIndex((slide) => slide.id === id)),
  });
  return (
    <View {...dots.getGroupProps()} className="flex-row justify-center">
      {slides.map((slide, at) => {
        const item = dots.getItemProps(slide.id);
        const current = item['aria-selected'];
        return (
          <Pressable
            key={slide.id}
            {...item}
            // A dot shows no words, so it is named: the slide's place and what it shows.
            aria-label={`Slide ${at + 1}, ${slide.label}`}
            focusIndicator="inset"
            className="h-12 min-w-8 items-center justify-center rounded-full px-1.5"
          >
            <View
              className={cn(
                'h-2 rounded-full',
                current ? 'w-6 bg-primary' : 'w-2 bg-muted-foreground/40'
              )}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

/** How long the scroll view rests on a page before the slides beside it are drawn. */
const REST_MS = 150;

/**
 * Which slides' content is drawn: the current one at once, so a jump lands on a drawn
 * page; those beside it once the scroll view rests on a page, so the next swipe does too;
 * and every slide drawn before, so going back neither redraws nor reloads it. The rest
 * stay empty boxes a page wide, so a long carousel of photos costs only the few it has
 * shown. Nothing is drawn between pages: changing the scroll view under a snap still
 * landing makes WebKit stop short of the slide.
 */
function useDrawnSlides(index: number) {
  const [drawn, setDrawn] = useState(() => new Set([index - 1, index, index + 1]));
  const latest = useRef(index);
  const onPage = useRef(true);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drawBesideOnRest = useCallback(() => {
    clearTimeout(rest.current);
    rest.current = setTimeout(() => {
      // Between pages: the scroll that lands it will ask again.
      if (!onPage.current) return;
      const at = latest.current;
      const beside = [at - 1, at, at + 1];
      setDrawn((now) => (beside.every((b) => now.has(b)) ? now : new Set([...now, ...beside])));
    }, REST_MS);
  }, []);
  useEffect(() => {
    latest.current = index;
    drawBesideOnRest();
  }, [index, drawBesideOnRest]);
  useEffect(() => () => clearTimeout(rest.current), []);
  return {
    isDrawn: (at: number) => at === index || drawn.has(at),
    /** Call from the scroll view's `onScroll`: drawing waits until it rests on a page. */
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const width = nativeEvent.layoutMeasurement.width;
      const pages = width > 0 ? nativeEvent.contentOffset.x / width : 0;
      onPage.current = Math.abs(pages - Math.round(pages)) < 0.01;
      drawBesideOnRest();
    },
  };
}

/**
 * Slides a page wide that a person swipes between, with a dot for each below: featured
 * classes, a product's photos, onboarding. The dots are tabs, so a keyboard moves between
 * them with the arrow keys and a screen reader hears which slide is current. It never
 * advances on its own.
 */
export function Carousel<T extends CarouselSlide>({
  slides,
  renderSlide,
  className,
  ...behavior
}: CarouselProps<T>) {
  const carousel = useCarousel({ slides, ...behavior });
  const drawn = useDrawnSlides(carousel.index);
  const scroll = carousel.getScrollProps();
  return (
    <View
      // A carousel, as the WAI-ARIA pattern names it; React Native's types lack the attribute.
      {...({ role: 'region', 'aria-roledescription': 'carousel' } as ViewProps)}
      aria-label={behavior.label}
      className={cn('gap-2', className)}
    >
      <ScrollView
        {...scroll}
        {...(Platform.OS === 'web' && slides.length > 1
          ? ({
              role: 'group',
              'aria-label': `${behavior.label} slides`,
              tabIndex: 0,
            } as unknown as ViewProps)
          : null)}
        className={focusRingInset}
        onScroll={(event) => {
          scroll.onScroll(event);
          drawn.onScroll(event);
        }}
      >
        {slides.map((slide, index) => (
          <View key={slide.id} {...(carousel.getSlideProps(index) as unknown as ViewProps)}>
            <AgentHidden hidden={index !== carousel.index}>
              {drawn.isDrawn(index) ? renderSlide(slide, index) : null}
            </AgentHidden>
          </View>
        ))}
      </ScrollView>
      {/* The carousel is one agent control; its dots would be a second. */}
      <AgentHidden>
        <CarouselDots
          slides={slides}
          index={carousel.index}
          label={behavior.label}
          go={carousel.go}
        />
      </AgentHidden>
    </View>
  );
}

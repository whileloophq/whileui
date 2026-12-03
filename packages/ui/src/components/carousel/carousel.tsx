import type React from 'react';
import { ScrollView, View, type ViewProps } from 'react-native';
import { AgentHidden } from '../../lib/agent-control';
import { useCarousel, type CarouselSlide, type UseCarouselProps } from '../../behavior/carousel';
import { cn } from '../../lib/cn';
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
  return (
    <View
      // A carousel, as the WAI-ARIA pattern names it; React Native's types lack the attribute.
      {...({ role: 'region', 'aria-roledescription': 'carousel' } as ViewProps)}
      aria-label={behavior.label}
      className={cn('gap-2', className)}
    >
      <ScrollView {...carousel.getScrollProps()}>
        {slides.map((slide, index) => (
          <View key={slide.id} {...(carousel.getSlideProps(index) as unknown as ViewProps)}>
            {renderSlide(slide, index)}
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

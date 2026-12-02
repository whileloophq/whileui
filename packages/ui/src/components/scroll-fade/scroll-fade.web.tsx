import React, { useEffect, useRef } from 'react';
import { useComposedRefs } from '@rn-primitives/hooks';
import { ScrollView } from 'react-native';
import { withoutClassOverrides } from '../../lib/class-overrides';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { FADE_SIZE, useFadingEdges } from './edges';
import type { ScrollFadeProps } from './scroll-fade-props';

export type { ScrollFadeProps } from './scroll-fade-props';

type ScrollViewInstance = React.ComponentRef<typeof ScrollView>;

/** The scroller's DOM node, as far as this file touches it: the package has no DOM types. */
interface ScrollerNode {
  setAttribute(name: string, value: string): void;
  style: { setProperty(name: string, value: string): void };
}
type Window = { getComputedStyle(node: ScrollerNode): { direction: string } };

/**
 * The web's `ScrollFade`: a CSS mask on the scroller fades the row itself, over any
 * background. The scroller's `data-edge-fade` lists the sides it fades, `left` and
 * `right`, which the clipped-text check reads as cuts that show there is more.
 */
const ScrollFade: ForwardRefComponent<ScrollViewInstance, ScrollFadeProps> = React.forwardRef(
  (
    {
      onLayout,
      onContentSizeChange,
      onScroll,
      scrollEventThrottle,
      className,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const scroller = useRef<ScrollViewInstance>(null);
    const composedRef = useComposedRefs(scroller, ref);
    const { edges, handlers } = useFadingEdges({
      onLayout,
      onContentSizeChange,
      onScroll,
      scrollEventThrottle,
    });

    useEffect(() => {
      const node = scroller.current?.getScrollableNode?.() as unknown as ScrollerNode | undefined;
      if (!node) return;
      // Start and end follow the page's direction; the mask is drawn in screen terms.
      const rtl = (globalThis as unknown as Window).getComputedStyle(node).direction === 'rtl';
      const [left, right] = rtl ? [edges.end, edges.start] : [edges.start, edges.end];
      const mask = `linear-gradient(to right, ${left ? 'transparent' : '#000'} 0, #000 ${FADE_SIZE}px, #000 calc(100% - ${FADE_SIZE}px), ${right ? 'transparent' : '#000'} 100%)`;
      node.setAttribute(
        'data-edge-fade',
        [left && 'left', right && 'right'].filter(Boolean).join(' ')
      );
      node.style.setProperty('mask-image', mask);
      node.style.setProperty('-webkit-mask-image', mask);
      // A chip reached with Tab scrolls clear of the fade instead of stopping under it.
      node.style.setProperty('scroll-padding-inline', `${FADE_SIZE}px`);
    }, [edges]);

    return (
      <ScrollView
        ref={composedRef}
        horizontal
        className={className}
        // A ScrollView grows by default; a fading row is as tall as what it holds.
        style={[withoutClassOverrides({ flexGrow: 0 }, className), style]}
        showsHorizontalScrollIndicator={false}
        {...props}
        {...handlers}
      >
        {children}
      </ScrollView>
    );
  }
);

ScrollFade.displayName = 'ScrollFade';

export { ScrollFade };

import React from 'react';
import { I18nManager, ScrollView, View } from 'react-native';
import { edgeFadeMask } from '../../lib/edge-fade-mask';
import { withoutClassOverrides } from '../../lib/class-overrides';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { FADE_SIZE, useFadingEdges } from './edges';
import type { ScrollFadeProps } from './scroll-fade-props';

export type { ScrollFadeProps } from './scroll-fade-props';

type ScrollViewInstance = React.ComponentRef<typeof ScrollView>;

/** The mask's alpha is what shows: opaque in the middle, clear at a fading end. */
const CLEAR = 'rgba(0, 0, 0, 0)';

/**
 * A row that scrolls sideways and fades at an end with more beyond it, so a chip cut by
 * the edge reads as "more this way" rather than as a mistake. The fade goes as the row
 * reaches that end. On iOS and Android it fades through the masked view the app registered
 * with `registerEdgeFadeMask`, and without one it scrolls unfaded. The web always fades.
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
    const { edges, handlers } = useFadingEdges({
      onLayout,
      onContentSizeChange,
      onScroll,
      scrollEventThrottle,
    });
    const MaskView = edgeFadeMask();
    // The mask draws only inside its own box, so with one the box takes the row's place and
    // size: a negative margin on the scroll view would move chips out of it, where they vanish.
    const row = (
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        // A ScrollView grows by default; a fading row is as tall as what it holds.
        {...(MaskView
          ? null
          : { className, style: [withoutClassOverrides({ flexGrow: 0 }, className), style] })}
        {...props}
        {...handlers}
      >
        {children}
      </ScrollView>
    );
    if (!MaskView) return row;

    // Start and end follow the reading direction; the mask is drawn in screen terms.
    const [left, right] = I18nManager.isRTL ? [edges.end, edges.start] : [edges.start, edges.end];
    return (
      <View className={className} style={style}>
        <MaskView
          style={{ flexGrow: 1 }}
          maskElement={
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <View
                style={{
                  width: left ? FADE_SIZE : 0,
                  backgroundImage: `linear-gradient(to right, ${CLEAR}, #000)`,
                }}
              />
              <View style={{ flex: 1, backgroundColor: '#000' }} />
              <View
                style={{
                  width: right ? FADE_SIZE : 0,
                  backgroundImage: `linear-gradient(to left, ${CLEAR}, #000)`,
                }}
              />
            </View>
          }
        >
          {row}
        </MaskView>
      </View>
    );
  }
);

ScrollFade.displayName = 'ScrollFade';

export { ScrollFade };

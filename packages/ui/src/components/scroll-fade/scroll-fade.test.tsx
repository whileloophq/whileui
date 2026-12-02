import React from 'react';
import { I18nManager, StyleSheet, View, type ViewProps } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { registerEdgeFadeMask } from '../../lib/edge-fade-mask';
import { Text } from '../text';
import { fadingEdges } from './edges';
import { ScrollFade } from './scroll-fade';
import type { ScrollFadeProps } from './scroll-fade-props';

describe('fadingEdges', () => {
  it('fades the edges with more to scroll toward them, and none when it all fits', () => {
    expect(fadingEdges({ offset: 0, viewport: 300, content: 900 })).toEqual({
      start: false,
      end: true,
    });
    expect(fadingEdges({ offset: 300, viewport: 300, content: 900 })).toEqual({
      start: true,
      end: true,
    });
    expect(fadingEdges({ offset: 600, viewport: 300, content: 900 })).toEqual({
      start: true,
      end: false,
    });
    expect(fadingEdges({ offset: 0, viewport: 300, content: 280 })).toEqual({
      start: false,
      end: false,
    });
  });

  it('treats a point short of an end as the end, since scrolling rests on fractions', () => {
    expect(fadingEdges({ offset: 0.6, viewport: 300, content: 900 }).start).toBe(false);
    expect(fadingEdges({ offset: 599.5, viewport: 300, content: 900 }).end).toBe(false);
  });

  it('reads a right-to-left offset, which a browser counts below zero, as distance from the start', () => {
    expect(fadingEdges({ offset: -600, viewport: 300, content: 900 })).toEqual({
      start: true,
      end: false,
    });
  });
});

/** Scrolls the row to `offset` after laying out a 300-point viewport over 900 of content. */
async function scrollTo(offset: number) {
  const row = screen.getByTestId('row');
  await fireEvent(row, 'layout', {
    nativeEvent: { layout: { width: 300, height: 40, x: 0, y: 0 } },
  });
  await fireEvent(row, 'contentSizeChange', 900, 40);
  await fireEvent.scroll(row, {
    nativeEvent: {
      contentOffset: { x: offset, y: 0 },
      contentSize: { width: 900, height: 40 },
      layoutMeasurement: { width: 300, height: 40 },
    },
  });
}

function Row(props: Partial<ScrollFadeProps>) {
  return (
    <ScrollFade testID="row" {...props}>
      <Text>Chips</Text>
    </ScrollFade>
  );
}

describe('ScrollFade without a mask', () => {
  it('is the scroll view itself, as tall as its row in a column unless a class says to grow', async () => {
    const grow = () => StyleSheet.flatten(screen.getByTestId('row').props.style).flexGrow;
    const result = await render(<Row />);
    expect(grow()).toBe(0);
    await result.rerender(<Row className="grow" />);
    expect(grow()).toBeUndefined();
  });

  it('draws nothing over the row, since a colour band cannot match every surface', async () => {
    await render(<Row />);
    await scrollTo(300);
    const painted = screen.root!.queryAll((node) => node.props.style?.backgroundImage != null);
    expect(painted).toEqual([]);
  });

  it("keeps the caller's scroll throttle and still hears every scroll", async () => {
    const onScroll = jest.fn();
    await render(<Row scrollEventThrottle={100} onScroll={onScroll} />);
    expect(screen.getByTestId('row').props.scrollEventThrottle).toBe(100);
    await scrollTo(300);
    expect(onScroll).toHaveBeenCalledTimes(1);
  });
});

describe('ScrollFade with a mask', () => {
  let masks: React.ReactElement<{ children: React.ReactElement<ViewProps>[] }>[];
  function Mask({ maskElement, ...props }: ViewProps & { maskElement: (typeof masks)[number] }) {
    masks.push(maskElement);
    return <View testID="mask" {...props} />;
  }
  /** How wide the mask fades the row's left and right, from the latest render. */
  const fadeWidths = () => {
    const [left, , right] = masks[masks.length - 1].props.children;
    return [left, right].map((side) => StyleSheet.flatten(side.props.style)?.width);
  };

  beforeEach(() => {
    masks = [];
    registerEdgeFadeMask(Mask);
  });
  afterEach(() => registerEdgeFadeMask(null));

  it('fades the end with more past it, then both, then the start', async () => {
    await render(<Row />);
    await scrollTo(0);
    expect(fadeWidths()).toEqual([0, 24]);
    await scrollTo(300);
    expect(fadeWidths()).toEqual([24, 24]);
    await scrollTo(600);
    expect(fadeWidths()).toEqual([24, 0]);
  });

  it('fades the left for the end when the app reads right to left', async () => {
    const rtl = jest.replaceProperty(I18nManager, 'isRTL', true);
    try {
      await render(<Row />);
      await scrollTo(0);
      expect(fadeWidths()).toEqual([24, 0]);
    } finally {
      rtl.restore();
    }
  });

  // The mask draws only inside its own box: a negative margin on the scroll view would
  // move chips out of it, where they vanish instead of fading.
  it('places and sizes the masked box with the classes and style, not the scroll view', async () => {
    await render(<Row className="-mx-5 mt-4" style={{ marginTop: 8 }} />);
    const row = screen.getByTestId('row');
    const mask = screen.getByTestId('mask');
    expect(row.parent).toBe(mask);
    expect(mask.parent?.props.className).toBe('-mx-5 mt-4');
    expect(StyleSheet.flatten(mask.parent?.props.style)).toEqual({ marginTop: 8 });
    expect(row.props.className).toBeUndefined();
    expect(StyleSheet.flatten(row.props.style)?.marginTop).toBeUndefined();
  });
});

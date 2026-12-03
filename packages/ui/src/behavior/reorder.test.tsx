import { useLayoutEffect } from 'react';
import { View } from 'react-native';
import { fireEvent, render, screen } from '../test/render';
import { useReorder, useReorderRow, type ReorderList } from './reorder';

// On native a write from the JS thread reaches the UI thread later, so a read on the JS
// thread right after it still sees the old value. Jest's Reanimated writes at once, which
// hid a race the simulator found: every row recorded its height from a stale copy, only the
// last row's survived, and any drag went to the end of the list.
const pending: (() => void)[] = [];
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  const { useState } = jest.requireActual('react');
  function nativeSharedValue<T>(initial: T) {
    let value = initial;
    return {
      get: () => value,
      set: (next: T) => pending.push(() => (value = next)),
      modify: (modifier: (current: T) => T) => pending.push(() => (value = modifier(value))),
    };
  }
  return {
    ...actual,
    useSharedValue: (initial: unknown) => useState(() => nativeSharedValue(initial))[0],
    useAnimatedStyle: (updater: () => object) => updater(),
  };
});

const ITEMS = [
  { id: 'platters', label: 'Platters' },
  { id: 'bowls', label: 'Nesting bowls' },
  { id: 'mugs', label: 'Mugs' },
];

function Row({ list, index }: { list: ReorderList; index: number }) {
  const row = useReorderRow(list, index);
  return <View testID={`row-${index}`} onLayout={row.onLayout} />;
}

function Rows({ onList }: { onList: (list: ReorderList) => void }) {
  const list = useReorder({ label: 'Kiln order', items: ITEMS, onReorder: () => {} });
  useLayoutEffect(() => {
    onList(list);
  });
  return ITEMS.map((item, index) => <Row key={item.id} list={list} index={index} />);
}

describe('useReorderRow', () => {
  it('keeps every row’s height when the rows lay out in the same frame', async () => {
    let list: ReorderList | undefined;
    await render(
      <Rows
        onList={(next) => {
          list = next;
        }}
      />
    );
    // The UI thread applies nothing until every row has laid out, as in one frame.
    for (const [index, height] of [60, 72, 84].entries()) {
      await fireEvent(screen.getByTestId(`row-${index}`), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 320, height } },
      });
    }
    pending.splice(0).forEach((write) => write());
    expect(list!.heights.get()).toEqual([60, 72, 84]);
  });
});

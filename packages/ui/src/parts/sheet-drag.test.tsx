import { useState } from 'react';
import { Text } from 'react-native';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { act, renderHook } from '@testing-library/react-native';
import { render, screen, waitFor } from '../test/render';
import { Sheet, SheetContent, SheetHeader } from '../blocks/layout/sheet';
import { useSheetDrag } from './sheet-drag';

const HEIGHT = 400;

async function setup() {
  const onDismiss = jest.fn();
  const { result } = await renderHook(() => useSheetDrag({ open: true, onDismiss }));
  await act(async () =>
    result.current.onPanelLayout({ nativeEvent: { layout: { height: HEIGHT } } } as never)
  );
  const pan = createGestureController(result.current.pan);
  const list = createGestureController(result.current.scroll.gesture);
  return { drag: result.current, onDismiss, pan, list };
}

/** A drag from the header (or anywhere outside the list) to `distance`, then release. */
async function pull(
  pan: Awaited<ReturnType<typeof setup>>['pan'],
  distance: number,
  release: { velocityY?: number; canceled?: boolean } = {}
) {
  // Async: the close is scheduled back onto the JS thread, which takes a tick.
  await act(async () => {
    pan.begin();
    pan.activate({ translationY: 10 });
    pan.update({ translationY: 10 });
    pan.update({ translationY: 10 + distance });
    if (release.canceled) pan.cancel({ translationY: 10 + distance, velocityY: 0 });
    else pan.end({ translationY: 10 + distance, velocityY: release.velocityY ?? 0 });
  });
}

describe('sheet drag', () => {
  it('closes when released past 30% of the panel', async () => {
    const { onDismiss, pan } = await setup();
    await pull(pan, HEIGHT * 0.4);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('springs back from a short drag', async () => {
    const { drag, onDismiss, pan } = await setup();
    await pull(pan, HEIGHT * 0.1);
    expect(onDismiss).not.toHaveBeenCalled();
    expect(drag.offset.value).toBe(0);
  });

  it('closes on a fast flick from any distance', async () => {
    const { onDismiss, pan } = await setup();
    await pull(pan, 30, { velocityY: 1500 });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('springs back when the system cancels the drag', async () => {
    const { onDismiss, pan } = await setup();
    await pull(pan, HEIGHT * 0.6, { canceled: true });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('follows the finger without jumping by the distance it took to start', async () => {
    const { drag, pan } = await setup();
    await act(async () => {
      pan.begin();
      pan.activate({ translationY: 10 });
      pan.update({ translationY: 10 });
      pan.update({ translationY: 60 });
    });
    expect(drag.offset.value).toBe(50);
  });

  it('lets a list that is scrolled down scroll, and leaves the sheet where it is', async () => {
    const { drag, onDismiss, pan, list } = await setup();
    drag.scroll.y.value = 240;
    await act(async () => list.begin());
    await pull(pan, HEIGHT * 0.6);
    expect(drag.offset.value).toBe(0);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('hands the finger back to the list when pushed above where the pull began', async () => {
    const { drag, onDismiss, pan, list } = await setup();
    await act(async () => {
      list.begin();
      pan.begin();
      pan.activate({ translationY: 10 });
      pan.update({ translationY: 10 });
      pan.update({ translationY: 110 });
    });
    expect(drag.offset.value).toBe(100);
    await act(async () => {
      pan.update({ translationY: -40 });
      pan.end({ translationY: -40, velocityY: -300 });
    });
    expect(drag.offset.value).toBe(0);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('takes a pull at the top of the list for the sheet', async () => {
    const { onDismiss, pan, list } = await setup();
    await act(async () => list.begin());
    await pull(pan, HEIGHT * 0.6);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('Sheet', () => {
  function Demo({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
    const [open, setOpen] = useState(true);
    return (
      <Sheet
        open={open}
        maxHeight="half"
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange(next);
        }}
      >
        <SheetHeader title="Filters" />
        <SheetContent>
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
  }

  it('closes through onOpenChange when dragged down and shows a grabber', async () => {
    const onOpenChange = jest.fn();
    await render(<Demo onOpenChange={onOpenChange} />);
    expect(screen.getByTestId('sheet-grabber', { includeHiddenElements: true })).toBeTruthy();
    const pan = createGestureController('sheet-drag');
    await act(async () => {
      pan.begin();
      pan.activate({ translationY: 10 });
      pan.update({ translationY: 10 });
      pan.update({ translationY: 600 });
      pan.end({ translationY: 600, velocityY: 0 });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    // The exit animation runs out and the sheet leaves the tree.
    await waitFor(() => expect(screen.queryByText('Filters')).toBeNull());
  });
});

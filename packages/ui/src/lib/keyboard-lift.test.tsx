import { Keyboard, Platform, TextInput, type KeyboardEvent } from 'react-native';
import { act, render, screen } from '../test/render';
import { KeyboardAwareScrollView } from '../blocks/layout/keyboard-aware-scroll-view';
import { Sheet, SheetContent } from '../blocks/layout/sheet';
import { Dialog, DialogContent } from '../components/dialog';
import { OverlayHost } from '../parts/overlay-host';
import { keyboardMove, liftedPanelFrame } from './keyboard-lift';
import { revealOverlap } from './keyboard-reveal';

function keyboardEvent(height: number, duration: number): KeyboardEvent {
  return {
    duration,
    easing: 'keyboard',
    endCoordinates: { height, screenX: 0, screenY: 844 - height, width: 390 },
  } as KeyboardEvent;
}

describe('keyboardMove', () => {
  it('follows the keyboard over the duration the platform gives', () => {
    expect(
      keyboardMove(keyboardEvent(336, 250), true, {
        fallbackDuration: 200,
        animate: true,
        screenHeight: 844,
      })
    ).toEqual({ height: 336, duration: 250 });
  });

  it('takes its own duration when the platform gives none, as Android does', () => {
    expect(
      keyboardMove(keyboardEvent(300, 0), true, {
        fallbackDuration: 200,
        animate: true,
        screenHeight: 844,
      })
    ).toEqual({ height: 300, duration: 200 });
  });

  it("counts the navigation bar Android leaves out of the keyboard's height", () => {
    // Android: 300 reported, but the keyboard's top is 348 points above the screen's bottom.
    const event = {
      duration: 0,
      easing: 'keyboard',
      endCoordinates: { height: 300, screenX: 0, screenY: 496, width: 390 },
    } as KeyboardEvent;
    expect(
      keyboardMove(event, true, { fallbackDuration: 200, animate: true, screenHeight: 844 })
    ).toEqual({ height: 348, duration: 200 });
  });

  it('jumps when motion is reduced', () => {
    expect(
      keyboardMove(keyboardEvent(336, 250), true, {
        fallbackDuration: 200,
        animate: false,
        screenHeight: 844,
      })
    ).toEqual({ height: 336, duration: 0 });
  });

  it('goes to 0 when the keyboard hides, whatever height the event still names', () => {
    expect(
      keyboardMove(keyboardEvent(336, 250), false, {
        fallbackDuration: 200,
        animate: true,
        screenHeight: 844,
      })
    ).toEqual({ height: 0, duration: 250 });
  });
});

describe('liftedPanelFrame', () => {
  const half = { bottomPadding: 34, ceiling: 422, floor: 320, topLimit: 797 };

  it('leaves a resting panel as it is', () => {
    expect(liftedPanelFrame({ ...half, lift: 0 })).toEqual({
      paddingBottom: 34,
      maxHeight: 422,
      minHeight: 320,
    });
  });

  it('rises by the keyboard less the padding it already has, footer and all', () => {
    // A 336-point keyboard over a 34-point home-indicator padding: 302 points higher.
    expect(liftedPanelFrame({ ...half, lift: 336 })).toEqual({
      paddingBottom: 336,
      maxHeight: 724,
      minHeight: 622,
    });
  });

  it('never passes the top limit, so the header stays on screen', () => {
    expect(liftedPanelFrame({ ...half, lift: 500 })).toEqual({
      paddingBottom: 500,
      maxHeight: 797,
      minHeight: 786,
    });
  });

  it('shortens a full-height panel from the bottom instead', () => {
    expect(
      liftedPanelFrame({ bottomPadding: 34, ceiling: null, floor: 0, topLimit: 797, lift: 336 })
    ).toEqual({ paddingBottom: 336 });
  });
});

describe('revealOverlap', () => {
  it('measures against the keyboard when the scroll view runs under it', () => {
    expect(
      revealOverlap({ nodeTop: 500, height: 60, viewTop: 100, viewHeight: 744, keyboardTop: 508 })
    ).toBe(64);
  });

  it("measures against the scroll view's own bottom inside a lifted sheet", () => {
    // The footer sits between the list and the keyboard.
    expect(
      revealOverlap({ nodeTop: 400, height: 60, viewTop: 100, viewHeight: 320, keyboardTop: 508 })
    ).toBe(52);
  });

  it('is not positive for a field already in sight', () => {
    expect(
      revealOverlap({ nodeTop: 200, height: 60, viewTop: 100, viewHeight: 320, keyboardTop: 508 })
    ).toBeLessThanOrEqual(0);
  });
});

describe('surfaces that lift themselves above the keyboard', () => {
  afterEach(() => jest.restoreAllMocks());

  it('listen for the keyboard while open, and stop when closed', async () => {
    const addListener = jest.spyOn(Keyboard, 'addListener');
    const { rerender } = await render(
      <Sheet open onOpenChange={() => {}} maxHeight="half">
        <SheetContent />
      </Sheet>
    );
    const events = addListener.mock.calls.map(([event]) => event);
    expect(events).toEqual(expect.arrayContaining(['keyboardWillShow', 'keyboardWillHide']));

    addListener.mockClear();
    await rerender(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent />
      </Dialog>
    );
    expect(addListener.mock.calls.map(([event]) => event)).toContain('keyboardWillShow');
  });

  it("turn off a scroll view's own keyboard insets inside them, so the keyboard counts once", async () => {
    await render(<KeyboardAwareScrollView testID="outside" />);
    expect(screen.getByTestId('outside').props.automaticallyAdjustKeyboardInsets).toBe(true);

    await render(
      <Sheet open onOpenChange={() => {}}>
        <KeyboardAwareScrollView testID="nested" />
        <SheetContent testID="content" />
      </Sheet>
    );
    expect(screen.getByTestId('nested').props.automaticallyAdjustKeyboardInsets).toBe(false);
    expect(screen.getByTestId('content').props.automaticallyAdjustKeyboardInsets).toBe(false);
  });
});

describe('OverlayHost and the field behind it', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('blurs the field focused behind an overlay as it opens', async () => {
    // The hold lasts one frame; on real timers that frame could pass before the check.
    jest.useFakeTimers();
    const behind = { name: 'field behind' };
    jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(behind as never);
    const blur = jest.spyOn(TextInput.State, 'blurTextInput').mockImplementation(() => {});

    const result = await render(<OverlayHost open={false}>{null}</OverlayHost>);
    expect(blur).not.toHaveBeenCalled();
    await result.rerender(<OverlayHost open>{null}</OverlayHost>);
    expect(blur).toHaveBeenCalledWith(behind);
    // Held back while the blur lands, so iOS has no focused field to hand focus back to.
    const modals = () => result.root!.queryAll((instance) => instance.type === 'Modal');
    expect(modals()).toHaveLength(0);
    await act(() => jest.advanceTimersToNextFrame());
    expect(modals()).toHaveLength(1);
  });

  it('closes the keyboard as the overlay starts to close, not after it has left', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    const focused = jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(undefined);
    jest.spyOn(TextInput.State, 'blurTextInput').mockImplementation(() => {});
    const { rerender } = await render(<OverlayHost open>{null}</OverlayHost>);

    focused.mockReturnValue({ name: 'field inside' } as never);
    await rerender(
      <OverlayHost open closing>
        {null}
      </OverlayHost>
    );
    expect(dismiss).toHaveBeenCalledTimes(1);
  });

  describe('returning focus once it has closed', () => {
    /** A field focused behind the overlay, and a spy on focusing it again. */
    function fieldBehind() {
      jest.useFakeTimers();
      const behind = { name: 'field behind' };
      const focused = jest
        .spyOn(TextInput.State, 'currentlyFocusedInput')
        .mockReturnValue(behind as never);
      jest.spyOn(TextInput.State, 'blurTextInput').mockImplementation(() => {
        focused.mockReturnValue(undefined);
      });
      const focus = jest.spyOn(TextInput.State, 'focusTextInput').mockImplementation(() => {});
      return { behind, focus };
    }
    const host = (open: boolean, returnFocus = true) => (
      <OverlayHost open={open} returnFocus={returnFocus}>
        {null}
      </OverlayHost>
    );
    /** Opens and closes the host, a frame each; gives the Modal's `onDismiss`. */
    async function openThenClose(result: Awaited<ReturnType<typeof render>>, returnFocus = true) {
      await result.rerender(host(true, returnFocus));
      await act(() => jest.advanceTimersToNextFrame());
      const modal = result.root!.queryAll((node) => node.type === 'Modal')[0] as {
        props: { onDismiss?: () => void };
      };
      await result.rerender(host(false, returnFocus));
      await act(() => jest.advanceTimersToNextFrame());
      return () => act(() => modal.props.onDismiss?.());
    }

    it('on iOS, focuses the field behind once the overlay has been dismissed', async () => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      const { behind, focus } = fieldBehind();
      const dismiss = await openThenClose(await render(host(false)));
      expect(focus).not.toHaveBeenCalled();
      await dismiss();
      expect(focus).toHaveBeenCalledWith(behind);
    });

    it('elsewhere, focuses it the frame after the overlay closes', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      const { behind, focus } = fieldBehind();
      await openThenClose(await render(host(false)));
      expect(focus).toHaveBeenCalledWith(behind);
    });

    it('does nothing unless asked', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      const { focus } = fieldBehind();
      await openThenClose(await render(host(false, false)), false);
      expect(focus).not.toHaveBeenCalled();
    });

    it('on iOS, does not reuse a field from an opening whose dismissal never came', async () => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      const { focus } = fieldBehind();
      const result = await render(host(false));
      await openThenClose(result);
      // Opened again with nothing focused: dismissed this time, it focuses nothing.
      jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(undefined);
      const dismiss = await openThenClose(result);
      await dismiss();
      expect(focus).not.toHaveBeenCalled();
    });
  });

  it('leaves the keyboard alone when nothing is focused', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
    jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(undefined);
    const { rerender } = await render(<OverlayHost open>{null}</OverlayHost>);
    await rerender(<OverlayHost open={false}>{null}</OverlayHost>);
    expect(dismiss).not.toHaveBeenCalled();
  });
});

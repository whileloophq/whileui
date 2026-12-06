import { createRef } from 'react';
import {
  AccessibilityInfo,
  Dimensions,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewInstance,
} from 'react-native';
import { act, fireEvent, render, screen, TEST_METRICS } from '../../test/render';
import { Text } from '../text';
import { Button, ButtonText } from '../button';
import { BottomNav } from '../../blocks/navigation/bottom-nav';
import { DockedInput } from '../../blocks/layout/docked-input';
import { Chat } from '../../blocks/chat/chat';
import { holdToasts } from '../../lib/toast-hold';
import { registerAgentControl } from '../../core/agent-registry';
import { runAgent } from '../../test/agent';
import { Toast, ToastContainer, ToastProvider, useToast, type ToastData } from './toast';

/** A button that raises `data`, and the container, inside a provider. */
function Raise({ data, label = 'Raise' }: { data: Omit<ToastData, 'id'>; label?: string }) {
  const { toast } = useToast();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => toast(data)} />
  );
}

/** The toast's own view, which carries its role: it is not an element, so no role query. */
function regionOf(text: string) {
  let node = screen.getByText(text).parent;
  while (node && node.props.role === undefined) node = node.parent;
  return node;
}

/**
 * The stack's own view around a toast, which hears focus land anywhere inside it. In a
 * browser focus bubbles up to it; Jest delivers an event to one handler, so it goes here.
 */
function stackItemOf(text: string) {
  let node = screen.getByText(text).parent;
  while (node && node.props.importantForAccessibility === undefined) node = node.parent;
  return node!;
}

/** Every View shares Jest's native-method mocks; this reaches the shared `measureInWindow`. */
async function measureInWindowMock() {
  const probe = createRef<ViewInstance>();
  await render(<View ref={probe} />);
  return jest.mocked(probe.current!.measureInWindow);
}

const WINDOW = Dimensions.get('window');

function ToastHarness() {
  const { toast } = useToast();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="First toast"
        onPress={() => toast({ title: 'First', duration: 4000 })}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Second toast"
        onPress={() => toast({ title: 'Second', duration: 4000 })}
      />
      <ToastContainer />
    </>
  );
}

describe('ToastProvider', () => {
  afterEach(() => jest.useRealTimers());

  it('does not restart an existing toast timer when another toast appears', async () => {
    jest.useFakeTimers();
    await render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>
    );

    await fireEvent.press(screen.getByRole('button', { name: 'First toast' }));
    await act(() => jest.advanceTimersByTime(2000));
    await fireEvent.press(screen.getByRole('button', { name: 'Second toast' }));
    await act(() => jest.advanceTimersByTime(2001));

    expect(screen.queryByText('First')).toBeNull();
    expect(screen.getByText('Second')).toBeOnTheScreen();
  });

  it('announces a toast without moving focus and offers a Dismiss action', async () => {
    function Notify() {
      const { toast } = useToast();
      return (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notify"
            onPress={() => toast({ title: 'Saved', description: 'All changes stored.' })}
          />
          <ToastContainer />
        </>
      );
    }
    await render(
      <ToastProvider>
        <Notify />
      </ToastProvider>
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Notify' }));

    // The toast stays a non-accessible container so its buttons remain reachable on
    // iOS, which rules out a role query; read the region's props from its text instead.
    expect(regionOf('All changes stored.')?.props).toMatchObject({
      role: 'status',
      'aria-live': 'polite',
    });

    // A phone swipes a passing notice away; a screen reader uses its Dismiss action. iOS
    // offers custom actions only on an accessibility element, so the words are one, and
    // they carry the action. Whether VoiceOver offers it shows only on a device.
    let words = screen.getByText('All changes stored.').parent;
    while (words && !words.props.accessibilityActions) words = words.parent;
    expect(words?.props.accessible).toBe(true);
    expect(words?.props.accessibilityActions).toEqual([{ name: 'dismiss', label: 'Dismiss' }]);
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
    await fireEvent(words!, 'accessibilityAction', { nativeEvent: { actionName: 'dismiss' } });
    expect(screen.queryByText('All changes stored.')).toBeNull();
  });

  it('keeps a close button on a notice that stays until dismissed', async () => {
    await render(
      <ToastProvider>
        <Toast toast={{ id: 'kept', title: 'Offline', duration: 0 }} onDismiss={() => {}} />
      </ToastProvider>
    );
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeOnTheScreen();
  });

  it('announces a toast on iOS, which has no live regions', async () => {
    const original = Platform.OS;
    Platform.OS = 'ios';
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    try {
      function Notify() {
        const { toast } = useToast();
        return (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notify"
              onPress={() => toast({ title: 'Saved', description: 'All changes stored.' })}
            />
            <ToastContainer />
          </>
        );
      }
      await render(
        <ToastProvider>
          <Notify />
        </ToastProvider>
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Notify' }));

      expect(announce).toHaveBeenCalledTimes(1);
      expect(announce).toHaveBeenCalledWith('Saved. All changes stored.');
    } finally {
      Platform.OS = original;
      announce.mockRestore();
    }
  });
});

describe("a toast's announcement", () => {
  // An alert interrupts the screen reader, which a routine "Link copied" must not do.
  it('is a polite status for default and success, and an alert only when destructive', async () => {
    await render(
      <ToastProvider>
        <Raise label="Copy" data={{ title: 'Link copied' }} />
        <Raise label="Publish" data={{ title: 'Published', variant: 'success' }} />
        <Raise label="Upload" data={{ title: 'Upload failed', variant: 'destructive' }} />
        <ToastContainer />
      </ToastProvider>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Copy' }));
    expect(regionOf('Link copied')?.props).toMatchObject({ role: 'status', 'aria-live': 'polite' });
    await fireEvent.press(screen.getByRole('button', { name: 'Publish' }));
    expect(regionOf('Published')?.props).toMatchObject({ role: 'status', 'aria-live': 'polite' });
    await fireEvent.press(screen.getByRole('button', { name: 'Upload' }));
    expect(regionOf('Upload failed')?.props).toMatchObject({
      role: 'alert',
      'aria-live': 'assertive',
    });
  });
});

describe('how long a toast stays', () => {
  afterEach(() => jest.useRealTimers());

  /** Whether the toast is still there a moment before `ms`, and whether it is at `ms`. */
  async function shownAround(data: Omit<ToastData, 'id'>, ms: number) {
    jest.useFakeTimers();
    const view = await render(
      <ToastProvider>
        <Raise data={data} />
        <ToastContainer />
      </ToastProvider>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Raise' }));
    await act(() => jest.advanceTimersByTime(ms - 1));
    const before = screen.queryByText(data.title!) !== null;
    await act(() => jest.advanceTimersByTime(1));
    const after = screen.queryByText(data.title!) !== null;
    await view.unmount();
    return [before, after];
  }

  it('is four seconds by default', async () => {
    expect(await shownAround({ title: 'Link copied' }, 4000)).toEqual([true, false]);
  });

  it('is six seconds with an action, long enough to reach it', async () => {
    const data = { title: 'Thread archived', action: { label: 'Undo', onPress: jest.fn() } };
    expect(await shownAround(data, 6000)).toEqual([true, false]);
  });

  it('is the duration given, action or not', async () => {
    const data = { title: 'Moved', duration: 2500, action: { label: 'View', onPress: jest.fn() } };
    expect(await shownAround(data, 2500)).toEqual([true, false]);
  });
});

describe('a hold', () => {
  afterEach(() => jest.useRealTimers());

  it('queues new toasts until the last hold is released, then shows them for their full time', async () => {
    jest.useFakeTimers();
    await render(
      <ToastProvider>
        <Raise data={{ title: 'Group created' }} />
        <ToastContainer />
      </ToastProvider>
    );
    const first = holdToasts();
    const second = holdToasts();
    await fireEvent.press(screen.getByRole('button', { name: 'Raise' }));
    await act(() => jest.advanceTimersByTime(5000));
    expect(screen.queryByText('Group created')).toBeNull();

    await act(() => first());
    expect(screen.queryByText('Group created')).toBeNull();
    // Released twice, it counts once: the other hold still holds.
    await act(() => first());
    expect(screen.queryByText('Group created')).toBeNull();

    await act(() => second());
    expect(screen.getByText('Group created')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(3999));
    expect(screen.getByText('Group created')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(1));
    expect(screen.queryByText('Group created')).toBeNull();
  });

  it('works with no ToastProvider at all', () => {
    expect(() => holdToasts()()).not.toThrow();
  });
});

describe('while an agent acts', () => {
  // The agent reads the toast after its call answers, so a timeout must not remove it first.
  it('holds every timer until the act call answers, then restarts it in full', async () => {
    let uploaded = false;
    const unregister = registerAgentControl({
      kind: 'status',
      label: 'Upload',
      read: () => ({ done: uploaded }),
      actions: {},
    });
    try {
      await render(
        <ToastProvider>
          <Raise data={{ title: 'Uploading', duration: 150 }} />
          <ToastContainer />
        </ToastProvider>
      );
      await fireEvent.press(screen.getByRole('button', { name: 'Raise' }));
      setTimeout(() => (uploaded = true), 400);
      const result = await runAgent([
        { label: 'Upload', action: 'expect', args: [{ done: true }] },
      ]);
      expect(result.ok).toBe(true);
      // 400 ms in, past its 150: held while the agent was acting.
      expect(screen.getByText('Uploading')).toBeOnTheScreen();
      await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
      expect(screen.queryByText('Uploading')).toBeNull();
    } finally {
      unregister();
    }
  });

  it("lists the toasts a step raised in that step's result", async () => {
    function Save() {
      const { toast } = useToast();
      return (
        <Button
          onPress={() => toast({ title: 'Saved', action: { label: 'Undo', onPress: jest.fn() } })}
        >
          <ButtonText>Save</ButtonText>
        </Button>
      );
    }
    await render(
      <ToastProvider>
        <Save />
        <ToastContainer />
      </ToastProvider>
    );
    const result = await runAgent([{ label: 'Save', action: 'press' }]);
    expect(result.results[0]).toMatchObject({
      ok: true,
      statuses: [{ kind: 'status', label: 'Saved', state: { action: 'Undo' } }],
    });
  });
});

describe('ToastContainer', () => {
  const bottomPadding = () =>
    StyleSheet.flatten(screen.getByTestId('toasts').props.style).paddingBottom;

  it('comes from the bottom by default', async () => {
    await render(
      <ToastProvider>
        <ToastContainer testID="toasts" />
      </ToastProvider>
    );
    expect(bottomPadding()).toBe(TEST_METRICS.insets.bottom + 8);
  });

  it('sits above a WhileUI bar along the bottom edge, and drops back when it goes', async () => {
    const measure = await measureInWindowMock();
    const items = [{ key: 'home', label: 'Home', icon: <Text>H</Text> }];
    const screenWith = (nav: boolean) => (
      <ToastProvider>
        {nav ? (
          <BottomNav testID="nav" safeArea items={items} value="home" onValueChange={jest.fn()} />
        ) : null}
        <ToastContainer testID="toasts" />
      </ToastProvider>
    );
    try {
      const { rerender } = await render(screenWith(true));
      // The bar's bottom on the window's bottom edge: 82 points of chrome.
      measure.mockImplementation((callback) => callback(0, WINDOW.height - 82, WINDOW.width, 82));
      await fireEvent(screen.getByTestId('nav'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: WINDOW.width, height: 82 } },
      });
      expect(bottomPadding()).toBe(82 + 8);

      await rerender(screenWith(false));
      expect(bottomPadding()).toBe(TEST_METRICS.insets.bottom + 8);
    } finally {
      measure.mockReset();
    }
  });

  it('clears a Chat composer directly above a bottom navigation bar', async () => {
    const measure = await measureInWindowMock();
    const items = [{ key: 'home', label: 'Home', icon: <Text>H</Text> }];
    try {
      await render(
        <ToastProvider>
          <Chat messages={[]} value="" onChangeText={jest.fn()} onSend={jest.fn()} />
          <BottomNav testID="nav" items={items} value="home" onValueChange={jest.fn()} />
          <ToastContainer testID="toasts" />
        </ToastProvider>
      );
      const layout = (height: number) => ({
        nativeEvent: { layout: { x: 0, y: 0, width: WINDOW.width, height } },
      });
      measure.mockImplementation((callback) => callback(0, WINDOW.height - 134, WINDOW.width, 52));
      const composer = screen.getByPlaceholderText('Message...').parent?.parent;
      await fireEvent(composer!, 'layout', layout(52));
      expect(bottomPadding()).toBe(TEST_METRICS.insets.bottom + 8);
      measure.mockImplementation((callback) => callback(0, WINDOW.height - 82, WINDOW.width, 82));
      await fireEvent(screen.getByTestId('nav'), 'layout', layout(82));
      expect(bottomPadding()).toBe(134 + 8);
    } finally {
      measure.mockReset();
    }
  });

  // A nav drawn in a card, as a catalog shows one, is not the app's chrome.
  it('ignores a bar that is not at the bottom edge', async () => {
    const measure = await measureInWindowMock();
    try {
      await render(
        <ToastProvider>
          <DockedInput testID="dock" safeArea={false} />
          <ToastContainer testID="toasts" />
        </ToastProvider>
      );
      measure.mockImplementation((callback) => callback(0, 300, WINDOW.width, 60));
      await fireEvent(screen.getByTestId('dock'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 300, width: WINDOW.width, height: 60 } },
      });
      expect(bottomPadding()).toBe(TEST_METRICS.insets.bottom + 8);
    } finally {
      measure.mockReset();
    }
  });

  it("takes an offset for a bar of the app's own", async () => {
    await render(
      <ToastProvider>
        <ToastContainer testID="toasts" offset={70} />
      </ToastProvider>
    );
    expect(bottomPadding()).toBe(70 + 8);
  });

  it('rises above the software keyboard while it is open', async () => {
    type Listener = Parameters<typeof Keyboard.addListener>[1];
    const listeners: Record<string, Listener> = {};
    const addListener = jest
      .spyOn(Keyboard, 'addListener')
      .mockImplementation((event, listener) => {
        listeners[event] = listener;
        return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
      });
    try {
      await render(
        <ToastProvider>
          <ToastContainer testID="toasts" />
        </ToastProvider>
      );
      const keyboard = { endCoordinates: { height: 336, screenY: 508, screenX: 0, width: 390 } };
      await act(() => listeners.keyboardWillShow!(keyboard as Parameters<Listener>[0]));
      expect(bottomPadding()).toBe(336 + 8);
      await act(() => listeners.keyboardWillHide!(keyboard as Parameters<Listener>[0]));
      expect(bottomPadding()).toBe(TEST_METRICS.insets.bottom + 8);
    } finally {
      addListener.mockRestore();
    }
  });

  it('clears the safe area at the edge it sits on', async () => {
    const { rerender } = await render(
      <ToastProvider>
        <ToastContainer testID="toasts" position="top" />
      </ToastProvider>
    );
    const style = () => StyleSheet.flatten(screen.getByTestId('toasts').props.style);
    expect(style().paddingTop).toBe(TEST_METRICS.insets.top + 8);

    await rerender(
      <ToastProvider>
        <ToastContainer testID="toasts" position="bottom" />
      </ToastProvider>
    );
    expect(style().paddingBottom).toBe(TEST_METRICS.insets.bottom + 8);
  });
});

describe('a class on Toast and ToastContainer', () => {
  it("beats the theme's padding and leaves the radius", async () => {
    await render(
      <ToastProvider>
        <ToastContainer testID="container" position="top" className="px-[13px]" />
        <Toast
          testID="toast"
          className="p-[13px]"
          toast={{ id: 'saved', title: 'Saved', duration: 0 }}
          onDismiss={() => {}}
        />
      </ToastProvider>
    );
    const toast = StyleSheet.flatten(screen.getByTestId('toast').props.style);
    expect(toast.padding).toBeUndefined();
    expect(toast.borderRadius).toBeGreaterThan(0);
    const container = StyleSheet.flatten(screen.getByTestId('container').props.style);
    expect(container.paddingHorizontal).toBeUndefined();
    expect(container.paddingTop).toBe(TEST_METRICS.insets.top + 8);
  });
});

describe('on the web', () => {
  const original = Platform.OS;
  beforeEach(() => {
    Platform.OS = 'web';
  });
  afterEach(async () => {
    Platform.OS = original;
    jest.useRealTimers();
    await act(() => Dimensions.set({ window: WINDOW, screen: WINDOW }));
  });

  async function twoToasts() {
    await render(
      <ToastProvider>
        <Raise label="First" data={{ title: 'Invoice sent' }} />
        <Raise label="Second" data={{ title: 'Reminder scheduled' }} />
        <ToastContainer testID="toasts" />
      </ToastProvider>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'First' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Second' }));
  }

  it('holds every timer while the pointer is over the stack', async () => {
    jest.useFakeTimers();
    await twoToasts();
    await fireEvent(screen.getByTestId('toasts'), 'pointerEnter');
    await act(() => jest.advanceTimersByTime(10000));
    expect(screen.getByText('Reminder scheduled')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('toasts'), 'pointerLeave');
    await act(() => jest.advanceTimersByTime(3999));
    expect(screen.getByText('Reminder scheduled')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(1));
    expect(screen.queryByText('Reminder scheduled')).toBeNull();
  });

  it('holds every timer while a toast has keyboard focus', async () => {
    jest.useFakeTimers();
    await twoToasts();
    await fireEvent(stackItemOf('Reminder scheduled'), 'focus');
    await act(() => jest.advanceTimersByTime(10000));
    expect(screen.getByText('Reminder scheduled')).toBeOnTheScreen();
    await fireEvent(screen.getByTestId('toasts'), 'blur');
    await act(() => jest.advanceTimersByTime(4000));
    expect(screen.queryByText('Reminder scheduled')).toBeNull();
  });

  it('dismisses the front toast on Escape', async () => {
    await twoToasts();
    await fireEvent(screen.getByTestId('toasts'), 'keyDown', { nativeEvent: { key: 'Escape' } });
    expect(screen.queryByText('Reminder scheduled')).toBeNull();
    // The one behind comes to the front.
    expect(screen.getByText('Invoice sent')).toBeOnTheScreen();
  });

  it('stacks in the corner of a wide window, and opens into a list while hovered', async () => {
    const wide = { ...WINDOW, width: 1280, height: 800 };
    Dimensions.set({ window: wide, screen: wide });
    await twoToasts();
    const container = screen.getByTestId('toasts');
    expect(container.props.className).toContain('right-0');
    expect(container.props.className).not.toContain('left-0');
    expect(StyleSheet.flatten(container.props.style).width).toBeGreaterThanOrEqual(360);
    // Collapsed, the one behind is a surface without its words.
    expect(screen.queryByText('Invoice sent')).toBeNull();
    await fireEvent(container, 'pointerEnter');
    expect(screen.getByText('Invoice sent')).toBeOnTheScreen();
    expect(screen.getByText('Reminder scheduled')).toBeOnTheScreen();
  });

  it('keeps toasts past the visible few out of reach when the list opens', async () => {
    const wide = { ...WINDOW, width: 1280, height: 800 };
    Dimensions.set({ window: wide, screen: wide });
    const titles = ['Draft saved', 'Invoice sent', 'Reminder scheduled', 'Payment received'];
    await render(
      <ToastProvider>
        {titles.map((title) => (
          <Raise key={title} label={title} data={{ title }} />
        ))}
        <ToastContainer testID="toasts" />
      </ToastProvider>
    );
    for (const title of titles) await fireEvent.press(screen.getByRole('button', { name: title }));
    await fireEvent(screen.getByTestId('toasts'), 'pointerEnter');

    // Three show; the oldest has faded out, so it is neither drawn nor reachable.
    expect(screen.getByText('Payment received')).toBeOnTheScreen();
    expect(screen.getByText('Invoice sent')).toBeOnTheScreen();
    expect(screen.queryByText('Draft saved')).toBeNull();
  });

  it('lets the timers run again when the focused toast is dismissed without a blur', async () => {
    jest.useFakeTimers();
    await twoToasts();
    // Focus lands in the front toast. A browser fires no blur when a focused element is
    // removed, so none is sent here either.
    await fireEvent(stackItemOf('Reminder scheduled'), 'focus');
    await act(() => jest.advanceTimersByTime(10000));
    expect(screen.getByText('Reminder scheduled')).toBeOnTheScreen();

    await fireEvent(screen.getByTestId('toasts'), 'keyDown', { nativeEvent: { key: 'Escape' } });
    expect(screen.getByText('Invoice sent')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(4000));
    expect(screen.queryByText('Invoice sent')).toBeNull();
  });
});

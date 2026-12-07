import type { BottomTabBarProps } from 'expo-router/tabs';
import { act, fireEvent, render, screen } from './test/render';
import { agentSnapshot } from './core/agent-registry';
import { Button, ButtonText } from './components/button';
import { BottomNav } from './blocks/navigation/bottom-nav';
import { RadioGroup, RadioGroupItem } from './components/radio-group';
import { runAgent } from './test/agent';
import {
  focusedScreenLayout,
  FormModalRoute,
  tabsFromRouter,
  useTabBarPosition,
} from './expo-router';
import { Dimensions } from 'react-native';
import { Text } from './components/text';
import { ToastContainer, ToastProvider, useToast } from './components/toast';

let mockFocused = true;
let mockPreventRemove: { enabled: boolean; ask: (event: { data: { action: object } }) => void };
// A real navigator runs the guard again on the dispatched leave: record whether it was on.
const mockDispatch = jest.fn(() => mockPreventRemove.enabled);
jest.mock('expo-router', () => ({
  useIsFocused: () => mockFocused,
  useNavigation: () => ({ dispatch: mockDispatch }),
  usePreventRemove: (enabled: boolean, ask: typeof mockPreventRemove.ask) => {
    mockPreventRemove = { enabled, ask };
  },
}));

function tabBar(index: number, prevented = false) {
  const emit = jest.fn(() => ({ defaultPrevented: prevented }));
  const navigateToTab = jest.fn();
  const props = {
    state: {
      index,
      routes: [
        { key: 'index-a1', name: 'index' },
        { key: 'friends-b2', name: 'friends' },
      ],
    },
    descriptors: {
      'index-a1': { options: { title: 'Home' } },
      'friends-b2': { options: {} },
    },
    emitter: { emit },
    navigateToTab,
  } as unknown as BottomTabBarProps;
  return { props, emit, navigateToTab };
}

describe('tabsFromRouter', () => {
  it('names each tab by its route, titled by its screen', () => {
    const { props } = tabBar(1);
    expect(tabsFromRouter(props)).toMatchObject({
      tabs: [
        { name: 'index', title: 'Home' },
        { name: 'friends', title: 'friends' },
      ],
      value: 'friends',
    });
  });

  it('emits tabPress, then switches unless a screen stopped it', () => {
    const open = tabBar(1);
    tabsFromRouter(open.props).onValueChange('index');
    expect(open.emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'index-a1',
      canPreventDefault: true,
    });
    expect(open.navigateToTab).toHaveBeenCalledWith('index-a1');

    // The tab showing still emits, so its stack can pop to the top, but does not switch.
    const same = tabBar(1);
    tabsFromRouter(same.props).onValueChange('friends');
    expect(same.emit).toHaveBeenCalled();
    expect(same.navigateToTab).not.toHaveBeenCalled();

    const stopped = tabBar(1, true);
    tabsFromRouter(stopped.props).onValueChange('index');
    expect(stopped.navigateToTab).not.toHaveBeenCalled();
  });

  it('omits hidden routes (href: null) and prefers string tabBarLabel over title', () => {
    const props = {
      state: {
        index: 0,
        routes: [
          { key: 'index-a1', name: 'index' },
          { key: 'hidden-b2', name: 'modal' },
          { key: 'profile-c3', name: 'profile' },
        ],
      },
      descriptors: {
        'index-a1': { options: { title: 'Home', tabBarLabel: 'Start' } },
        'hidden-b2': { options: { title: 'Modal', href: null } },
        'profile-c3': { options: { title: 'Account' } },
      },
      emitter: { emit: jest.fn(() => ({ defaultPrevented: false })) },
      navigateToTab: jest.fn(),
    } as unknown as BottomTabBarProps;
    expect(tabsFromRouter(props).tabs).toEqual([
      { name: 'index', title: 'Start' },
      { name: 'profile', title: 'Account' },
    ]);
  });
});

describe('focusedScreenLayout', () => {
  const screen = (
    <Button onPress={() => {}}>
      <ButtonText>Settle up</ButtonText>
    </Button>
  );

  it('shows a focused screen to agents, and hides one out of view', async () => {
    mockFocused = true;
    const { rerender } = await render(focusedScreenLayout({ children: screen }));
    expect(agentSnapshot().map(({ label }) => label)).toEqual(['Settle up']);
    mockFocused = false;
    await rerender(focusedScreenLayout({ children: screen }));
    expect(agentSnapshot()).toEqual([]);
  });
});

// Pressing the tab showing returns its stack to the top, so an agent's `select` of it acts
// too, though the bar still shows the same tab.
describe('the tab showing, chosen again', () => {
  it('reaches the navigator for an agent, as a press does', async () => {
    const bar = tabBar(1);
    const { tabs, value, onValueChange } = tabsFromRouter(bar.props);
    await render(
      <BottomNav
        aria-label="Sections"
        items={tabs.map((tab) => ({ key: tab.name, label: tab.title, icon: null }))}
        value={value}
        onValueChange={onValueChange}
      />
    );
    const outcome = await runAgent([{ label: 'Sections', action: 'select', args: ['friends'] }]);
    expect(outcome.ok).toBe(true);
    expect(bar.emit).toHaveBeenCalledWith(expect.objectContaining({ type: 'tabPress' }));
    expect(bar.navigateToTab).not.toHaveBeenCalled();
  });

  it('is a no-op in a choice that is not navigation, which runs nothing', async () => {
    const onValueChange = jest.fn();
    await render(
      <RadioGroup value="free" onValueChange={onValueChange} accessibilityLabel="Plan">
        <RadioGroupItem value="free" label="Free" />
        <RadioGroupItem value="pro" label="Pro" />
      </RadioGroup>
    );
    const outcome = await runAgent([{ label: 'Plan', action: 'select', args: ['free'] }]);
    expect(outcome.results[0]).toMatchObject({ ok: true, unchanged: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('useTabBarPosition', () => {
  const phone = Dimensions.get('window');
  // Inside `act`: the window change re-renders whatever the test left mounted.
  afterEach(async () => {
    await act(() => Dimensions.set({ window: phone, screen: phone }));
  });

  function Probe() {
    return <Text>{useTabBarPosition()}</Text>;
  }

  it('puts the bar at the bottom on a phone and on the left beside a rail', async () => {
    await render(<Probe />);
    expect(screen.getByText('bottom')).toBeOnTheScreen();
    const wide = { ...phone, width: 1280, height: 860 };
    await act(() => Dimensions.set({ window: wide, screen: wide }));
    await render(<Probe />);
    expect(screen.getByText('left')).toBeOnTheScreen();
  });
});

describe('FormModalRoute', () => {
  beforeEach(() => mockDispatch.mockClear());

  // Every way out asks: a swipe down, Android back and the browser's back too.
  it('asks before leaving with unsaved input, and leaves on "Discard"', async () => {
    await render(
      <FormModalRoute title="New group" onClose={jest.fn()} onSave={jest.fn()} dirty>
        <Text>Name</Text>
      </FormModalRoute>
    );
    expect(mockPreventRemove.enabled).toBe(true);
    const leave = { type: 'GO_BACK' };
    await act(async () => mockPreventRemove.ask({ data: { action: leave } }));
    await fireEvent.press(screen.getByRole('button', { name: 'Keep editing' }));
    expect(mockDispatch).not.toHaveBeenCalled();

    await act(async () => mockPreventRemove.ask({ data: { action: leave } }));
    await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));
    expect(mockDispatch).toHaveBeenCalledWith(leave);
    // Leaves with the guard off, so the guard does not catch its own leave and ask again.
    expect(mockDispatch).toHaveLastReturnedWith(false);
  });

  // Saving leaves the route with the form still dirty, and the router carries that leave
  // out only after the save has resolved: the guard must not come back for it.
  it('lets a save leave without asking, even once the save has resolved', async () => {
    let finish!: () => void;
    const onSave = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    await render(
      <FormModalRoute title="New group" onClose={jest.fn()} onSave={onSave} dirty>
        <Text>Name</Text>
      </FormModalRoute>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(mockPreventRemove.enabled).toBe(false);
    await act(async () => finish());
    expect(mockPreventRemove.enabled).toBe(false);
  });

  // A save that failed leaves the input unsaved: the guard is back.
  it('asks again after a save that did not go through', async () => {
    await render(
      <FormModalRoute
        title="New group"
        onClose={jest.fn()}
        onSave={() => Promise.reject(new Error('Offline'))}
        dirty
      >
        <Text>Name</Text>
      </FormModalRoute>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(mockPreventRemove.enabled).toBe(true);
  });

  it('saves once when Save is tapped twice while the first save runs', async () => {
    let finish!: () => void;
    const onSave = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    await render(
      <FormModalRoute title="New group" onClose={jest.fn()} onSave={onSave} dirty>
        <Text>Name</Text>
      </FormModalRoute>
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('button', { name: 'Save' })).toBeBusy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    await act(async () => finish());
  });

  // Save and continue: the route stays, its baseline resets, and new edits are unsaved.
  it('asks again for edits made after a save the route stayed open for', async () => {
    const onSave = jest.fn(async () => undefined);
    const route = (dirty: boolean) => (
      <FormModalRoute title="New group" onClose={jest.fn()} onSave={onSave} dirty={dirty}>
        <Text>Name</Text>
      </FormModalRoute>
    );
    const { rerender } = await render(route(true));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(mockPreventRemove.enabled).toBe(false);
    await rerender(route(false));
    await rerender(route(true));
    expect(mockPreventRemove.enabled).toBe(true);
  });

  it('does not ask when nothing would be lost', async () => {
    await render(
      <FormModalRoute title="New group" onClose={jest.fn()} dirty={false}>
        <Text>Name</Text>
      </FormModalRoute>
    );
    expect(mockPreventRemove.enabled).toBe(false);
  });

  // The toast waits for the route to go, so it does not arrive while the modal slides away.
  describe('a toast its save raises', () => {
    afterEach(() => jest.useRealTimers());

    /** A form route whose save leaves, as `router.back()` does, then raises a toast. */
    function Screen({
      open,
      fail = false,
      hold,
    }: {
      open: boolean;
      fail?: boolean;
      hold?: boolean;
    }) {
      const { toast } = useToast();
      const close = jest.fn();
      return (
        <>
          {open ? (
            <FormModalRoute
              title="New group"
              onClose={close}
              dirty
              holdToasts={hold}
              onSave={async () => {
                if (fail) {
                  toast({ title: 'Could not save', variant: 'destructive' });
                  throw new Error('Offline');
                }
                close();
                toast({ title: 'Group created' });
              }}
            >
              <Text>Name</Text>
            </FormModalRoute>
          ) : null}
          <ToastContainer />
        </>
      );
    }
    const app = (open: boolean, fail?: boolean, hold?: boolean) => (
      <ToastProvider>
        <Screen open={open} fail={fail} hold={hold} />
      </ToastProvider>
    );

    it('waits until the route has unmounted', async () => {
      jest.useFakeTimers();
      const { rerender } = await render(app(true));
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      await act(() => jest.advanceTimersByTime(500));
      expect(screen.queryByText('Group created')).toBeNull();
      await rerender(app(false));
      expect(screen.getByText('Group created')).toBeOnTheScreen();
    });

    it('shows after a second when the route stays open', async () => {
      jest.useFakeTimers();
      await render(app(true));
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      await act(() => jest.advanceTimersByTime(999));
      expect(screen.queryByText('Group created')).toBeNull();
      await act(() => jest.advanceTimersByTime(1));
      expect(screen.getByText('Group created')).toBeOnTheScreen();
    });

    it('shows at once when the app turns the hold off', async () => {
      jest.useFakeTimers();
      await render(app(true, false, false));
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      await act(async () => undefined);
      expect(screen.getByText('Group created')).toBeOnTheScreen();
    });

    it('shows at once when the save failed, since the form stays', async () => {
      jest.useFakeTimers();
      await render(app(true, true));
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
      await act(async () => undefined);
      expect(screen.getByText('Could not save')).toBeOnTheScreen();
    });
  });
});

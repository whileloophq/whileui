import * as ReactNative from 'react-native';
import { Pressable } from 'react-native';
import { Uniwind } from 'uniwind';
import { act, fireEvent, render, screen, waitFor } from '../test/render';
import { nextTask } from '../test/async';
import {
  ThemeBridge,
  useThemeBridge,
  type ThemeBridgeAdapter,
  type ThemeMode,
} from './theme-bridge';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((next) => {
    resolve = next;
  });
  return { promise, resolve };
}

function ThemeHarness({ adapter }: { adapter: ThemeBridgeAdapter }) {
  const { setMode } = useThemeBridge({ adapter, initialMode: 'system' });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Use dark"
      onPress={() => setMode('dark')}
    />
  );
}

function ToggleHarness({ adapter }: { adapter: ThemeBridgeAdapter }) {
  const { resolvedTheme, toggleTheme } = useThemeBridge({ adapter, initialMode: 'system' });
  const next = resolvedTheme === 'dark' ? 'light' : 'dark';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${next} theme`}
      onPress={toggleTheme}
    />
  );
}

describe('useThemeBridge', () => {
  it('loads a replacement adapter before saving anything into it', async () => {
    const first: ThemeBridgeAdapter = {
      loadThemeMode: jest.fn(async (): Promise<ThemeMode> => 'light'),
      saveThemeMode: jest.fn(async () => undefined),
    };
    const nextMode = deferred<ThemeMode>();
    const second: ThemeBridgeAdapter = {
      loadThemeMode: jest.fn(() => nextMode.promise),
      saveThemeMode: jest.fn(async () => undefined),
    };
    const result = await render(<ThemeHarness adapter={first} />);
    await waitFor(() => expect(first.saveThemeMode).toHaveBeenCalledWith('light'));

    await result.rerender(<ThemeHarness adapter={second} />);

    expect(second.loadThemeMode).toHaveBeenCalledTimes(1);
    expect(second.saveThemeMode).not.toHaveBeenCalled();

    await act(async () => nextMode.resolve('dark'));
    await waitFor(() => expect(second.saveThemeMode).toHaveBeenCalledWith('dark'));
  });

  it('keeps a user choice made while storage is still loading', async () => {
    const persistedMode = deferred<ThemeMode>();
    const adapter: ThemeBridgeAdapter = {
      loadThemeMode: jest.fn(() => persistedMode.promise),
      saveThemeMode: jest.fn(async () => undefined),
    };
    await render(<ThemeHarness adapter={adapter} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Use dark' }));
    await waitFor(() => expect(adapter.saveThemeMode).toHaveBeenCalledWith('dark'));

    await act(async () => persistedMode.resolve('light'));
    expect(adapter.saveThemeMode).not.toHaveBeenCalledWith('light');
  });

  it('flips the theme on screen with one press, starting from system', async () => {
    const adapter: ThemeBridgeAdapter = {
      loadThemeMode: jest.fn(async (): Promise<ThemeMode> => 'system'),
      saveThemeMode: jest.fn(async () => undefined),
    };
    await render(<ToggleHarness adapter={adapter} />);
    await waitFor(() => expect(adapter.saveThemeMode).toHaveBeenCalledWith('system'));

    await fireEvent.press(screen.getByRole('button', { name: 'Switch to dark theme' }));
    await waitFor(() => expect(adapter.saveThemeMode).toHaveBeenLastCalledWith('dark'));

    await fireEvent.press(screen.getByRole('button', { name: 'Switch to light theme' }));
    await waitFor(() => expect(adapter.saveThemeMode).toHaveBeenLastCalledWith('light'));
  });
});

describe('theme storage that fails', () => {
  // A full disk or a locked keychain: every change of mode was an unhandled rejection.
  it('keeps changing mode when storage cannot save it', async () => {
    const adapter: ThemeBridgeAdapter = {
      loadThemeMode: jest.fn(async (): Promise<ThemeMode> => 'light'),
      saveThemeMode: jest.fn(() => Promise.reject(new Error('Disk full'))),
    };
    await render(<ThemeHarness adapter={adapter} />);
    await waitFor(() => expect(adapter.saveThemeMode).toHaveBeenCalledWith('light'));
    await fireEvent.press(screen.getByRole('button', { name: 'Use dark' }));
    await nextTask();
    expect(adapter.saveThemeMode).toHaveBeenLastCalledWith('dark');
  });

  it('keeps showing the mode it is given when storage cannot save it', async () => {
    jest.spyOn(Uniwind, 'setTheme').mockImplementation(() => {});
    const adapter: ThemeBridgeAdapter = {
      loadThemeMode: jest.fn(async (): Promise<ThemeMode> => 'light'),
      saveThemeMode: jest.fn(() => Promise.reject(new Error('Disk full'))),
    };
    const { rerender } = await render(<ThemeBridge mode="light" adapter={adapter} />);
    await rerender(<ThemeBridge mode="dark" adapter={adapter} />);
    await nextTask();
    expect(adapter.saveThemeMode).toHaveBeenLastCalledWith('dark');
    expect(Uniwind.setTheme).toHaveBeenLastCalledWith('dark');
    jest.restoreAllMocks();
  });

  // A corrupt store or a dismissed keychain prompt must not hold the app in hydration.
  it('starts in the initial mode when storage cannot load one', async () => {
    const adapter: ThemeBridgeAdapter = {
      loadThemeMode: jest.fn(() => Promise.reject(new Error('Corrupt store'))),
      saveThemeMode: jest.fn(async () => undefined),
    };
    await render(<ThemeHarness adapter={adapter} />);
    await waitFor(() => expect(adapter.saveThemeMode).toHaveBeenCalledWith('system'));
    await fireEvent.press(screen.getByRole('button', { name: 'Use dark' }));
    await waitFor(() => expect(adapter.saveThemeMode).toHaveBeenLastCalledWith('dark'));
  });
});

describe('ThemeBridge with named themes', () => {
  const paper = { light: 'paper-light', dark: 'paper-dark' };
  const atelier = { light: 'atelier-light', dark: 'atelier-dark' };

  async function shown(run: () => Promise<unknown>) {
    const setTheme = jest.spyOn(Uniwind, 'setTheme').mockImplementation(() => {});
    await run();
    return setTheme.mock.calls.map(([theme]) => theme).at(-1);
  }

  afterEach(() => jest.restoreAllMocks());

  it('shows the named theme for a chosen scheme', async () => {
    expect(await shown(() => render(<ThemeBridge mode="dark" themes={paper} />))).toBe(
      'paper-dark'
    );
  });

  it('follows the device in system mode, where Uniwind only knows light and dark', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    expect(await shown(() => render(<ThemeBridge mode="system" themes={paper} />))).toBe(
      'paper-dark'
    );
  });

  it('switches looks when the themes change, keeping the scheme', async () => {
    const setTheme = jest.spyOn(Uniwind, 'setTheme').mockImplementation(() => {});
    const { rerender } = await render(<ThemeBridge mode="light" themes={paper} />);
    await rerender(<ThemeBridge mode="light" themes={atelier} />);
    expect(setTheme.mock.calls.map(([theme]) => theme)).toEqual(['paper-light', 'atelier-light']);
  });

  it('keeps the built-in themes without them', async () => {
    expect(await shown(() => render(<ThemeBridge mode="system" />))).toBe('system');
  });
});

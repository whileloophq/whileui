import { createElement, useCallback, useEffect, useMemo, useReducer } from 'react';
import { useColorScheme } from 'react-native';
import { Uniwind, useUniwind } from 'uniwind';
import { colorSchemeOf, type ColorScheme } from '../core/color-scheme';
import { settle } from './pending-action';

export type ThemeMode = 'light' | 'dark' | 'system';

type MaybePromise<T> = T | Promise<T>;

export interface ThemeBridgeAdapter {
  loadThemeMode: () => MaybePromise<ThemeMode | null | undefined>;
  saveThemeMode: (mode: ThemeMode) => MaybePromise<void>;
}

/**
 * The Uniwind theme to show for each scheme, for an app whose themes are named
 * (`paper-light`, `paper-dark`) rather than the built-in `light` and `dark`.
 */
export type NamedThemes = Record<ColorScheme, string>;

export interface ThemeBridgeProps {
  mode?: ThemeMode;
  initialMode?: ThemeMode;
  adapter?: ThemeBridgeAdapter;
  /**
   * Named themes to show instead of the built-in `light` and `dark`. In `system` mode the
   * bridge follows the device's scheme. Change it to switch looks.
   */
  themes?: NamedThemes;
}

export interface UseThemeBridgeOptions {
  initialMode?: ThemeMode;
  adapter?: ThemeBridgeAdapter;
  /** Named themes to show instead of the built-in `light` and `dark`; see `ThemeBridgeProps`. */
  themes?: NamedThemes;
}

export interface UseThemeBridgeResult {
  /** The chosen mode, `system` included. */
  mode: ThemeMode;
  /** The theme on screen: `light`, `dark`, or a registered custom theme. */
  resolvedTheme: string;
  setMode: (mode: ThemeMode) => void;
  /**
   * Steps light → dark → system. For a control that shows all three modes; a two-state
   * sun/moon button wants `toggleTheme`, because a step into `system` that resolves to
   * the theme already on screen looks like a tap that did nothing.
   */
  cycleMode: () => void;
  /** Switches to the opposite of the theme on screen: dark from light, light from anything else. */
  toggleTheme: () => void;
}

const modeCycle: ThemeMode[] = ['light', 'dark', 'system'];

type ThemeBridgeState = {
  status: 'hydrating' | 'ready';
  mode: ThemeMode;
  adapter: ThemeBridgeAdapter | undefined;
  initialMode: ThemeMode;
};

type ThemeBridgeAction =
  | { type: 'hydrate'; adapter: ThemeBridgeAdapter | undefined; initialMode: ThemeMode }
  | {
      type: 'hydrated';
      adapter: ThemeBridgeAdapter;
      initialMode: ThemeMode;
      mode: ThemeMode;
    }
  | { type: 'select'; mode: ThemeMode }
  | { type: 'cycle' };

function themeBridgeReducer(state: ThemeBridgeState, action: ThemeBridgeAction): ThemeBridgeState {
  if (action.type === 'cycle') {
    return {
      ...state,
      status: 'ready',
      mode: modeCycle[(modeCycle.indexOf(state.mode) + 1) % modeCycle.length],
    };
  }

  if (action.type === 'select') {
    return { ...state, status: 'ready', mode: action.mode };
  }

  if (action.type === 'hydrate') {
    if (
      state.adapter === action.adapter &&
      state.initialMode === action.initialMode &&
      state.status === (action.adapter ? 'hydrating' : 'ready')
    ) {
      return state;
    }
    return {
      status: action.adapter ? 'hydrating' : 'ready',
      mode: state.mode,
      adapter: action.adapter,
      initialMode: action.initialMode,
    };
  }

  if (
    state.status !== 'hydrating' ||
    state.adapter !== action.adapter ||
    state.initialMode !== action.initialMode
  ) {
    return state;
  }
  return { ...state, status: 'ready', mode: action.mode };
}

/**
 * Shows the theme for a mode. With named themes, `system` resolves against `deviceScheme`
 * here, because Uniwind's own `system` only knows the built-in `light` and `dark`.
 */
export function applyThemeMode(
  mode: ThemeMode,
  themes?: NamedThemes,
  deviceScheme: ColorScheme = 'light'
) {
  const target = themes ? themes[mode === 'system' ? deviceScheme : mode] : mode;
  // The generated type lists only the built-in themes until Metro has seen the app's CSS.
  (Uniwind.setTheme as (theme: string) => void)(target);
}

/** The device's scheme, for resolving `system` against named themes. */
function useDeviceScheme(): ColorScheme {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

export async function resolveThemeMode(
  adapter?: ThemeBridgeAdapter,
  fallback: ThemeMode = 'system'
): Promise<ThemeMode> {
  if (!adapter) {
    return fallback;
  }

  const persisted = await adapter.loadThemeMode();
  if (persisted === 'light' || persisted === 'dark' || persisted === 'system') {
    return persisted;
  }

  return fallback;
}

export async function syncThemeMode(mode: ThemeMode, adapter?: ThemeBridgeAdapter) {
  applyThemeMode(mode);
  if (adapter) {
    await adapter.saveThemeMode(mode);
  }
  return mode;
}

// Storage that cannot save, a full disk or a locked keychain, costs the choice next launch,
// not this one: the mode on screen stands, and the failure is not thrown at the app.
function saveQuietly(adapter: ThemeBridgeAdapter, mode: ThemeMode) {
  settle(() => adapter.saveThemeMode(mode));
}

export function useThemeBridge({
  initialMode = 'system',
  adapter,
  themes,
}: UseThemeBridgeOptions = {}): UseThemeBridgeResult {
  const { theme } = useUniwind();
  const device = useDeviceScheme();
  const light = themes?.light;
  const dark = themes?.dark;
  const [state, dispatch] = useReducer(themeBridgeReducer, {
    status: adapter ? 'hydrating' : 'ready',
    mode: initialMode,
    adapter,
    initialMode,
  });

  useEffect(() => {
    let mounted = true;
    dispatch({ type: 'hydrate', adapter, initialMode });

    if (!adapter) {
      return;
    }

    // `loadThemeMode` is the consumer's storage. If it rejects — a corrupt store, a
    // keychain prompt the user dismissed — the app must still render in the initial
    // mode rather than remaining in the hydrating phase forever.
    void (async () => {
      let next: ThemeMode;
      try {
        next = await resolveThemeMode(adapter, initialMode);
      } catch {
        next = initialMode;
      }
      if (!mounted) {
        return;
      }
      dispatch({ type: 'hydrated', adapter, initialMode, mode: next });
    })();

    return () => {
      mounted = false;
    };
  }, [adapter, initialMode]);

  useEffect(() => {
    if (
      state.status !== 'ready' ||
      state.adapter !== adapter ||
      state.initialMode !== initialMode
    ) {
      return;
    }

    applyThemeMode(state.mode, light && dark ? { light, dark } : undefined, device);
  }, [adapter, initialMode, state, light, dark, device]);

  // Saved apart from showing it: a new look or a device switch is not a new choice.
  useEffect(() => {
    if (state.status === 'ready' && state.adapter === adapter && adapter) {
      saveQuietly(adapter, state.mode);
    }
  }, [adapter, state]);

  const setMode = useCallback((mode: ThemeMode) => {
    dispatch({ type: 'select', mode });
  }, []);

  const cycleMode = useCallback(() => dispatch({ type: 'cycle' }), []);

  const toggleTheme = useCallback(
    () => dispatch({ type: 'select', mode: colorSchemeOf(theme) === 'light' ? 'dark' : 'light' }),
    [theme]
  );

  return useMemo(
    () => ({
      mode: state.mode,
      resolvedTheme: theme,
      setMode,
      cycleMode,
      toggleTheme,
    }),
    [cycleMode, setMode, state.mode, theme, toggleTheme]
  );
}

function ControlledThemeBridge({
  mode,
  adapter,
  themes,
}: {
  mode: ThemeMode;
  adapter?: ThemeBridgeAdapter;
  themes?: NamedThemes;
}) {
  const device = useDeviceScheme();
  const light = themes?.light;
  const dark = themes?.dark;

  useEffect(() => {
    applyThemeMode(mode, light && dark ? { light, dark } : undefined, device);
  }, [mode, light, dark, device]);

  useEffect(() => {
    if (adapter) saveQuietly(adapter, mode);
  }, [adapter, mode]);

  return null;
}

function UncontrolledThemeBridge({
  initialMode,
  adapter,
  themes,
}: Pick<ThemeBridgeProps, 'initialMode' | 'adapter' | 'themes'>) {
  useThemeBridge({ initialMode, adapter, themes });
  return null;
}

export function ThemeBridge({ mode, initialMode = 'system', adapter, themes }: ThemeBridgeProps) {
  return mode === undefined
    ? createElement(UncontrolledThemeBridge, { initialMode, adapter, themes })
    : createElement(ControlledThemeBridge, { mode, adapter, themes });
}

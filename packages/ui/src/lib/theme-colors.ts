import { useContext } from 'react';
import { useCSSVariable, useUniwind } from 'uniwind';
import { formatHex, formatRgb, parseColor } from '../core/color';
import {
  WHILEUI_DARK_THEME_COLORS,
  WHILEUI_LIGHT_THEME_COLORS,
  THEME_TOKEN_SPECS,
  type ThemeColors,
} from '../core/theme-contract';
import {
  deriveThemeColors,
  THEME_BASE_TOKEN_KEYS,
  type ThemeBaseColors,
} from '../core/theme-derive';
import { colorSchemeOf } from '../core/color-scheme';
import { ThemeTokenContext } from './theme-token-context';
export type { ThemeColors } from '../core/theme-contract';

import { Platform } from 'react-native';

function parseThemeColor(value: string | number | undefined): string | undefined {
  if (value === undefined || value === null) return undefined;

  const s = String(value).trim();
  if (!s) return undefined;

  if (s.startsWith('#') || s.startsWith('rgb') || s.startsWith('hsl')) {
    return s;
  }

  const parsed = parseColor(s);
  if (!parsed) return undefined;
  return (parsed.alpha ?? 1) < 1 ? formatRgb(parsed) : formatHex(parsed);
}

// Each token has two names: `--color-*`, which the stylesheet sets, and `--app-color-*`,
// a fallback in a form React Native can draw. Android prefers the fallback; the web and
// iOS use it only where the first value does not parse, so the second name is read only
// for those tokens: on the web each read is a style lookup.
const PREFERS_APP_COLORS = Platform.OS === 'android';
const FIRST_NAMES = THEME_TOKEN_SPECS.map((spec) =>
  PREFERS_APP_COLORS ? spec.appVar : spec.cssVar
);
const SECOND_NAMES = THEME_TOKEN_SPECS.map((spec) =>
  PREFERS_APP_COLORS ? spec.cssVar : spec.appVar
);
const NO_NAMES: string[] = [];

type FirstPass = { parsed: (string | undefined)[]; missing: string[] };

// Every themed component calls this hook on every render. The inputs only change with the
// theme, so each step is done once per distinct snapshot and shared: the same object comes
// back until the CSS variables change, which also keeps it stable for downstream memoisation.
const firstPasses = new Map<string, FirstPass>();
const resolvedThemeColors = new Map<string, ThemeColors>();
const RESOLVED_THEME_LIMIT = 8;

function remember<T>(cache: Map<string, T>, key: string, value: T): T {
  if (cache.size >= RESOLVED_THEME_LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(key, value);
  return value;
}

function firstPass(values: ReadonlyArray<string | number | undefined>, key: string): FirstPass {
  const cached = firstPasses.get(key);
  if (cached) return cached;
  const parsed = values.map(parseThemeColor);
  const missing = SECOND_NAMES.filter((_, index) => parsed[index] === undefined);
  return remember(firstPasses, key, { parsed, missing: missing.length ? missing : NO_NAMES });
}

export function useThemeColors(): ThemeColors {
  const { theme } = useUniwind();
  const shared = useContext(ThemeTokenContext);
  return useReadThemeColors(theme, shared?.theme === theme ? shared.colors : undefined);
}

export function useReadThemeColors(theme: string, shared?: ThemeColors): ThemeColors {
  const scheme = colorSchemeOf(theme);
  const firstValues = useCSSVariable(shared ? NO_NAMES : FIRST_NAMES);
  const firstKey = `${scheme}\u0001${firstValues.join('\u0001')}`;
  const first = shared ? null : firstPass(firstValues, firstKey);
  const secondValues = useCSSVariable(first?.missing ?? NO_NAMES);
  if (shared) return shared;
  const resolvedFirst = first ?? firstPass(firstValues, firstKey);
  const key = `${firstKey}\u0002${secondValues.join('\u0001')}`;
  const cached = resolvedThemeColors.get(key);
  if (cached) return cached;

  const second = new Map(resolvedFirst.missing.map((name, index) => [name, secondValues[index]]));
  const tokens = THEME_TOKEN_SPECS.map(
    (_, index) => resolvedFirst.parsed[index] ?? parseThemeColor(second.get(SECOND_NAMES[index]!))
  );
  return remember(resolvedThemeColors, key, resolveThemeColors(tokens, scheme));
}

function resolveThemeColors(
  tokens: ReadonlyArray<string | undefined>,
  scheme: 'light' | 'dark'
): ThemeColors {
  const fallbackPalette =
    scheme === 'dark' ? WHILEUI_DARK_THEME_COLORS : WHILEUI_LIGHT_THEME_COLORS;

  const defined: Partial<Record<keyof ThemeColors, string>> = {};
  THEME_TOKEN_SPECS.forEach((token, index) => {
    const value = tokens[index];
    if (value) defined[token.key] = value;
  });

  // Tokens the app left out are derived from its own base palette, not the default one,
  // so a missing soft tint keeps the app's hue.
  const base = {} as Record<string, string>;
  for (const key of THEME_BASE_TOKEN_KEYS) base[key] = defined[key] ?? fallbackPalette[key];
  const derived = deriveThemeColors(base as ThemeBaseColors, scheme);

  return { ...derived, ...defined, placeholder: derived.placeholder } as ThemeColors;
}

export interface IconColors {
  foreground: string;
  muted: string;
  primary: string;
  primaryForeground: string;
  accent: string;
  warning: string;
  success: string;
  info: string;
  destructive: string;
}

const iconColorsByTheme = new WeakMap<ThemeColors, IconColors>();

/** Theme colours as hex values, for icon sets such as @expo/vector-icons that need them. */
export function useIconColors(): IconColors {
  const c = useThemeColors();
  const cached = iconColorsByTheme.get(c);
  if (cached) return cached;
  const icons: IconColors = {
    foreground: c.foreground,
    muted: c.mutedForeground,
    primary: c.primary,
    primaryForeground: c.primaryForeground,
    accent: c.accent,
    warning: c.warning,
    success: c.success,
    info: c.info,
    destructive: c.destructive,
  };
  iconColorsByTheme.set(c, icons);
  return icons;
}

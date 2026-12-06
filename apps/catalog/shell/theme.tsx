import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as Font from 'expo-font';
import { useUniwind } from 'uniwind';
import { colorSchemeOf, FontProvider, ThemeBridge, type ThemeMode } from '@thewhileloop/whileui';
import { THEME_FONTS, type ThemeFonts } from '../themes/fonts';
import { DEFAULT_THEME, paletteFor, type CatalogPalette, type ThemeKey } from '../themes/palette';

export interface CatalogTheme {
  /** The look. */
  palette: CatalogPalette;
  fonts: ThemeFonts;
  /** Light, dark or follow the device. */
  mode: ThemeMode;
  /** What is on screen now, read from Uniwind's theme. */
  scheme: 'light' | 'dark';
  /** Loads the look's fonts the first time, then switches every component to it. */
  chooseTheme: (key: ThemeKey) => Promise<void>;
  /** The look whose fonts are loading, while they are. */
  loading: ThemeKey | null;
  setMode: (mode: ThemeMode) => void;
  cycleMode: () => void;
}

const CatalogThemeContext = createContext<CatalogTheme | null>(null);

const MODES: ThemeMode[] = ['light', 'dark', 'system'];

/**
 * The catalog's theme store: a look (one of seven) and an appearance. Each look is a pair
 * of named Uniwind themes (`paper-light`, `paper-dark`), which `ThemeBridge` shows for the
 * chosen appearance, following the device in `system`. Every component restyles from the
 * variables, and the scheme everything here reads is the one Uniwind has on screen.
 * `FontProvider` follows the look.
 */
export function CatalogThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useUniwind();
  const [key, setKey] = useState<ThemeKey>(DEFAULT_THEME);
  // The reader's choice, as a settings screen keeps it; Uniwind holds what is on screen.
  const [mode, setMode] = useState<ThemeMode>('system');
  const [loading, setLoading] = useState<ThemeKey | null>(null);
  const scheme = colorSchemeOf(theme);
  const themes = useMemo(() => ({ light: `${key}-light`, dark: `${key}-dark` }), [key]);

  const chooseTheme = useCallback(async (next: ThemeKey) => {
    if (!Font.isLoaded(Object.keys(THEME_FONTS[next].sources)[0])) {
      setLoading(next);
      try {
        await Font.loadAsync(THEME_FONTS[next].sources);
      } finally {
        setLoading(null);
      }
    }
    setKey(next);
  }, []);

  const cycleMode = useCallback(
    () => setMode((current) => MODES[(MODES.indexOf(current) + 1) % MODES.length]),
    []
  );

  const value = useMemo<CatalogTheme>(
    () => ({
      palette: paletteFor(key),
      fonts: THEME_FONTS[key],
      mode,
      scheme,
      chooseTheme,
      loading,
      setMode,
      cycleMode,
    }),
    [chooseTheme, cycleMode, key, loading, mode, scheme]
  );

  return (
    <CatalogThemeContext.Provider value={value}>
      <ThemeBridge mode={mode} themes={themes} />
      <FontProvider value={THEME_FONTS[key].map}>{children}</FontProvider>
    </CatalogThemeContext.Provider>
  );
}

export function useCatalogTheme(): CatalogTheme {
  const value = useContext(CatalogThemeContext);
  if (!value) throw new Error('useCatalogTheme needs a CatalogThemeProvider above it');
  return value;
}

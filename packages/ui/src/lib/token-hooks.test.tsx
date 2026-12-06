import React from 'react';
import { useCSSVariable } from 'uniwind';
import { renderHook } from '../test/render';
import { useIconColors, useThemeColors } from './theme-colors';
import { useVisualTokens } from './visual-tokens';

const unset = (names: string[]) => names.map(() => undefined);

describe('token hooks', () => {
  afterEach(() => {
    jest.mocked(useCSSVariable).mockImplementation(unset);
  });

  it('hands every render the same resolved objects while the theme is unchanged', async () => {
    const { result, rerender } = await renderHook(() => ({
      colors: useThemeColors(),
      icons: useIconColors(),
      visual: useVisualTokens(),
    }));
    const first = result.current;
    await rerender(undefined);
    expect(result.current.colors).toBe(first.colors);
    expect(result.current.icons).toBe(first.icons);
    expect(result.current.visual).toBe(first.visual);
  });

  it('re-derives when a CSS variable changes', async () => {
    const { result, rerender } = await renderHook(() => ({
      colors: useThemeColors(),
      visual: useVisualTokens(),
    }));
    const first = result.current;

    jest
      .mocked(useCSSVariable)
      .mockImplementation((names: string[]) =>
        names.map((name) => (name === '--ui-radius-md' ? '20px' : undefined))
      );
    await rerender(undefined);
    expect(result.current.visual).not.toBe(first.visual);
    expect(result.current.visual.radiusMd).toBe(20);
    // The colour snapshot did not change, so that object is still shared.
    expect(result.current.colors).toBe(first.colors);
  });

  // On the web each name is a style lookup per render, so a theme whose colours parse is
  // read under one name per token, not two.
  describe('theme colour reads', () => {
    const reads = () => jest.mocked(useCSSVariable).mock.calls.map(([names]) => names as string[]);

    it('reads only the stylesheet names when they parse', async () => {
      jest
        .mocked(useCSSVariable)
        .mockImplementation((names: string[]) =>
          names.map((name) => (name.startsWith('--color-') ? '#336699' : undefined))
        );
      const { result } = await renderHook(() => useThemeColors());
      const names = reads().flat();
      expect(names.some((name) => name.startsWith('--app-color-'))).toBe(false);
      expect(result.current.primary).toBe('#336699');
    });

    it('reads the fallback name for a token whose stylesheet value does not parse', async () => {
      jest
        .mocked(useCSSVariable)
        .mockImplementation((names: string[]) =>
          names.map((name) =>
            name === '--color-primary'
              ? 'color-mix(in oklab, red, blue)'
              : name === '--app-color-primary'
                ? '#AA2200'
                : name.startsWith('--color-')
                  ? '#336699'
                  : undefined
          )
        );
      const { result } = await renderHook(() => useThemeColors());
      const appNames = reads()
        .flat()
        .filter((name) => name.startsWith('--app-color-'));
      expect(new Set(appNames)).toEqual(new Set(['--app-color-primary']));
      expect(result.current.primary).toBe('#AA2200');
      expect(result.current.background).toBe('#336699');
    });

    it('prefers the fallback names on Android, as React Native draws them', async () => {
      await jest.isolateModulesAsync(async () => {
        // The hook and the test renderer must use the same React instance.
        jest.doMock('react', () => React);
        // eslint-disable-next-line @typescript-eslint/no-require-imports -- the platform is read when the module loads, so it loads afresh after the switch
        jest.replaceProperty(require('react-native').Platform, 'OS', 'android');
        // eslint-disable-next-line @typescript-eslint/no-require-imports -- the isolated registry has its own uniwind mock, and this test drives that one
        const read = jest.mocked(require('uniwind').useCSSVariable as typeof useCSSVariable);
        read.mockImplementation((names: string[]) =>
          names.map((name) =>
            name === '--app-color-primary'
              ? '#AA2200'
              : name.startsWith('--color-')
                ? '#336699'
                : undefined
          )
        );
        // eslint-disable-next-line @typescript-eslint/no-require-imports -- the platform is read when the module loads, so it loads afresh after the switch
        const { useThemeColors: onAndroid } = require('./theme-colors');
        const { result } = await renderHook(() => onAndroid());
        const [first] = read.mock.calls.map(([names]) => names as string[]);
        expect(first!.every((name) => name.startsWith('--app-color-'))).toBe(true);
        expect(result.current.primary).toBe('#AA2200');
        expect(result.current.background).toBe('#336699');
      });
      jest.dontMock('react');
      jest.restoreAllMocks();
    });
  });
});

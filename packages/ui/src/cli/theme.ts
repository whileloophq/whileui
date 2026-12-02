import { parseColor } from '../core/color';
import { themePresetToCss, WHILEUI_PRESET_SOFT } from '../core/theme-presets';
import { checkThemeContrast, themeFromSeeds } from '../core/theme-seeds';

/**
 * A complete light and dark theme as CSS. Without a brand colour it is the default
 * preset; with one, the brand goes on the default page and text colours. Contrast
 * failures come back as warnings: a brand colour is a brand decision, so it is kept.
 */
export function themeCss(brand?: string): { css: string; warnings: string[] } {
  if (brand === undefined) return { css: themePresetToCss(WHILEUI_PRESET_SOFT), warnings: [] };
  if (!parseColor(brand))
    throw new Error(`"${brand}" is not a colour. Pass one such as '#4f46e5'.`);

  const theme = themeFromSeeds({
    name: 'app',
    description: `Generated from ${brand}`,
    light: {
      background: WHILEUI_PRESET_SOFT.light.background,
      foreground: WHILEUI_PRESET_SOFT.light.foreground,
      primary: brand,
    },
  });
  const warnings = (['light', 'dark'] as const).flatMap((mode) =>
    checkThemeContrast(theme[mode])
      .filter((check) => !check.pass)
      .map((check) => `${mode}: ${check.pair} is ${check.ratio}:1, below ${check.min}:1`)
  );
  return { css: themePresetToCss(theme), warnings };
}

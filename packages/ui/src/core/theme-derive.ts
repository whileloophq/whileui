import { formatRgb, parseColor, toOklch } from './color';
import type { ThemeColors } from './theme-contract';

// Fills the derived tokens (soft, active, state, surface, overlay) from the base
// palette an app defines, using the ratios of the default presets. Renderer-free.
// A brand should never show whileui's default purple because it left out
// `--color-primary-soft`.

export const THEME_BASE_TOKEN_KEYS = [
  'background',
  'foreground',
  'card',
  'cardForeground',
  'popover',
  'popoverForeground',
  'primary',
  'primaryForeground',
  'secondary',
  'secondaryForeground',
  'accent',
  'accentForeground',
  'muted',
  'mutedForeground',
  'border',
  'input',
  'ring',
  'destructive',
  'destructiveForeground',
  'success',
  'successForeground',
  'warning',
  'warningForeground',
  'info',
  'infoForeground',
] as const satisfies readonly (keyof ThemeColors)[];

export type ThemeBaseColors = Pick<ThemeColors, (typeof THEME_BASE_TOKEN_KEYS)[number]>;

/**
 * A theme colour at an opacity, as `rgba()`: for a gradient that fades into the page or a
 * tint over a photo. Takes any colour the theme can hold (`oklch`, hex, `rgb`); a value it
 * cannot parse comes back unchanged.
 */
export function colorWithOpacity(color: string, opacity: number): string {
  const parsed = parseColor(color);
  return parsed ? formatRgb({ ...parsed, alpha: opacity }) : color;
}

function shiftLightness(color: string, delta: number): string {
  const parsed = parseColor(color);
  if (!parsed) return color;
  const c = toOklch(parsed);
  return formatRgb({ ...c, l: Math.min(1, Math.max(0, c.l + delta)) });
}

export function deriveThemeColors(
  base: ThemeBaseColors,
  scheme: 'light' | 'dark' = 'light'
): ThemeColors {
  const dark = scheme === 'dark';
  const active = (color: string) => shiftLightness(color, dark ? 0.06 : -0.06);
  const ink = dark ? '#000000' : base.foreground;
  const sheen = dark ? '#ffffff' : base.card;

  return {
    ...base,
    primarySoft: colorWithOpacity(base.primary, 0.13),
    primarySoftSubtle: colorWithOpacity(base.primary, 0.07),
    secondarySoft: colorWithOpacity(base.secondary, 0.16),
    secondaryActive: colorWithOpacity(base.secondary, 0.18),
    mutedSoft: colorWithOpacity(base.muted, 0.05),
    destructiveSoft: colorWithOpacity(base.destructive, 0.12),
    destructiveSoftBorder: colorWithOpacity(base.destructive, 0.3),
    successSoft: colorWithOpacity(base.success, 0.12),
    successSoftBorder: colorWithOpacity(base.success, 0.3),
    warningSoft: colorWithOpacity(base.warning, 0.14),
    warningSoftBorder: colorWithOpacity(base.warning, 0.34),
    infoSoft: colorWithOpacity(base.info, 0.12),
    infoSoftBorder: colorWithOpacity(base.info, 0.3),
    stateHover: colorWithOpacity(base.primary, 0.06),
    statePressed: colorWithOpacity(base.primary, 0.12),
    stateDisabled: colorWithOpacity(base.mutedForeground, 0.28),
    overlay: colorWithOpacity(ink, dark ? 0.5 : 0.14),
    overlayStrong: colorWithOpacity(ink, dark ? 0.68 : 0.22),
    surfaceElevated: colorWithOpacity(base.card, dark ? 0.8 : 0.88),
    surfaceTranslucent: colorWithOpacity(base.card, dark ? 0.58 : 0.62),
    surfaceTranslucentBorder: colorWithOpacity(sheen, dark ? 0.12 : 0.42),
    surfaceBorder: base.border,
    surfaceHighlight: colorWithOpacity(sheen, dark ? 0.07 : 0.74),
    shadow: ink,
    primaryActive: active(base.primary),
    destructiveActive: active(base.destructive),
    placeholder: base.mutedForeground,
  };
}

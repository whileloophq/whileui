// Writes theme.generated.css from Clayhouse's colours. Edit them here, then: bun run theme
// Every WhileUI part (sheets, pickers, fields, toasts) takes its colours from this theme.
// Contrast is checked below and a failing pair fails the run.
import { writeFileSync } from 'node:fs';
import { checkThemeContrast, themeFromSeeds, themePresetToCss } from '@thewhileloop/whileui/core';

// A calm off-white ground with cool charcoal ink by day; charcoal and a marigold kiln-ember
// by night. One warm accent, everything else tonal, so the photography carries colour.
// Each colour that carries text, or carries text on it, clears WCAG AA (4.5:1) against the
// page and its own foreground.
const LIGHT = {
  background: '#f0ede9',
  foreground: '#13161c',
  primary: '#ae4c00',
  accent: '#417c68',
};
const DARK = {
  background: '#0d0e11',
  foreground: '#efece8',
  primary: '#f2a53f',
  accent: '#86c7b0',
};

// The rest of the palette, chosen rather than derived: tonal surfaces a step off the page,
// and status colours tuned to sit beside the ember without competing with it.
const LIGHT_BASE = {
  card: '#f9f8f5',
  cardForeground: '#13161c',
  popover: '#fbfaf7',
  popoverForeground: '#13161c',
  primaryForeground: '#fbfaf7',
  accentForeground: '#fbfaf7',
  secondary: '#e4e1db',
  secondaryForeground: '#2a2e34',
  muted: '#e7e4df',
  mutedForeground: '#575b62',
  border: 'rgba(19, 22, 28, 0.13)',
  input: '#e7e4df',
  ring: '#ae4c00',
  destructive: '#ba2b2e',
  destructiveForeground: '#fbfaf7',
  success: '#2d774c',
  successForeground: '#fbfaf7',
  // Ochre rather than yellow: it is read as text (a low bucket, a nearly spent allowance).
  warning: '#9c5b00',
  warningForeground: '#fbfaf7',
  info: '#386e99',
  infoForeground: '#fbfaf7',
};
const DARK_BASE = {
  card: '#15171a',
  cardForeground: '#efece8',
  popover: '#1c1e22',
  popoverForeground: '#efece8',
  primaryForeground: '#201308',
  accentForeground: '#201308',
  secondary: '#222428',
  secondaryForeground: '#d3d1cb',
  muted: '#1e2124',
  mutedForeground: '#9b9fa5',
  border: 'rgba(239, 236, 232, 0.12)',
  input: '#1e2124',
  ring: '#f2a53f',
  destructive: '#e15955',
  destructiveForeground: '#201308',
  success: '#6ebf8c',
  successForeground: '#201308',
  warning: '#f0ba59',
  warningForeground: '#201308',
  info: '#79b1e0',
  infoForeground: '#201308',
};

const theme = themeFromSeeds({
  name: 'clayhouse',
  description: 'Bone paper, charcoal ink and a kiln ember',
  light: LIGHT,
  dark: DARK,
  overrides: { light: LIGHT_BASE, dark: DARK_BASE },
  // Small, even radii and a slightly taller control. The serif display step is large
  // because Instrument Serif has one weight, so size does the work a heavier cut would.
  visual: {
    radiusSm: 4,
    radiusMd: 8,
    radiusLg: 12,
    radiusXl: 16,
    badgeRadius: 999,
    controlHeightSm: 36,
    controlHeightDefault: 46,
    controlHeightLg: 54,
    controlPaddingXDefault: 18,
    fontSizeXs: 12,
    fontSizeSm: 14,
    fontSizeBase: 16,
    fontSizeLg: 20,
    fontSizeXl: 24,
    fontSize2xl: 32,
    fontSizeDisplay: 56,
    letterSpacingTitle: -0.2,
    letterSpacingHeadline: -0.6,
    // Soft, close shadows on bone paper; the charcoal page takes heavier ones below.
    shadowOpacitySm: 0.06,
    shadowOpacityMd: 0.08,
    shadowOpacityLg: 0.12,
    shadowRadiusSm: 0,
    shadowRadiusMd: 3,
    shadowRadiusLg: 16,
    shadowOffsetYSm: 1,
    shadowOffsetYMd: 2,
    shadowOffsetYLg: 8,
    blurIntensitySubtle: 12,
    blurIntensityMedium: 18,
    blurIntensityStrong: 26,
    blurSaturationPct: 100,
    frostedBackdropBlurIntensity: 16,
  },
  // A shadow as light as paper's disappears on charcoal.
  darkVisual: { shadowOpacitySm: 0.3, shadowOpacityMd: 0.4, shadowOpacityLg: 0.5 },
});

// Derived values the look depends on. Sheets and popovers sit on opaque paper rather than
// glass, the scrim behind them is heavier, the frosted nav is nearly solid, and the
// sessions tile tints with the glaze green instead of the grey secondary.
Object.assign(theme.light, {
  overlay: 'rgba(19, 22, 28, 0.35)',
  overlayStrong: 'rgba(19, 22, 28, 0.55)',
  surfaceElevated: '#fbfaf7',
  surfaceHighlight: 'rgba(174, 76, 0, 0.12)',
  surfaceTranslucent: 'rgba(249, 248, 245, 0.85)',
  surfaceTranslucentBorder: 'rgba(19, 22, 28, 0.1)',
  secondaryActive: '#d7d4cd',
  secondarySoft: 'rgba(65, 124, 104, 0.12)',
});
Object.assign(theme.dark, {
  overlay: 'rgba(0, 0, 0, 0.6)',
  overlayStrong: 'rgba(0, 0, 0, 0.8)',
  surfaceElevated: '#1c1e22',
  surfaceHighlight: 'rgba(242, 165, 63, 0.12)',
  surfaceTranslucent: 'rgba(21, 23, 26, 0.85)',
  surfaceTranslucentBorder: 'rgba(239, 236, 232, 0.1)',
  secondaryActive: '#2b2e32',
  secondarySoft: 'rgba(134, 199, 176, 0.12)',
});

let failed = false;
for (const mode of ['light', 'dark'] as const) {
  const colors = theme[mode];
  // The library's pairs, plus warning, which this app also sets as text on the page.
  const warningText = checkThemeContrast({ ...colors, primary: colors.warning })
    .filter((c) => c.pair === 'primary on background')
    .map((c) => ({ ...c, pair: 'warning on background' }));
  const failing = [...checkThemeContrast(colors), ...warningText].filter((c) => !c.pass);
  failed ||= failing.length > 0;
  console.log(
    failing.length
      ? `${mode}: contrast failures ${JSON.stringify(failing)}`
      : `${mode}: contrast ok`
  );
}
if (failed) process.exitCode = 1;
writeFileSync(new URL('../theme.generated.css', import.meta.url), themePresetToCss(theme));
console.log('wrote theme.generated.css');

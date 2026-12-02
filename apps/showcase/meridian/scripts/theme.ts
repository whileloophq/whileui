// Writes theme.generated.css from the design's colours. Edit the colours, then: bun run theme
// Every WhileUI part (sheets, pickers, fields, toasts) takes its colours from this theme.
// Failing contrast pairs are reported, never changed.
import { writeFileSync } from 'node:fs';
import { checkThemeContrast, themeFromSeeds, themePresetToCss } from '@thewhileloop/whileui/core';

// Paper, ink, terracotta and Atlantic blue: a travel journal more than a dashboard. The
// screens use these names as classes too (bg-paper, text-ink).
const PALETTE = {
  paper: '#F3EEE6',
  sheet: '#FBF8F3',
  ink: '#211D18',
  clay: '#A9502A',
  sea: '#2E5A6B',
  sand: '#E9E2D6',
  rule: '#DCD3C4',
};

const SEEDS = {
  background: PALETTE.paper,
  foreground: PALETTE.ink,
  primary: PALETTE.clay,
  accent: PALETTE.sea,
};
const BASE = {
  card: PALETTE.sheet,
  cardForeground: PALETTE.ink,
  popover: PALETTE.sheet,
  popoverForeground: PALETTE.ink,
  primaryForeground: PALETTE.sheet,
  accentForeground: PALETTE.sheet,
  secondary: PALETTE.sand,
  secondaryForeground: PALETTE.ink,
  muted: '#EBE4D9',
  mutedForeground: '#6B6358',
  border: PALETTE.rule,
  input: '#EBE4D9',
  ring: PALETTE.clay,
  destructive: '#A63D2F',
  destructiveForeground: PALETTE.sheet,
  success: '#3E6B4F',
  successForeground: PALETTE.sheet,
};
const theme = themeFromSeeds({
  name: 'meridian',
  description: 'Paper, ink, terracotta and Atlantic blue',
  light: SEEDS,
  dark: SEEDS,
  overrides: { light: BASE, dark: BASE },
  // The type scale: every size on screen is one of these seven. `xl` is also the library's
  // title size (sheets, dialogs), set in the serif.
  visual: {
    radiusSm: 8,
    radiusMd: 12,
    radiusLg: 16,
    radiusXl: 22,
    badgeRadius: 999,
    fontSizeXs: 11,
    fontSizeSm: 13,
    fontSizeBase: 15,
    fontSizeLg: 18,
    fontSizeXl: 22,
    fontSize2xl: 32,
    fontSizeDisplay: 44,
  },
});
for (const mode of ['light', 'dark'] as const) {
  const failing = checkThemeContrast(theme[mode]).filter((c) => !c.pass);
  console.log(
    failing.length
      ? `${mode}: contrast failures ${JSON.stringify(failing)}`
      : `${mode}: contrast ok`
  );
}
const aliases = Object.entries(PALETTE)
  .map(([key, value]) => `  --color-${key}: ${value};`)
  .join('\n');
writeFileSync(
  new URL('../theme.generated.css', import.meta.url),
  `${themePresetToCss(theme)}\n@theme {\n${aliases}\n}\n`
);
console.log('wrote theme.generated.css');

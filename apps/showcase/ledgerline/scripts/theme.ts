// Writes theme.generated.css from the design's colours. Edit the colours, then: bun run theme
// Every WhileUI part (sheets, pickers, fields, toasts) takes its colours from this theme.
// Failing contrast pairs are reported, never changed.
import { writeFileSync } from 'node:fs';
import { checkThemeContrast, themeFromSeeds, themePresetToCss } from '@thewhileloop/whileui/core';

// Ink, graphite and one mint: money that is calm to look at. Red is kept for overspending.
// The screens use these names as classes too (bg-raised, text-mint).
const PALETTE = {
  raised: '#1A1D21',
  hairline: '#24272C',
  faint: '#5D626A',
  mint: '#9FE2BF',
  coral: '#F08A72',
  iris: '#AEB4F5',
  sand: '#E9C46A',
};

const SEEDS = {
  background: '#0B0C0E',
  foreground: '#ECEDEF',
  primary: PALETTE.mint,
  accent: PALETTE.mint,
};
const BASE = {
  card: '#141619',
  cardForeground: '#ECEDEF',
  popover: PALETTE.raised,
  popoverForeground: '#ECEDEF',
  primaryForeground: '#0B0C0E',
  accentForeground: '#0B0C0E',
  secondary: '#1F2226',
  secondaryForeground: '#ECEDEF',
  muted: PALETTE.raised,
  mutedForeground: '#8E939B',
  border: PALETTE.hairline,
  input: PALETTE.raised,
  ring: PALETTE.mint,
  destructive: PALETTE.coral,
  destructiveForeground: '#0B0C0E',
  success: PALETTE.mint,
  successForeground: '#0B0C0E',
  warning: PALETTE.sand,
  warningForeground: '#0B0C0E',
};
const theme = themeFromSeeds({
  name: 'ledgerline',
  description: 'Ink, graphite and mint',
  light: SEEDS,
  dark: SEEDS,
  overrides: { light: BASE, dark: BASE },
  // The type scale: every size on screen is one of these seven. Figures lead, so the top
  // steps are wide apart; `xl` is also the library's title size (sheets, dialogs, cards).
  visual: {
    radiusSm: 8,
    radiusMd: 12,
    radiusLg: 18,
    radiusXl: 24,
    badgeRadius: 999,
    fontSizeXs: 12,
    fontSizeSm: 14,
    fontSizeBase: 16,
    fontSizeLg: 18,
    fontSizeXl: 22,
    fontSize2xl: 32,
    fontSizeDisplay: 52,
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

// Writes theme.generated.css from the design's colours. Edit SEEDS, then: bun run theme
// Every WhileUI part (dialogs, sheets, pickers, fields) takes its colours from this theme,
// so put the design's palette here before styling screens. Failing pairs are reported,
// never changed: fix the colour or accept it knowingly.
import { writeFileSync } from 'node:fs';
import { checkThemeContrast, themeFromSeeds, themePresetToCss } from '@thewhileloop/whileui/core';
import { C } from '../src/palette';

const DARK = {
  background: C.asphalt,
  foreground: C.chalk,
  primary: C.signal,
  accent: C.signal,
};
const BASE = {
  card: C.concrete,
  cardForeground: C.chalk,
  popover: C.concrete,
  popoverForeground: C.chalk,
  primaryForeground: C.asphalt,
  accentForeground: C.asphalt,
  secondary: C.chalk,
  secondaryForeground: C.asphalt,
  muted: C.concrete,
  mutedForeground: C.silver,
  border: C.gridline,
  input: C.chalk,
  ring: C.signal,
  destructive: C.signal,
  destructiveForeground: C.asphalt,
};
const SEEDS = {
  name: 'offgrid',
  description: 'Asphalt, chalk and signal orange',
  light: DARK,
  dark: DARK,
  overrides: { light: BASE, dark: BASE },
  visual: {
    radiusSm: 0,
    radiusMd: 0,
    radiusLg: 0,
    radiusXl: 0,
    badgeRadius: 0,
    // Space Mono in caps with wide tracking: the type scale every word outside the Anton
    // posters is set in. global.css gives Tailwind's text-xs to text-3xl the same steps.
    fontSizeXs: 12,
    fontSizeSm: 13,
    fontSizeBase: 15,
    fontSizeLg: 17,
    fontSizeXl: 20,
    fontSize2xl: 24,
    fontSizeDisplay: 32,
    letterSpacingCaption: 1,
    letterSpacingLabel: 1,
    letterSpacingBody: 1.2,
    letterSpacingTitle: 1.6,
    letterSpacingHeadline: 2,
  },
};

const theme = themeFromSeeds(SEEDS);
for (const mode of ['light', 'dark'] as const) {
  const failing = checkThemeContrast(theme[mode]).filter((c) => !c.pass);
  console.log(
    failing.length
      ? `${mode}: contrast failures ${JSON.stringify(failing)}`
      : `${mode}: contrast ok`
  );
}
// The palette as classes too: bg-asphalt, text-chalk.
const aliases = Object.entries(C)
  .map(([key, value]) => `  --color-${key}: ${value};`)
  .join('\n');
writeFileSync(
  new URL('../theme.generated.css', import.meta.url),
  `${themePresetToCss(theme)}\n@theme {\n${aliases}\n}\n`
);
console.log('wrote theme.generated.css');

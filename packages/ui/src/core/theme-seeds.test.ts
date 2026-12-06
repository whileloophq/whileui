import fc from 'fast-check';
import { contrastRatio, parseColor } from './color';
import { THEME_TOKEN_SPECS, type ThemeColors } from './theme-contract';
import { WHILEUI_PRESET_SOFT } from './theme-presets';
import { checkThemeContrast, themeFromSeeds, type ThemeSeeds } from './theme-seeds';

// Deliberately awkward brands: a neon, a pastel, a mid-tone that sits near 4.5:1, a dark page.
const BRANDS: Record<string, ThemeSeeds> = {
  neon: { background: '#ffffff', foreground: '#111111', primary: '#e8ff00' },
  pastel: { background: '#fdf6ff', foreground: '#2a2230', primary: '#c8a2ff' },
  amber: { background: '#f0ede9', foreground: '#13161c', primary: '#b65400' },
  navy: { background: '#0b1220', foreground: '#e6edf7', primary: '#4f8cff' },
};

// A seed is never altered, so a pairing made only of brand colours may fail; the check
// must report it rather than hide it. Everything the library derives must pass.
const BRAND_PAIRS = ['primary on background', 'primaryForeground on primary'];

describe('themeFromSeeds', () => {
  it.each(Object.entries(BRANDS))('derives a complete, readable theme for %s', (name, seeds) => {
    const theme = themeFromSeeds({ name, description: '', light: seeds });
    for (const mode of ['light', 'dark'] as const) {
      for (const spec of THEME_TOKEN_SPECS) {
        expect(theme[mode][spec.key as keyof ThemeColors]).toBeTruthy();
      }
      const failing = checkThemeContrast(theme[mode]).filter(
        (c) => !c.pass && !BRAND_PAIRS.includes(c.pair)
      );
      expect(failing).toEqual([]);
    }
  });

  const ratio = (a: string, b: string) => contrastRatio(parseColor(a)!, parseColor(b)!);
  const color = fc
    .tuple(fc.nat(255), fc.nat(255), fc.nat(255))
    .map((rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`);
  // Hard seeds, run first every time: a vivid purple page, half light by OKLCH but dark to
  // the eye; a dark green page, where a whole lightness step takes muted text past its text;
  // and a cyan page under text at the floor, where vivid green muted text, clipped to the
  // gamut, reads louder than the text.
  const FOUND: [string, string, string][] = [
    ['#9800b0', '#a400e0', '#000000'],
    ['#001300', '#009084', '#000000'],
    ['#00b7fe', '#174319', '#000000'],
  ];

  it('makes every colour it derives to read readable, whenever black or white would be', () => {
    const reachable = (on: string, min: number) =>
      Math.max(ratio('#000000', on), ratio('#ffffff', on)) >= min;
    fc.assert(
      fc.property(color, color, color, (background, foreground, primary) => {
        const theme = themeFromSeeds({
          name: 'any',
          description: '',
          light: { background, foreground, primary },
        });
        for (const mode of ['light', 'dark'] as const) {
          const t = theme[mode];
          const made: [string, string, number][] = [
            [t.mutedForeground, t.muted, 4.5],
            [t.destructive, t.background, 4.5],
            [t.success, t.background, 4.5],
            [t.warning, t.background, 4.5],
            [t.info, t.background, 4.5],
            [t.ring, t.background, 3],
          ];
          const unread = made.filter(([fg, bg, min]) => reachable(bg, min) && ratio(fg, bg) < min);
          expect(unread).toEqual([]);
        }
      }),
      { numRuns: 500, examples: FOUND }
    );
  });

  // A move toward contrast goes only as far as it must, never past the page's own text.
  it('keeps muted text quieter than the text, wherever the text reads', () => {
    fc.assert(
      fc.property(color, color, color, (background, foreground, primary) => {
        const theme = themeFromSeeds({
          name: 'any',
          description: '',
          light: { background, foreground, primary },
        });
        for (const mode of ['light', 'dark'] as const) {
          const t = theme[mode];
          const text = ratio(t.foreground, t.muted);
          const muted = ratio(t.mutedForeground, t.muted);
          expect(text < 4.5 || muted <= text).toBe(true);
        }
      }),
      { numRuns: 500, examples: FOUND }
    );
  });

  it('derives a focus ring that shows on the page, even from a brand that does not', () => {
    const theme = themeFromSeeds({ name: 'neon', description: '', light: BRANDS.neon });
    const ring = checkThemeContrast(theme.light).find((c) => c.pair === 'ring on background');
    expect(ring?.pass).toBe(true);
    expect(theme.light.ring).not.toBe('#e8ff00');
    // A brand that already shows is used as given.
    const amber = themeFromSeeds({ name: 'amber', description: '', light: BRANDS.amber });
    expect(amber.light.ring).toBe('#b65400');
  });

  it('keeps the seeds the caller chose', () => {
    const theme = themeFromSeeds({ name: 'neon', description: '', light: BRANDS.neon });
    expect(theme.light.primary).toBe('#e8ff00');
    expect(theme.light.background).toBe('#ffffff');
  });

  it('lets an override replace any base colour before the rest is derived', () => {
    const theme = themeFromSeeds({
      name: 'navy',
      description: '',
      light: BRANDS.navy,
      overrides: { light: { mutedForeground: '#abcdef' } },
    });
    expect(theme.light.mutedForeground).toBe('#abcdef');
    expect(theme.light.placeholder).toBe('#abcdef');
  });
});

describe('checkThemeContrast', () => {
  it('checks every soft badge label in both modes of a generated brand', () => {
    const theme = themeFromSeeds({ name: 'amber', description: '', light: BRANDS.amber });
    let generatedChecks = 0;
    for (const colors of [theme.light, theme.dark]) {
      const checks = checkThemeContrast(colors).filter(({ pair }) => pair.endsWith('Soft'));
      expect(checks).toHaveLength(6);
      expect(checks.every(({ pass }) => pass)).toBe(true);
      generatedChecks += checks.length;
    }
    expect(generatedChecks).toBe(12);
  });

  it('flags text that cannot be read', () => {
    const theme = { ...WHILEUI_PRESET_SOFT.light, foreground: '#fefefe', background: '#ffffff' };
    expect(checkThemeContrast(theme)).toContainEqual(
      expect.objectContaining({ pair: 'foreground on background', pass: false })
    );
  });

  it('fails a pair just under the minimum, though its ratio rounds to the minimum', () => {
    // #647b7d on white is 4.4956:1, which reads as 4.5 once rounded for the report.
    const theme = { ...WHILEUI_PRESET_SOFT.light, foreground: '#647b7d', background: '#ffffff' };
    const text = checkThemeContrast(theme).find((c) => c.pair === 'foreground on background');
    expect(text).toMatchObject({ ratio: 4.5, min: 4.5, pass: false });
  });

  it('measures a translucent colour as it renders, blended onto the page', () => {
    // Solid black text on a 2% black wash is fine; read without blending, the wash would
    // count as opaque black and the pair would fail at 1:1.
    const theme = {
      ...WHILEUI_PRESET_SOFT.light,
      background: '#ffffff',
      muted: 'rgba(0, 0, 0, 0.02)',
      mutedForeground: '#000000',
    };
    const muted = checkThemeContrast(theme).find((c) => c.pair === 'mutedForeground on muted');
    expect(muted?.pass).toBe(true);
  });
});

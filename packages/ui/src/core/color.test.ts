import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as culori from 'culori';
import { blendOver, contrastRatio, formatHex, formatRgb, parseColor, toOklch } from './color';

// The colour module replaced culori at runtime. culori stays a dev dependency only to hold the
// replacement to the same answers, so no theme, screenshot or contrast report shifts.

const SHOWCASE = join(__dirname, '..', '..', '..', '..', 'apps', 'showcase');

/** Every colour in the five apps' generated themes: what real themes hold. */
function themeColours(): string[] {
  const found = new Set<string>();
  for (const app of readdirSync(SHOWCASE)) {
    let css: string;
    try {
      css = readFileSync(join(SHOWCASE, app, 'theme.generated.css'), 'utf8');
    } catch {
      continue;
    }
    for (const match of css.matchAll(/--(?:color|app-color)-[\w-]+:\s*([^;]+);/g)) {
      found.add(match[1]!.trim());
    }
  }
  return [...found];
}

const EDGES = [
  '#fff',
  '#ffff',
  '#0f0f0f80',
  '#ABCDEF',
  'white',
  'RebeccaPurple',
  'transparent',
  'rgb(255 0 0)',
  'rgb(255, 0, 0)',
  'rgba(56, 110, 153, 0.12)',
  'rgb(50% 25% 0% / 40%)',
  'rgb(none 128 255)',
  'hsl(210, 50%, 40%)',
  'hsla(210, 50%, 40%, 0.5)',
  'hsl(0.5turn 80% 30%)',
  'hsl(-30 60% 50% / .25)',
  'oklch(0.62 0.19 259)',
  'oklch(62% 0.19 259 / 0.5)',
  'oklch(0.7 40% 1.5rad)',
  'oklch(0.9 0.37 145)',
  'oklch(0.5 0 none)',
  'oklab(0.6 -0.1 0.12)',
  'oklab(60% -25% 30% / 0.8)',
  'lab(54 81 70)',
  'lab(54% -40% 20%)',
  'lch(52 72 56)',
  'lch(52% 40% 300deg / 0.3)',
];

const NOT_COLOURS = [
  '',
  'blue-ish',
  'rgb(1, 2)',
  'hsl(10% 20% 30%)',
  'oklch(0.5, 0.1, 120)',
  '#12345',
];

describe('the colour module, against culori', () => {
  const inputs = [...themeColours(), ...EDGES];

  it('reads the generated themes', () => {
    expect(themeColours().length).toBeGreaterThan(100);
  });

  it.each(inputs)('formats %s as culori does', (input) => {
    const ours = parseColor(input);
    const theirs = culori.parse(input);
    expect(ours === undefined).toBe(theirs === undefined);
    if (!ours || !theirs) return;
    expect(formatHex(ours)).toBe(culori.formatHex(theirs));
    expect(formatRgb(ours)).toBe(culori.formatRgb(theirs));
    // Lightness steps through OKLCH, as the derived colours take them.
    const mine = toOklch(ours);
    const yours = culori.converter('oklch')(theirs);
    expect(mine.l).toBeCloseTo(yours.l, 6);
    expect(mine.c).toBeCloseTo(yours.c ?? 0, 6);
    const lighter = { ...mine, l: Math.min(1, mine.l + 0.08) };
    expect(formatRgb(lighter)).toBe(culori.formatRgb({ ...yours, l: Math.min(1, yours.l + 0.08) }));
  });

  it.each(NOT_COLOURS)('refuses %j, as culori does', (input) => {
    expect(parseColor(input)).toBeUndefined();
    expect(culori.parse(input)).toBeUndefined();
  });

  it('measures contrast and lays a translucent colour on the page as culori does', () => {
    const pairs: [string, string][] = [
      ['#ffffff', '#000000'],
      ['oklch(0.62 0.19 259)', '#f7f5f2'],
      ['rgba(56, 110, 153, 0.12)', 'oklch(0.98 0.01 90)'],
      ['hsl(210, 50%, 40%)', 'lab(90 0 0)'],
    ];
    for (const [a, b] of pairs) {
      const [x, y] = [parseColor(a)!, parseColor(b)!];
      expect(contrastRatio(x, y)).toBeCloseTo(culori.wcagContrast(a, b), 10);
      expect(formatHex(blendOver(x, y))).toBe(
        culori.formatHex(culori.blend([culori.parse(b)!, culori.parse(a)!], 'normal'))
      );
    }
  });

  it('measures a colour outside sRGB as it is drawn, clipped to the gamut', () => {
    // Unclipped, this red reads 5.45:1 on white; the screen draws #f40000, which is 4.33.
    const red = parseColor('oklch(0.56 0.3 30)')!;
    const white = parseColor('#ffffff')!;
    expect(formatHex(red)).toBe('#f40000');
    expect(contrastRatio(red, white)).toBeCloseTo(contrastRatio(parseColor('#f40000')!, white), 1);
    expect(contrastRatio(red, white)).toBeLessThan(4.5);
    // Never past black on white, however far outside the gamut either colour sits.
    const glare = parseColor('oklch(1 0.4 140)')!;
    const ink = parseColor('oklch(0 0.4 300)')!;
    expect(contrastRatio(glare, ink)).toBeLessThanOrEqual(21);
  });
});

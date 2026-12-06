import { THEME_TOKEN_SPECS, type ThemeColors } from './theme-contract';
import { THEME_BASE_TOKEN_KEYS, type ThemeBaseColors } from './theme-derive';
import { checkThemeContrast } from './theme-seeds';
import {
  WHILEUI_PRESET_ATELIER,
  WHILEUI_PRESET_SOFT,
  WHILEUI_THEME_PRESETS,
  createThemePreset,
  themePresetToCss,
  themePresetToCssVariables,
  themePresetsToCss,
} from './theme-presets';

/** A palette stated only as base tokens — the shape an app actually has. */
const base: ThemeBaseColors = Object.fromEntries(
  THEME_BASE_TOKEN_KEYS.map((key) => [key, 'oklch(50% 0.1 140)'])
) as ThemeBaseColors;

describe('createThemePreset', () => {
  it('fills every contract token from the base palette alone', () => {
    const preset = createThemePreset({
      name: 'test',
      description: 'every key present',
      light: base,
      dark: base,
    });

    // A theme with a hole renders unstyled at runtime, with no build error.
    for (const spec of THEME_TOKEN_SPECS) {
      expect(preset.light[spec.key as keyof ThemeColors]).toBeTruthy();
      expect(preset.dark[spec.key as keyof ThemeColors]).toBeTruthy();
    }
  });

  it('keeps visual overrides partial and defaults them to none', () => {
    const withoutVisual = createThemePreset({
      name: 'test',
      description: 'no visual overrides',
      light: base,
      dark: base,
    });
    expect(withoutVisual.visual).toEqual({});

    const withVisual = createThemePreset({
      name: 'test',
      description: 'one visual override',
      light: base,
      dark: base,
      visual: { radiusLg: 12 },
    });
    expect(withVisual.visual).toEqual({ radiusLg: 12 });
  });

  it('produces a preset the CSS emitter accepts', () => {
    const preset = createThemePreset({
      name: 'test',
      description: 'emits css',
      light: base,
      dark: base,
      visual: { radiusLg: 12 },
    });
    const css = themePresetToCssVariables(preset);

    expect(Object.keys(css.light).length).toBeGreaterThanOrEqual(THEME_TOKEN_SPECS.length);
    expect(Object.keys(css.dark).length).toBeGreaterThanOrEqual(THEME_TOKEN_SPECS.length);
    expect(css.visual['--ui-radius-lg']).toBe('12');
  });

  it('derives light and dark differently from the same base', () => {
    const preset = createThemePreset({
      name: 'test',
      description: 'scheme matters',
      light: base,
      dark: base,
    });

    expect(preset.light.overlay).not.toBe(preset.dark.overlay);
  });
});

describe('WHILEUI_PRESET_ATELIER', () => {
  it('provides an opaque, tighter, higher-depth product treatment', () => {
    const css = themePresetToCssVariables(WHILEUI_PRESET_ATELIER);

    expect(css.visual['--ui-radius-xl']).toBe('14');
    expect(css.visual['--ui-shadow-opacity-lg']).toBe('0.24');
    expect(css.visual['--ui-blur-intensity-medium']).toBe('0');
    expect(css.light['--color-surface-elevated']).toBe('#fffdf8');
  });
});

describe('built-in presets', () => {
  // Every consumer inherits these, and the Soft palette is also the runtime fallback, so
  // each must pass WCAG AA for text (4.5:1) and for the focus ring (3:1) in both modes.
  it.each(
    WHILEUI_THEME_PRESETS.flatMap(
      (p) =>
        [
          [p.name, 'light', p.light],
          [p.name, 'dark', p.dark],
        ] as const
    )
  )('%s %s passes every contrast check', (_name, _mode, colors) => {
    expect(checkThemeContrast(colors).filter((c) => !c.pass)).toEqual([]);
  });
});

describe('utility classes follow the preset', () => {
  it('writes Tailwind radius and control-height variables from the visual tokens', () => {
    const preset = {
      ...WHILEUI_PRESET_SOFT,
      visual: {
        ...WHILEUI_PRESET_SOFT.visual,
        radiusSm: 6,
        radiusMd: 9,
        radiusLg: 12,
        radiusXl: 16,
        controlHeightSm: 36,
        controlHeightDefault: 44,
        controlHeightLg: 52,
      },
    };
    const css = themePresetToCss(preset);

    // `rounded-md` and `h-control` in an app's own markup then match the controls.
    expect(css).toContain('--radius-sm: 6px;');
    expect(css).toContain('--radius-md: 9px;');
    expect(css).toContain('--radius-lg: 12px;');
    expect(css).toContain('--radius-xl: 16px;');
    expect(css).toContain('--spacing-control-sm: 36px;');
    expect(css).toContain('--spacing-control: 44px;');
    expect(css).toContain('--spacing-control-lg: 52px;');
  });
});

describe('dark-only visual tokens', () => {
  it('write into the dark block, and light names the same variable with its own value', () => {
    const preset = createThemePreset({
      name: 'kiln',
      description: 'heavier shadows at night',
      light: base,
      dark: base,
      visual: { shadowOpacityMd: 0.08 },
      darkVisual: { shadowOpacityMd: 0.4 },
    });
    const { visual, light, dark } = themePresetToCssVariables(preset);
    expect(visual['--ui-shadow-opacity-md']).toBe('0.08');
    expect(dark['--ui-shadow-opacity-md']).toBe('0.4');
    // Uniwind refuses themes whose variables differ.
    expect(light['--ui-shadow-opacity-md']).toBe('0.08');

    const css = themePresetToCss(preset);
    const darkBlock = css.slice(css.indexOf('@variant dark'));
    expect(darkBlock).toContain('--ui-shadow-opacity-md: 0.4;');
    const lightBlock = css.slice(css.indexOf('@variant light'), css.indexOf('@variant dark'));
    expect(lightBlock).toContain('--ui-shadow-opacity-md: 0.08;');
  });

  it('win in the dark block over the light value, utility radii included', () => {
    const preset = createThemePreset({
      name: 'kiln',
      description: '',
      light: base,
      dark: base,
      visual: { radiusSm: 4 },
      darkVisual: { radiusSm: 9 },
    });
    const block = (css: string, name: string) =>
      css.split(`@variant ${name} {`)[1]!.split('    }')[0]!;
    const once = (body: string, line: string) => body.split(line).length - 1;

    const many = themePresetsToCss([preset]);
    for (const name of ['dark', 'kiln-dark']) {
      const body = block(many, name);
      expect(once(body, '--ui-radius-sm: 9;')).toBe(1);
      expect(body).not.toContain('--ui-radius-sm: 4;');
      expect(body).toContain('--radius-sm: 9px;');
    }
    for (const name of ['light', 'kiln-light']) {
      const body = block(many, name);
      expect(once(body, '--ui-radius-sm: 4;')).toBe(1);
      expect(body).toContain('--radius-sm: 4px;');
    }

    // One preset: `rounded-sm` in the app's own markup follows the scheme too.
    const one = themePresetToCss(preset);
    expect(block(one, 'dark')).toContain('--radius-sm: 9px;');
    expect(block(one, 'light')).toContain('--radius-sm: 4px;');
  });

  it('add nothing to the dark block when unset', () => {
    const preset = createThemePreset({ name: 'plain', description: '', light: base, dark: base });
    expect(themePresetToCss(preset)).not.toMatch(/@variant dark \{[^}]*--ui-/);
  });
});

describe('themePresetsToCss', () => {
  const soft = WHILEUI_PRESET_SOFT;
  const atelier = WHILEUI_PRESET_ATELIER;
  const variantNames = (css: string) =>
    [...css.matchAll(/@variant ([\w-]+) \{/g)].map((match) => match[1]);
  const variantBody = (css: string, name: string) =>
    css.split(`@variant ${name} {`)[1]!.split('    }')[0]!;

  it('writes a light and a dark theme for each look, and the default as light and dark', () => {
    const css = themePresetsToCss([soft, atelier], { default: atelier.name });
    expect(variantNames(css)).toEqual([
      `${soft.name}-light`,
      `${soft.name}-dark`,
      `${atelier.name}-light`,
      'light',
      `${atelier.name}-dark`,
      'dark',
    ]);
    expect(variantBody(css, 'dark')).toBe(variantBody(css, `${atelier.name}-dark`));
  });

  it("gives every theme the look's own colours, tokens and utility radii", () => {
    const css = themePresetsToCss([soft, atelier]);
    const { light, visual } = themePresetToCssVariables(atelier);
    const body = variantBody(css, `${atelier.name}-light`);
    for (const [name, value] of [...Object.entries(light), ...Object.entries(visual)]) {
      expect(body).toContain(`${name}: ${value};`);
    }
    expect(body).toContain(`--radius-md: ${atelier.visual.radiusMd ?? 8}px;`);
  });

  it('declares the utility variables in @theme, where Tailwind makes classes from them', () => {
    const theme = themePresetsToCss([soft, atelier]).split('@layer theme')[0]!;
    for (const name of ['--spacing-control-sm', '--spacing-control', '--spacing-control-lg']) {
      expect(theme).toContain(`${name}:`);
    }
    expect(theme).toContain('--radius-md:');
  });

  it('defines the same variables in every theme, as Uniwind requires', () => {
    const css = themePresetsToCss([soft, atelier]);
    const namesIn = (name: string) =>
      [...variantBody(css, name).matchAll(/(--[\w-]+):/g)].map((match) => match[1]).sort();
    const first = namesIn('light');
    for (const name of variantNames(css)) expect(namesIn(name)).toEqual(first);
  });

  it('opens in the first look unless told otherwise', () => {
    const css = themePresetsToCss([soft, atelier]);
    expect(variantBody(css, 'light')).toBe(variantBody(css, `${soft.name}-light`));
  });

  it('refuses no looks, two looks with one name, and a default it does not have', () => {
    expect(() => themePresetsToCss([])).toThrow('no presets');
    expect(() => themePresetsToCss([soft, soft])).toThrow(`two presets are named "${soft.name}"`);
    expect(() => themePresetsToCss([soft], { default: 'missing' })).toThrow(
      'no preset is named "missing"'
    );
  });
});

import { Platform } from 'react-native';
import {
  colorWithOpacity,
  controlHitSlop,
  controlRecipe,
  shadowStyle,
  textCursorColors,
  TOUCH_MINIMUM,
  touchHitSlop,
  typographyStyle,
} from './recipes';
import { WHILEUI_LIGHT_THEME_COLORS } from '../core/theme-contract';
import { VISUAL_TOKEN_SPECS, type VisualTokens } from '../core/visual-token-contract';

const DEFAULT_VISUAL_TOKENS = Object.fromEntries(
  VISUAL_TOKEN_SPECS.map((spec) => [spec.key, spec.fallback])
) as unknown as VisualTokens;

describe('shadowStyle', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('draws an outset box shadow that cannot show through a translucent surface', () => {
    const style = shadowStyle(DEFAULT_VISUAL_TOKENS, WHILEUI_LIGHT_THEME_COLORS, 'sm');
    expect(style).not.toHaveProperty('elevation');
    expect(style).not.toHaveProperty('shadowOpacity');
    const shadows = style.boxShadow;
    if (!Array.isArray(shadows)) throw new Error('expected a box shadow list');
    const [shadow] = shadows;
    expect(shadow!.offsetY).toBe(DEFAULT_VISUAL_TOKENS.shadowOffsetYSm);
    expect(String(shadow!.color)).toMatch(/^rgba?\(/);
    expect(String(shadow!.color)).toContain(String(DEFAULT_VISUAL_TOKENS.shadowOpacitySm));
  });

  it("falls away from the theme's light", () => {
    const fromTheRight = { ...DEFAULT_VISUAL_TOKENS, lightAngle: 90 };
    const style = shadowStyle(fromTheRight, WHILEUI_LIGHT_THEME_COLORS, 'md');
    if (!Array.isArray(style.boxShadow)) throw new Error('expected a box shadow list');
    const [shadow] = style.boxShadow;
    expect(shadow!.offsetX).toBe(-DEFAULT_VISUAL_TOKENS.shadowOffsetYMd);
    expect(shadow!.offsetY).toBe(0);
  });

  it('is empty for the none tier', () => {
    expect(shadowStyle(DEFAULT_VISUAL_TOKENS, WHILEUI_LIGHT_THEME_COLORS, 'none')).toEqual({});
  });

  it('keeps elevation only where Android cannot draw an outset box shadow', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const version = jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
    expect(shadowStyle(DEFAULT_VISUAL_TOKENS, WHILEUI_LIGHT_THEME_COLORS, 'md')).toEqual({
      elevation: DEFAULT_VISUAL_TOKENS.shadowElevationMd,
    });

    version.mockReturnValue(28);
    expect(shadowStyle(DEFAULT_VISUAL_TOKENS, WHILEUI_LIGHT_THEME_COLORS, 'md')).toHaveProperty(
      'boxShadow'
    );
  });
});

describe('textCursorColors', () => {
  const primary = WHILEUI_LIGHT_THEME_COLORS.primary;

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('tints the iOS caret, handles and highlight with the primary colour', () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    expect(textCursorColors(WHILEUI_LIGHT_THEME_COLORS)).toEqual({ selectionColor: primary });
  });

  it('keeps the Android highlight translucent so selected text stays readable', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const colors = textCursorColors(WHILEUI_LIGHT_THEME_COLORS);
    expect(colors).toMatchObject({ cursorColor: primary, selectionHandleColor: primary });
    expect(colors.selectionColor).toMatch(/^rgba\(.+, 0\.3\)$/);
  });

  it('leaves the web caret to the browser', () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    expect(textCursorColors(WHILEUI_LIGHT_THEME_COLORS)).toEqual({});
  });
});

describe('display typography', () => {
  it('is the largest role, for an amount or a metric', () => {
    const display = typographyStyle(DEFAULT_VISUAL_TOKENS, 'display');
    const headline = typographyStyle(DEFAULT_VISUAL_TOKENS, 'headline');
    expect(display.fontSize).toBe(36);
    expect(display.fontSize).toBeGreaterThan(headline.fontSize as number);
  });
});

describe('controlHitSlop', () => {
  const tokens = (heights: Partial<VisualTokens>) => ({ ...DEFAULT_VISUAL_TOKENS, ...heights });

  it('makes up the touch minimum above and below a short control', () => {
    const slop = controlHitSlop(tokens({ controlHeightSm: 32 }), 'sm');
    expect(slop).toEqual({ top: 8, bottom: 8 });
  });

  it('rounds up, so an odd shortfall still reaches the minimum', () => {
    const slop = controlHitSlop(tokens({ controlHeightDefault: 41 }), 'default');
    expect(41 + (slop?.top ?? 0) + (slop?.bottom ?? 0)).toBeGreaterThanOrEqual(TOUCH_MINIMUM);
  });

  it('widens a square icon control on every side', () => {
    expect(controlHitSlop(tokens({ controlHeightDefault: 40 }), 'icon')).toEqual({
      top: 4,
      bottom: 4,
      left: 4,
      right: 4,
    });
  });

  it('makes a small icon control a square of the small height, with slop on every side', () => {
    const visual = tokens({ controlHeightSm: 32 });
    expect(controlHitSlop(visual, 'icon-sm')).toEqual({ top: 8, bottom: 8, left: 8, right: 8 });
    expect(controlRecipe(visual, 'icon-sm')).toMatchObject({
      minHeight: 32,
      minWidth: 32,
      width: 32,
      paddingHorizontal: 0,
      paddingVertical: 0,
    });
  });

  it('adds nothing to a control already at the minimum', () => {
    expect(controlHitSlop(tokens({ controlHeightLg: 52 }), 'lg')).toBeUndefined();
    expect(controlHitSlop(tokens({ controlHeightDefault: 48 }), 'default')).toBeUndefined();
  });
});

describe('touchHitSlop', () => {
  it('reaches the minimum above and below, and at the sides only when given a width', () => {
    expect(touchHitSlop(44)).toEqual({ top: 2, bottom: 2 });
    expect(touchHitSlop(18, 18)).toEqual({ top: 15, bottom: 15, left: 15, right: 15 });
    expect(touchHitSlop(32, 60)).toEqual({ top: 8, bottom: 8 });
  });

  it('adds nothing to a control already at the minimum', () => {
    expect(touchHitSlop(TOUCH_MINIMUM, TOUCH_MINIMUM)).toBeUndefined();
  });
});

describe('colorWithOpacity', () => {
  it('takes any colour the theme holds and returns it at the opacity', () => {
    expect(colorWithOpacity('#ff0000', 0.5)).toBe('rgba(255, 0, 0, 0.5)');
    expect(colorWithOpacity('oklch(0.628 0.2577 29.23)', 0.25)).toMatch(
      /^rgba\(255, 0, 0, 0\.25\)$/
    );
  });

  it('leaves a value it cannot parse alone', () => {
    expect(colorWithOpacity('var(--color-primary)', 0.5)).toBe('var(--color-primary)');
  });
});

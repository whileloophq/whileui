// Colour maths for the theme: reads any colour CSS can write and gives React Native the
// `rgb()` and hex strings it draws with, steps lightness and hue in OKLCH, and checks WCAG
// contrast. Written from CSS Color 4 and Björn Ottosson's OKLab, so that the runtime carries
// a few kilobytes instead of a colour library. Renderer-free: the token entry uses it too.

/** A colour in sRGB, each channel 0 to 1, and its alpha if it has one. */
export interface Rgb {
  mode: 'rgb';
  r: number;
  g: number;
  b: number;
  alpha?: number;
}

/** A colour in OKLCH: lightness 0 to 1, chroma, and a hue in degrees when it has one. */
export interface Oklch {
  mode: 'oklch';
  l: number;
  c: number;
  h?: number;
  alpha?: number;
}

/** What `parseColor` returns: OKLCH stays OKLCH, so its values survive a round trip. */
export type Color = Rgb | Oklch;

// The 148 CSS named colours (CSS Color 4, section 6.1), as name:rrggbb.
const NAMED_SOURCE = [
  'aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff',
  'beige:f5f5dc bisque:ffe4c4 black:000000 blanchedalmond:ffebcd blue:0000ff',
  'blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 chartreuse:7fff00',
  'chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c',
  'cyan:00ffff darkblue:00008b darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9',
  'darkgreen:006400 darkgrey:a9a9a9 darkkhaki:bdb76b darkmagenta:8b008b',
  'darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000',
  'darksalmon:e9967a darkseagreen:8fbc8f darkslateblue:483d8b darkslategray:2f4f4f',
  'darkslategrey:2f4f4f darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493',
  'deepskyblue:00bfff dimgray:696969 dimgrey:696969 dodgerblue:1e90ff firebrick:b22222',
  'floralwhite:fffaf0 forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc',
  'ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 green:008000',
  'greenyellow:adff2f grey:808080 honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c',
  'indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa lavenderblush:fff0f5',
  'lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080',
  'lightcyan:e0ffff lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90',
  'lightgrey:d3d3d3 lightpink:ffb6c1 lightsalmon:ffa07a lightseagreen:20b2aa',
  'lightskyblue:87cefa lightslategray:778899 lightslategrey:778899',
  'lightsteelblue:b0c4de lightyellow:ffffe0 lime:00ff00 limegreen:32cd32 linen:faf0e6',
  'magenta:ff00ff maroon:800000 mediumaquamarine:66cdaa mediumblue:0000cd',
  'mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 mediumslateblue:7b68ee',
  'mediumspringgreen:00fa9a mediumturquoise:48d1cc mediumvioletred:c71585',
  'midnightblue:191970 mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5',
  'navajowhite:ffdead navy:000080 oldlace:fdf5e6 olive:808000 olivedrab:6b8e23',
  'orange:ffa500 orangered:ff4500 orchid:da70d6 palegoldenrod:eee8aa palegreen:98fb98',
  'paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9',
  'peru:cd853f pink:ffc0cb plum:dda0dd powderblue:b0e0e6 purple:800080',
  'rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f royalblue:4169e1 saddlebrown:8b4513',
  'salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d',
  'silver:c0c0c0 skyblue:87ceeb slateblue:6a5acd slategray:708090 slategrey:708090',
  'snow:fffafa springgreen:00ff7f steelblue:4682b4 tan:d2b48c teal:008080',
  'thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0 violet:ee82ee wheat:f5deb3',
  'white:ffffff whitesmoke:f5f5f5 yellow:ffff00 yellowgreen:9acd32',
].join(' ');
let named: Map<string, number> | undefined;
function namedColor(name: string): number | undefined {
  named ??= new Map(
    NAMED_SOURCE.split(' ').map((entry) => {
      const [key, hex] = entry.split(':') as [string, string];
      return [key, parseInt(hex, 16)];
    })
  );
  return named.get(name);
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const normalizeHue = (hue: number) => {
  const turned = hue % 360;
  return turned < 0 ? turned + 360 : turned;
};

/** One argument of a colour function: a number, a percentage, an angle in degrees, or none. */
type Arg = { kind: 'number' | 'percent' | 'angle'; value: number } | { kind: 'none' };

const ANGLE: Record<string, number> = { deg: 1, rad: 180 / Math.PI, grad: 0.9, turn: 360 };
const ARG = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|deg|rad|grad|turn)?$/i;

function readArg(text: string): Arg | undefined {
  if (text.toLowerCase() === 'none') return { kind: 'none' };
  const match = ARG.exec(text);
  if (!match) return undefined;
  const value = Number(match[1]);
  const unit = match[2]?.toLowerCase();
  if (!unit) return { kind: 'number', value };
  if (unit === '%') return { kind: 'percent', value };
  return { kind: 'angle', value: value * ANGLE[unit]! };
}

/**
 * Splits `name(a b c / alpha)` or the older `name(a, b, c, alpha)` into its name, its three
 * channels and its alpha. Commas are only allowed in `rgb()` and `hsl()`, as in CSS.
 */
function readFunction(
  input: string
): { name: string; channels: [Arg, Arg, Arg]; alpha?: Arg } | undefined {
  const match = /^([a-z]+)\(\s*([^()]*?)\s*\)$/i.exec(input);
  if (!match) return undefined;
  const name = match[1]!.toLowerCase();
  const body = match[2]!;
  let parts: string[];
  let alphaText: string | undefined;
  if (body.includes(',')) {
    if (!/^(rgba?|hsla?)$/.test(name)) return undefined;
    parts = body.split(',').map((part) => part.trim());
    if (parts.length === 4) alphaText = parts.pop();
  } else {
    const [main, alpha, extra] = body.split('/').map((part) => part.trim());
    if (extra !== undefined || main === undefined) return undefined;
    parts = main.split(/\s+/);
    alphaText = alpha;
  }
  if (parts.length !== 3) return undefined;
  const channels = parts.map(readArg);
  if (channels.some((arg) => arg === undefined)) return undefined;
  const alpha = alphaText === undefined ? undefined : readArg(alphaText);
  if (alphaText !== undefined && (!alpha || alpha.kind === 'angle')) return undefined;
  return { name, channels: channels as [Arg, Arg, Arg], alpha };
}

/** A channel's value, `scale` being what 100% means; `none` reads as missing. */
function channel(arg: Arg, scale: number): number | undefined {
  if (arg.kind === 'none') return undefined;
  return arg.kind === 'percent' ? (arg.value * scale) / 100 : arg.value;
}

function alphaOf(arg: Arg | undefined): number | undefined {
  if (!arg || arg.kind === 'none') return undefined;
  return clamp01(arg.kind === 'percent' ? arg.value / 100 : arg.value);
}

function fromHex(hex: string): Rgb | undefined {
  if (!/^[0-9a-f]+$/i.test(hex) || ![3, 4, 6, 8].includes(hex.length)) return undefined;
  const full = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex;
  const byte = (at: number) => parseInt(full.slice(at, at + 2), 16) / 255;
  return {
    mode: 'rgb',
    r: byte(0),
    g: byte(2),
    b: byte(4),
    ...(full.length === 8 ? { alpha: byte(6) } : null),
  };
}

const withAlpha = <T extends Color>(color: T, alpha: number | undefined): T =>
  alpha === undefined ? color : { ...color, alpha };

// sRGB's transfer function, both ways (IEC 61966-2-1), signed for colours outside the gamut.
const toLinear = (c: number) =>
  Math.abs(c) <= 0.04045
    ? c / 12.92
    : (Math.sign(c) || 1) * Math.pow((Math.abs(c) + 0.055) / 1.055, 2.4);
const fromLinear = (c: number) =>
  Math.abs(c) > 0.0031308
    ? (Math.sign(c) || 1) * (1.055 * Math.pow(Math.abs(c), 1 / 2.4) - 0.055)
    : c * 12.92;

function oklabToRgb(l: number, a: number, b: number, alpha?: number): Rgb {
  const lms = [
    l + 0.3963377773761749 * a + 0.2158037573099136 * b,
    l - 0.1055613458156586 * a - 0.0638541728258133 * b,
    l - 0.0894841775298119 * a - 1.2914855480194092 * b,
  ].map((value) => value ** 3) as [number, number, number];
  const [L, M, S] = lms;
  return withAlpha(
    {
      mode: 'rgb',
      r: fromLinear(4.0767416360759574 * L - 3.3077115392580616 * M + 0.2309699031821044 * S),
      g: fromLinear(-1.2684379732850317 * L + 2.6097573492876887 * M - 0.3413193760026573 * S),
      b: fromLinear(-0.0041960761386756 * L - 0.7034186179359362 * M + 1.7076146940746117 * S),
    },
    alpha
  );
}

// CIE Lab with a D50 white, as CSS defines `lab()` and `lch()`.
const D50 = { x: 0.3457 / 0.3585, z: (1 - 0.3457 - 0.3585) / 0.3585 };
const LAB_K = 29 ** 3 / 3 ** 3;
const LAB_E = 6 ** 3 / 29 ** 3;

function labToRgb(l: number, a: number, b: number, alpha?: number): Rgb {
  const f = (v: number) => (v ** 3 > LAB_E ? v ** 3 : (116 * v - 16) / LAB_K);
  const fy = (l + 16) / 116;
  const x = f(a / 500 + fy) * D50.x;
  const y = f(fy);
  const z = f(fy - b / 200) * D50.z;
  return withAlpha(
    {
      mode: 'rgb',
      r: fromLinear(x * 3.1341359569958707 - y * 1.6173863321612538 - 0.4906619460083532 * z),
      g: fromLinear(x * -0.978795502912089 + y * 1.916254567259524 + 0.03344273116131949 * z),
      b: fromLinear(x * 0.07195537988411677 - y * 0.2289768264158322 + 1.405386058324125 * z),
    },
    alpha
  );
}

function hslToRgb(h: number, s: number, l: number, alpha?: number): Rgb {
  const hue = normalizeHue(h);
  const k = (n: number) => (n + hue / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return withAlpha({ mode: 'rgb', r: f(0), g: f(8), b: f(4) }, alpha);
}

const polar = (c: number, h: number | undefined) => {
  const angle = ((h ?? 0) * Math.PI) / 180;
  return [c ? c * Math.cos(angle) : 0, c ? c * Math.sin(angle) : 0] as const;
};

/**
 * Reads a CSS colour: hex, a named colour, `transparent`, or `rgb()`, `hsl()`, `lab()`,
 * `lch()`, `oklab()` and `oklch()` in either syntax CSS allows. Anything else, such as
 * `color(display-p3 …)`, is `undefined`, and the callers keep the original string.
 */
export function parseColor(input: string): Color | undefined {
  const text = input.trim();
  if (text.startsWith('#')) return fromHex(text.slice(1));
  const lower = text.toLowerCase();
  if (lower === 'transparent') return { mode: 'rgb', r: 0, g: 0, b: 0, alpha: 0 };
  const name = namedColor(lower);
  if (name !== undefined) {
    return {
      mode: 'rgb',
      r: (name >> 16) / 255,
      g: ((name >> 8) & 0xff) / 255,
      b: (name & 0xff) / 255,
    };
  }
  const read = readFunction(text);
  if (!read) return undefined;
  const [first, second, third] = read.channels;
  const alpha = alphaOf(read.alpha);
  const angleOnlyAt = (index: number) =>
    read.channels.every((arg, at) => arg.kind !== 'angle' || at === index);
  switch (read.name) {
    case 'rgb':
    case 'rgba': {
      if (!angleOnlyAt(-1)) return undefined;
      const value = (arg: Arg) =>
        arg.kind === 'none' ? 0 : arg.kind === 'percent' ? arg.value / 100 : arg.value / 255;
      return withAlpha({ mode: 'rgb', r: value(first), g: value(second), b: value(third) }, alpha);
    }
    case 'hsl':
    case 'hsla': {
      if (!angleOnlyAt(0) || first.kind === 'percent') return undefined;
      const part = (arg: Arg) => (arg.kind === 'none' ? 0 : arg.value / 100);
      return hslToRgb(first.kind === 'none' ? 0 : first.value, part(second), part(third), alpha);
    }
    case 'oklch': {
      if (!angleOnlyAt(2) || third.kind === 'percent') return undefined;
      const l = clamp01(channel(first, 1) ?? 0);
      const c = Math.max(0, channel(second, 0.4) ?? 0);
      const h = third.kind === 'none' ? undefined : third.value;
      return withAlpha({ mode: 'oklch', l, c, ...(h === undefined ? null : { h }) }, alpha);
    }
    case 'oklab': {
      if (!angleOnlyAt(-1)) return undefined;
      const l = clamp01(channel(first, 1) ?? 0);
      return oklabToRgb(l, channel(second, 0.4) ?? 0, channel(third, 0.4) ?? 0, alpha);
    }
    case 'lab': {
      if (!angleOnlyAt(-1)) return undefined;
      const l = Math.min(100, Math.max(0, channel(first, 100) ?? 0));
      return labToRgb(l, channel(second, 125) ?? 0, channel(third, 125) ?? 0, alpha);
    }
    case 'lch': {
      if (!angleOnlyAt(2) || third.kind === 'percent') return undefined;
      const l = Math.min(100, Math.max(0, channel(first, 100) ?? 0));
      const [a, b] = polar(Math.max(0, channel(second, 150) ?? 0), channel(third, 1));
      return labToRgb(l, a, b, alpha);
    }
    default:
      return undefined;
  }
}

/** The colour in sRGB, unclamped, so one outside the gamut keeps its direction. */
function toRgb(color: Color): Rgb {
  if (color.mode === 'rgb') return color;
  const [a, b] = polar(color.c, color.h);
  return oklabToRgb(color.l, a, b, color.alpha);
}

/** The colour in OKLCH; an `oklch()` colour comes back as it was written. */
export function toOklch(color: Color): Oklch {
  if (color.mode === 'oklch') return color;
  const [r, g, b] = [color.r, color.g, color.b].map(toLinear) as [number, number, number];
  const L = Math.cbrt(0.412221469470763 * r + 0.5363325372617348 * g + 0.0514459932675022 * b);
  const M = Math.cbrt(0.2119034958178252 * r + 0.6806995506452344 * g + 0.1073969535369406 * b);
  const S = Math.cbrt(0.0883024591900564 * r + 0.2817188391361215 * g + 0.6299787016738222 * b);
  const l = 0.210454268309314 * L + 0.7936177747023054 * M - 0.0040720430116193 * S;
  const a = 1.9779985324311684 * L - 2.4285922420485799 * M + 0.450593709617411 * S;
  const bb = 0.0259040424655478 * L + 0.7827717124575296 * M - 0.8086757549230774 * S;
  const c = Math.sqrt(a * a + bb * bb);
  const h = c ? normalizeHue((Math.atan2(bb, a) * 180) / Math.PI) : undefined;
  return withAlpha({ mode: 'oklch', l, c, ...(h === undefined ? null : { h }) }, color.alpha);
}

const byte = (value: number) => Math.round(clamp01(value || 0) * 255);
const twoDecimals = (value: number) => Math.round(value * 100) / 100;

/** `#rrggbb`, each channel clipped to sRGB; the alpha is dropped. */
export function formatHex(color: Color): string {
  const { r, g, b } = toRgb(color);
  return '#' + ((1 << 24) | (byte(r) << 16) | (byte(g) << 8) | byte(b)).toString(16).slice(1);
}

/** `rgb(r, g, b)`, or `rgba(r, g, b, a)` when it is not opaque, clipped to sRGB. */
export function formatRgb(color: Color): string {
  const { r, g, b, alpha } = toRgb(color);
  const channels = `${byte(r)}, ${byte(g)}, ${byte(b)}`;
  return alpha === undefined || alpha === 1
    ? `rgb(${channels})`
    : `rgba(${channels}, ${twoDecimals(clamp01(alpha))})`;
}

/**
 * WCAG 2.x relative luminance of the colour as it is drawn: each channel clipped to sRGB,
 * as `formatHex` clips it, so a colour outside the gamut is measured as the screen shows it.
 * The alpha is ignored.
 */
function luminance(color: Color): number {
  const { r, g, b } = toRgb(color);
  const drawn = (c: number) => toLinear(clamp01(c || 0));
  return 0.2126 * drawn(r) + 0.7152 * drawn(g) + 0.0722 * drawn(b);
}

/** The WCAG 2.x contrast ratio between two colours, 1 to 21. */
export function contrastRatio(a: Color, b: Color): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** `top` laid over `bottom`, as it renders: CSS's normal blend, source over. */
export function blendOver(top: Color, bottom: Color): Rgb {
  const s = toRgb(top);
  const d = toRgb(bottom);
  const sa = s.alpha ?? 1;
  const da = d.alpha ?? 1;
  const alpha = sa + da * (1 - sa);
  const mix = (sc: number, dc: number) =>
    alpha === 0 ? 0 : clamp01((sa * sc + da * dc * (1 - sa)) / alpha);
  return withAlpha({ mode: 'rgb', r: mix(s.r, d.r), g: mix(s.g, d.g), b: mix(s.b, d.b) }, alpha);
}

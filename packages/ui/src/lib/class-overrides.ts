/**
 * A caller's `className` wins over the values a component sets inline from its tokens.
 *
 * Components set radius, height, padding, fill and type size as inline style from the
 * theme's tokens, and Uniwind applies inline style after `className`, so a caller's
 * `rounded-full` or `h-20` would lose silently. This drops each token property the
 * caller's own classes set, reading class names, not resolved styles.
 *
 * Only unprefixed classes count. A `web:` or `active:` class applies on one platform or
 * in one state, and dropping the token for it would leave the other cases with nothing;
 * those overrides go through `style`, which always comes last.
 */

type Style = Record<string, unknown>;

type Side = 'top' | 'bottom' | 'left' | 'right';
const SIDES: readonly Side[] = ['top', 'bottom', 'left', 'right'];

/** A padding class and the sides it sets; `ps-` and `pe-` name theirs logically. */
const PADDING_CLASSES: readonly (readonly [RegExp, readonly Side[], boolean?])[] = [
  [/^p-/, SIDES],
  [/^px-/, ['left', 'right']],
  [/^py-/, ['top', 'bottom']],
  [/^pt-/, ['top']],
  [/^pb-/, ['bottom']],
  [/^pl-/, ['left']],
  [/^pr-/, ['right']],
  [/^ps-/, ['left'], true],
  [/^pe-/, ['right'], true],
];

/** The longhands that set each side, start and end read as left and right. */
const SIDE_KEYS: Record<Side, readonly string[]> = {
  top: ['paddingTop'],
  bottom: ['paddingBottom'],
  left: ['paddingLeft', 'paddingStart'],
  right: ['paddingRight', 'paddingEnd'],
};

/** Each shorthand and the sides it covers, the most specific first. */
const PADDING_SHORTHANDS: readonly (readonly [string, readonly Side[]])[] = [
  ['paddingVertical', ['top', 'bottom']],
  ['paddingHorizontal', ['left', 'right']],
  ['padding', SIDES],
];

const RADIUS_SIZE = '(?:-(?:none|xs|sm|md|lg|xl|[2-4]xl|full|\\[[^\\]]+\\]|\\([^)]+\\)))?$';
const TL = ['borderTopLeftRadius', 'borderTopStartRadius'];
const TR = ['borderTopRightRadius', 'borderTopEndRadius'];
const BL = ['borderBottomLeftRadius', 'borderBottomStartRadius'];
const BR = ['borderBottomRightRadius', 'borderBottomEndRadius'];
const WIDTH_SIZE = '(?:-(?:\\d+|\\[\\d[^\\]]*\\]))?$';
const TOP_W = ['borderTopWidth'];
const BOTTOM_W = ['borderBottomWidth'];
const LEFT_W = ['borderLeftWidth', 'borderStartWidth'];
const RIGHT_W = ['borderRightWidth', 'borderEndWidth'];

/** First match wins, so the size rules for `text-` and `border-` precede the colour ones. */
const RULES: readonly (readonly [RegExp, readonly string[]])[] = [
  // A corner a component sets inline (a sheet's top corners) beats the caller's class for
  // that corner, so a radius class drops the corners it covers too. A sided class leaves
  // `borderRadius`: its own corners are more specific and already win over it.
  [new RegExp(`^rounded${RADIUS_SIZE}`), ['borderRadius', ...TL, ...TR, ...BL, ...BR]],
  [new RegExp(`^rounded-t${RADIUS_SIZE}`), [...TL, ...TR]],
  [new RegExp(`^rounded-b${RADIUS_SIZE}`), [...BL, ...BR]],
  [new RegExp(`^rounded-[ls]${RADIUS_SIZE}`), [...TL, ...BL]],
  [new RegExp(`^rounded-[re]${RADIUS_SIZE}`), [...TR, ...BR]],
  [new RegExp(`^rounded-(?:tl|ss)${RADIUS_SIZE}`), TL],
  [new RegExp(`^rounded-(?:tr|se)${RADIUS_SIZE}`), TR],
  [new RegExp(`^rounded-(?:bl|es)${RADIUS_SIZE}`), BL],
  [new RegExp(`^rounded-(?:br|ee)${RADIUS_SIZE}`), BR],
  [/^size-/, ['height', 'minHeight', 'width', 'minWidth']],
  [/^(?:min-)?h-/, ['height', 'minHeight']],
  [/^(?:min-)?w-/, ['width', 'minWidth']],
  [/^bg-/, ['backgroundColor']],
  // As with corners: a whole-border class drops the edges a component sets inline too.
  [
    new RegExp(`^border${WIDTH_SIZE}`),
    ['borderWidth', ...TOP_W, ...BOTTOM_W, ...LEFT_W, ...RIGHT_W],
  ],
  [new RegExp(`^border-x${WIDTH_SIZE}`), [...LEFT_W, ...RIGHT_W]],
  [new RegExp(`^border-y${WIDTH_SIZE}`), [...TOP_W, ...BOTTOM_W]],
  [new RegExp(`^border-t${WIDTH_SIZE}`), TOP_W],
  [new RegExp(`^border-b${WIDTH_SIZE}`), BOTTOM_W],
  [new RegExp(`^border-[ls]${WIDTH_SIZE}`), LEFT_W],
  [new RegExp(`^border-[re]${WIDTH_SIZE}`), RIGHT_W],
  [/^border-(?![xytblrse]-|(?:solid|dashed|dotted|none)$)/, ['borderColor']],
  [/^text-(?:xs|sm|base|lg|\d?xl|\[\d[^\]]*\])$/, ['fontSize']],
  [
    /^text-(?!(?:left|center|right|justify|start|end|ellipsis|clip|wrap|nowrap|balance|pretty)$)/,
    ['color'],
  ],
  [/^leading-/, ['lineHeight']],
  [/^tracking-/, ['letterSpacing']],
  [/^opacity-/, ['opacity']],
  [/^(?:grow(?:-|$)|flex-(?:\d|auto|initial|none|\[))/, ['flexGrow']],
];

interface Overrides {
  keys: Set<string>;
  /** The padding sides a class sets. */
  sides: Set<Side>;
  /** A side was set by `ps-` or `pe-`, so the sides kept are written logically too. */
  logical: boolean;
}

function overrides(className: string): Overrides {
  const found: Overrides = { keys: new Set(), sides: new Set(), logical: false };
  for (const raw of className.split(/\s+/)) {
    const cls = raw.replace(/^!/, '');
    if (!cls || cls.includes(':')) continue;
    const padding = PADDING_CLASSES.find(([pattern]) => pattern.test(cls));
    if (padding) {
      padding[1].forEach((side) => found.sides.add(side));
      if (padding[2]) found.logical = true;
      continue;
    }
    const rule = RULES.find(([pattern]) => pattern.test(cls));
    rule?.[1].forEach((key) => found.keys.add(key));
  }
  return found;
}

/**
 * Drops the padding a side class sets. A shorthand that covers that side goes too, since on
 * the web its inline value beats the class; the sides it covered that no class sets come
 * back as longhands, each from the most specific key the style gave it.
 */
function dropPadding(style: Style, { sides, logical }: Overrides): void {
  const kept = SIDES.filter((side) => !sides.has(side));
  const own = (side: Side) => SIDE_KEYS[side].some((key) => key in style);
  const restored: Style = {};
  for (const side of kept) {
    if (own(side)) continue;
    const from = PADDING_SHORTHANDS.find(([key, covers]) => key in style && covers.includes(side));
    // Only a shorthand that has to go is rewritten; one no class touches stays whole.
    if (!from || !from[1].some((covered) => sides.has(covered))) continue;
    const key = side === 'top' || side === 'bottom' || !logical ? 0 : 1;
    restored[SIDE_KEYS[side][key]!] = style[from[0]];
  }
  for (const [shorthand, covers] of PADDING_SHORTHANDS) {
    if (covers.some((side) => sides.has(side))) delete style[shorthand];
  }
  for (const side of sides) SIDE_KEYS[side].forEach((key) => delete style[key]);
  Object.assign(style, restored);
}

/** `style` without the properties `className` sets itself. */
export function withoutClassOverrides<T extends object | null | undefined>(
  style: T,
  className: string | undefined
): T {
  if (!style || !className) return style;
  const found = overrides(className);
  if (found.keys.size === 0 && found.sides.size === 0) return style;
  const kept: Style = {};
  for (const [key, value] of Object.entries(style)) {
    if (!found.keys.has(key)) kept[key] = value;
  }
  if (found.sides.size > 0) dropPadding(kept, found);
  return kept as T;
}

const OUTLINE_BORDER = new RegExp(`^border${WIDTH_SIZE}`);
const ZERO_BORDER = /^border-(?:0|\[0+(?:\.0+)?(?:px|rem)?\])$/;

/** Whether `className` sets a non-zero full border (not a single edge like `border-b`). */
export function hasOutlineBorderClass(className: string | undefined): boolean {
  if (!className) return false;
  return className.split(/\s+/).some((raw) => {
    const cls = raw.replace(/^!/, '');
    return !cls.includes(':') && OUTLINE_BORDER.test(cls) && !ZERO_BORDER.test(cls);
  });
}

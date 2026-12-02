/**
 * A caller's `className` wins over the values a component sets inline from its tokens.
 *
 * Components set radius, height, padding, fill and type size as inline style computed
 * from the theme's tokens, and Uniwind applies inline style after `className`. So a
 * caller's `rounded-full`, `h-20`, `bg-lime` or `text-[17px]` lost to the token with no
 * error: a design's pill chips came out as the theme's rounded rectangles. This drops each
 * token property the caller's own classes already set, so the class applies.
 *
 * Only unprefixed classes count. A `web:` or `active:` class applies on one platform or
 * in one state, and dropping the token for it would leave the other cases with nothing;
 * those overrides go through `style`, which always comes last.
 *
 * It reads class names, not styles: there is no runtime class resolution here.
 */

type Style = Record<string, unknown>;

const ALL_PADDING = [
  'padding',
  'paddingHorizontal',
  'paddingVertical',
  'paddingTop',
  'paddingBottom',
  'paddingLeft',
  'paddingRight',
  'paddingStart',
  'paddingEnd',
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
  [/^p-/, ALL_PADDING],
  [/^px-/, ['paddingHorizontal', 'paddingLeft', 'paddingRight', 'paddingStart', 'paddingEnd']],
  [/^py-/, ['paddingVertical', 'paddingTop', 'paddingBottom']],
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

function overriddenKeys(className: string): Set<string> {
  const keys = new Set<string>();
  for (const raw of className.split(/\s+/)) {
    const cls = raw.replace(/^!/, '');
    if (!cls || cls.includes(':')) continue;
    const rule = RULES.find(([pattern]) => pattern.test(cls));
    rule?.[1].forEach((key) => keys.add(key));
  }
  return keys;
}

/** `style` without the properties `className` sets itself. */
export function withoutClassOverrides<T extends object | null | undefined>(
  style: T,
  className: string | undefined
): T {
  if (!style || !className) return style;
  const keys = overriddenKeys(className);
  if (keys.size === 0) return style;
  const kept: Style = {};
  for (const [key, value] of Object.entries(style)) {
    if (!keys.has(key)) kept[key] = value;
  }
  return kept as T;
}

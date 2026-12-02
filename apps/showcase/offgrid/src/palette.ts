/**
 * OFFGRID's palette, for the places a class cannot reach (animated styles, borders set from
 * layout). `bun run theme` builds the theme from them for WhileUI's parts and writes each
 * as a class too (bg-asphalt, text-chalk); screens use these names, never a raw value.
 */
export const C = {
  asphalt: '#111110',
  concrete: '#262624',
  /** The VOID colourway's own black, a step lighter than the page. */
  void: '#2A2A28',
  chalk: '#ECEAE3',
  silver: '#A7AAAE',
  /** The hairline between rows and panels. */
  rule: '#8A8A85',
  signal: '#FF4D00',
  gridline: '#2E2E2B',
};

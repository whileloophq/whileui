/**
 * The geometry every chart shares, without React or SVG, so it is tested directly.
 */

export interface Extent {
  min: number;
  max: number;
}

/** The smallest and largest value, widened to include zero when `includeZero` is set. */
export function extentOf(values: readonly number[], includeZero = false): Extent {
  const finite = values.filter(Number.isFinite);
  if (finite.length === 0) return { min: 0, max: 1 };
  let min = Math.min(...finite);
  let max = Math.max(...finite);
  if (includeZero) {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
  }
  // A flat line still needs a height to sit in.
  if (min === max) return { min: min - 1, max: max + 1 };
  return { min, max };
}

/** Maps a value in `domain` to a position in `range`, linearly. */
export function linearScale(domain: Extent, range: readonly [number, number]) {
  const span = domain.max - domain.min;
  return (value: number) => range[0] + ((value - domain.min) / span) * (range[1] - range[0]);
}

/**
 * A bar from the `baseline` to `end`, both in pixels, grown by `progress` from 0 to 1. It
 * rises for a value above zero and hangs below the baseline for one under it.
 */
export function barSpan(baseline: number, end: number, progress: number) {
  'worklet';
  const length = (end - baseline) * progress;
  return { y: Math.min(baseline, baseline + length), height: Math.abs(length) };
}

/** The x positions of `count` evenly spaced points across `width`, ends included. */
export function spread(count: number, width: number): number[] {
  if (count <= 1) return [width / 2];
  return Array.from({ length: count }, (_, i) => (i / (count - 1)) * width);
}

export type Point = readonly [x: number, y: number];

/** A straight polyline through the points. */
export function linePath(points: readonly Point[]): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)},${round(y)}`).join(' ');
}

/**
 * A smooth curve through the points that never overshoots them (monotone cubic,
 * Fritsch and Carlson): a dip in the data is a dip in the curve, not an invented peak.
 */
export function smoothPath(points: readonly Point[]): string {
  const n = points.length;
  if (n < 3) return linePath(points);
  const dx = points.slice(1).map(([x], i) => x - points[i]![0]);
  const slopes = points.slice(1).map(([, y], i) => (y - points[i]![1]) / (dx[i] || 1));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0]!;
    if (i === n - 1) return slopes[n - 2]!;
    const [a, b] = [slopes[i - 1]!, slopes[i]!];
    return a * b <= 0 ? 0 : (a + b) / 2;
  });
  // Limit the tangents so a segment cannot bulge past its own end points.
  for (let i = 0; i < n - 1; i++) {
    const slope = slopes[i]!;
    if (slope === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const alpha = tangents[i]! / slope;
    const beta = tangents[i + 1]! / slope;
    const length = alpha * alpha + beta * beta;
    if (length > 9) {
      const tau = 3 / Math.sqrt(length);
      tangents[i] = tau * alpha * slope;
      tangents[i + 1] = tau * beta * slope;
    }
  }
  let d = `M${round(points[0]![0])},${round(points[0]![1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i]!;
    const [x1, y1] = points[i + 1]!;
    const h = dx[i]! / 3;
    d += ` C${round(x0 + h)},${round(y0 + tangents[i]! * h)} ${round(x1 - h)},${round(
      y1 - tangents[i + 1]! * h
    )} ${round(x1)},${round(y1)}`;
  }
  return d;
}

/** The line path closed down to `baseline`, for an area fill under it. */
export function closeToBaseline(path: string, points: readonly Point[], baseline: number): string {
  if (points.length === 0) return '';
  const last = points[points.length - 1]!;
  const first = points[0]!;
  return `${path} L${round(last[0])},${round(baseline)} L${round(first[0])},${round(baseline)} Z`;
}

/** An arc of a ring from `start` to `end`, in fractions of a turn from twelve o'clock. */
export function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const sweep = Math.min(end - start, 0.9999);
  const point = (turn: number) => {
    const angle = turn * Math.PI * 2 - Math.PI / 2;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
  };
  const [x0, y0] = point(start);
  const [x1, y1] = point(start + sweep);
  const large = sweep > 0.5 ? 1 : 0;
  return `M${round(x0)},${round(y0)} A${round(r)},${round(r)} 0 ${large} 1 ${round(x1)},${round(y1)}`;
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

/** A part's share of a whole: a value that is not above zero has none. */
export function share(value: number): number {
  return value > 0 ? value : 0;
}

/** One donut segment along the ring: where its stroke starts, how long, and its ends. */
export interface DonutArc {
  /** Distance from twelve o'clock, along the ring, in points. */
  start: number;
  length: number;
  /** Round ends; a segment too short to hold them gets square ones. */
  round: boolean;
}

/**
 * Lays segments round a ring so that each one, ends included, covers exactly its share less
 * the gap. A round end reaches half the thickness past the stroke, so a round segment's
 * stroke is shortened by the thickness. One shorter than the thickness cannot hold two
 * round ends: drawn round, it became a dot wider than its share that crowded its
 * neighbours. It gets square ends at its true length instead, and a sliver smaller than the
 * gap still shows as a hairline. A part of zero or less is not drawn.
 */
export function donutArcs(
  values: readonly number[],
  circumference: number,
  thickness: number,
  gap: number
): DonutArc[] {
  const total = values.reduce((sum, value) => sum + share(value), 0) || 1;
  let before = 0;
  return values.map((value) => {
    const full = (share(value) / total) * circumference;
    const at = before;
    before += full;
    // Nothing of the whole: no stroke at all, where a hairline would claim a share.
    if (full === 0) return { start: at, length: 0, round: false };
    if (full - gap - thickness >= 1) {
      return { start: at + (gap + thickness) / 2, length: full - gap - thickness, round: true };
    }
    const gapHere = Math.min(gap, full / 2);
    return { start: at + gapHere / 2, length: Math.max(1, full - gapHere), round: false };
  });
}

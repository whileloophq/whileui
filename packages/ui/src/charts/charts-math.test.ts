import { seriesPalette } from './palette';
import {
  arcPath,
  barSpan,
  donutArcs,
  extentOf,
  linearScale,
  smoothPath,
  spread,
  type Point,
} from './scale';
import { partsSummary, seriesSummary } from './summary';

/** Samples a cubic path's y values, to check where the curve actually goes. */
function sampleY(path: string): number[] {
  const numbers = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
  const ys: number[] = [numbers[1]!];
  for (let i = 2; i + 5 < numbers.length + 1; i += 6) {
    const [, y0] = [numbers[i - 2]!, numbers[i - 1]!];
    const [c1y, c2y, y1] = [numbers[i + 1]!, numbers[i + 3]!, numbers[i + 5]!];
    for (let t = 0; t <= 1; t += 0.1) {
      const mt = 1 - t;
      ys.push(mt ** 3 * y0 + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t ** 3 * y1);
    }
  }
  return ys;
}

describe('chart scales', () => {
  it('gives a flat series a height to sit in', () => {
    expect(extentOf([5, 5, 5])).toEqual({ min: 4, max: 6 });
  });

  it('can include zero, so bars grow from a real baseline', () => {
    expect(extentOf([20, 40], true)).toEqual({ min: 0, max: 40 });
  });

  it('maps values to pixels, top being high', () => {
    const y = linearScale({ min: 0, max: 100 }, [100, 0]);
    expect(y(0)).toBe(100);
    expect(y(100)).toBe(0);
    expect(y(25)).toBe(75);
  });

  it('spreads points from edge to edge', () => {
    expect(spread(3, 200)).toEqual([0, 100, 200]);
  });

  it('draws a smooth curve that never overshoots the data', () => {
    const points: Point[] = [
      [0, 50],
      [10, 10],
      [20, 10],
      [30, 90],
      [40, 60],
    ];
    const ys = sampleY(smoothPath(points));
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(10 - 0.01);
    expect(Math.max(...ys)).toBeLessThanOrEqual(90 + 0.01);
  });

  it('draws arcs from twelve o’clock, clockwise', () => {
    // A quarter turn on a ring of radius 10 at (10,10) ends at three o'clock.
    expect(arcPath(10, 10, 10, 0, 0.25)).toBe('M10,0 A10,10 0 0 1 20,10');
  });
});

describe('bars', () => {
  // A negative value stretched the scale below zero and drew no bar at all.
  it('hang a negative value below the baseline, as far as its size', () => {
    const y = linearScale(extentOf([30, -10], true), [100, 0]);
    const baseline = y(0);
    expect(barSpan(baseline, y(30), 1)).toEqual({ y: 0, height: 75 });
    expect(barSpan(baseline, y(-10), 1)).toEqual({ y: 75, height: 25 });
    // Growing, each starts at the baseline.
    expect(barSpan(baseline, y(-10), 0.5)).toEqual({ y: 75, height: 12.5 });
    expect(barSpan(baseline, y(30), 0)).toEqual({ y: 75, height: 0 });
  });
});

describe('donut arcs', () => {
  // A part of zero or less was drawn as a one-point tick, and with every part at zero the
  // ticks stacked at twelve o'clock while the label said there was no data.
  it('draws nothing for a part of zero or less', () => {
    const arcs = donutArcs([0, 50, -20, 50], 600, 20, 4);
    expect(arcs[0]!.length).toBe(0);
    expect(arcs[2]!.length).toBe(0);
    expect(arcs[1]!.length).toBeGreaterThan(0);
    expect(arcs[3]!.start).toBeGreaterThanOrEqual(300);
    expect(donutArcs([0, 0], 600, 20, 4).map((arc) => arc.length)).toEqual([0, 0]);
  });

  it('keeps round ends where they fit and never lets a segment outgrow its share', () => {
    const circumference = 600;
    const thickness = 20;
    const gap = 4;
    const values = [2300, 60, 300];
    const arcs = donutArcs(values, circumference, thickness, gap);
    expect(arcs.map((arc) => arc.round)).toEqual([true, false, true]);

    // Ends included, each arc stays inside its own share of the ring.
    const total = values.reduce((sum, value) => sum + value, 0);
    let before = 0;
    arcs.forEach((arc, i) => {
      const share = (values[i]! / total) * circumference;
      const reach = arc.round ? thickness / 2 : 0;
      expect(arc.start - reach).toBeGreaterThanOrEqual(before);
      expect(arc.start + arc.length + reach).toBeLessThanOrEqual(before + share + 1e-9);
      before += share;
    });
  });
});

describe('chart summaries', () => {
  it('says the count, the high, the low and how it ends', () => {
    expect(
      seriesSummary('Line chart', [
        { label: 'Jan', value: 1200 },
        { label: 'Feb', value: 900 },
        { label: 'Mar', value: 1500 },
      ])
    ).toBe('Line chart, 3 values, highest 1,500 at Mar, lowest 900 at Feb, from 1,200 to 1,500.');
  });

  it('lists parts largest first with their share', () => {
    expect(
      partsSummary([
        { label: 'Rent', value: 1500 },
        { label: 'Food', value: 500 },
      ])
    ).toBe('Donut chart, 2 parts totalling 2,000: Rent 1,500, 75%; Food 500, 25%.');
  });

  // A negative part was read aloud with a negative share.
  it('reads only the parts that are drawn', () => {
    expect(
      partsSummary([
        { label: 'Rent', value: 1500 },
        { label: 'Refund', value: -200 },
        { label: 'Fees', value: 0 },
      ])
    ).toBe('Donut chart, 1 part totalling 1,500: Rent 1,500, 100%.');
    expect(partsSummary([{ label: 'Rent', value: 0 }])).toBe('Donut chart, no data.');
  });
});

describe('series palette', () => {
  it('starts with the brand colour and keeps the others distinct', () => {
    const palette = seriesPalette('#3338D6', 5);
    expect(palette[0]).toBe('#3338D6');
    expect(new Set(palette).size).toBe(5);
  });
});

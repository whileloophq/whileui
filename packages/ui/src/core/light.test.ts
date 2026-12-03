import { lightOnEdge, shadowOffset } from './light';

describe('the light', () => {
  it('lights only the top edge from above, the default', () => {
    expect(lightOnEdge(0, 'top')).toBe(1);
    expect(lightOnEdge(0, 'right')).toBe(0);
    expect(lightOnEdge(0, 'bottom')).toBe(0);
    expect(lightOnEdge(0, 'left')).toBe(0);
  });

  it('shares the light between the two edges it falls between', () => {
    expect(lightOnEdge(315, 'top')).toBeCloseTo(0.71, 2);
    expect(lightOnEdge(315, 'left')).toBeCloseTo(0.71, 2);
    expect(lightOnEdge(315, 'right')).toBe(0);
    expect(lightOnEdge(315, 'bottom')).toBe(0);
  });

  it('casts a shadow straight away from the light', () => {
    expect(shadowOffset(0, 8)).toEqual({ x: 0, y: 8 });
    expect(shadowOffset(90, 8)).toEqual({ x: -8, y: 0 });
    expect(shadowOffset(180, 8)).toEqual({ x: 0, y: -8 });
    // Away from a light at the top left is down and to the right.
    const fromTopLeft = shadowOffset(315, 8);
    expect(fromTopLeft.x).toBeCloseTo(5.66, 2);
    expect(fromTopLeft.y).toBeCloseTo(5.66, 2);
  });

  it('never hands a style negative zero', () => {
    expect(Object.is(shadowOffset(0, 8).x, -0)).toBe(false);
    expect(Object.is(lightOnEdge(90, 'top'), -0)).toBe(false);
  });
});

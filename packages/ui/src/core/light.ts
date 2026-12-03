// One light for the whole interface, set by the `lightAngle` visual token: where it comes
// from, in degrees clockwise from the top (0 above, 90 from the right). Shadows fall away
// from it and a frosted surface's lit edges face it, so the two always agree.

export type Edge = 'top' | 'right' | 'bottom' | 'left';

const EDGE_ANGLE: Record<Edge, number> = { top: 0, right: 90, bottom: 180, left: 270 };

const radians = (degrees: number) => (degrees * Math.PI) / 180;

// Two places are enough for a style, and `+ 0` turns -0 into 0.
const round = (value: number) => Math.round(value * 100) / 100 + 0;

/** How directly an edge faces the light: 1 head on, 0 side-on or turned away. */
export function lightOnEdge(lightAngle: number, edge: Edge): number {
  return round(Math.max(0, Math.cos(radians(lightAngle - EDGE_ANGLE[edge]))));
}

/** Where a shadow `distance` long falls for a light at `lightAngle`: straight away from it. */
export function shadowOffset(lightAngle: number, distance: number): { x: number; y: number } {
  const angle = radians(lightAngle);
  return { x: round(-Math.sin(angle) * distance), y: round(Math.cos(angle) * distance) };
}

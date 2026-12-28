import { createFootprint, getOutlines } from './footprints';
import { Lamp } from './lamp';
import { add, len, mix, range, sub, V } from './vector';

/** Side of the outline, all methods go from the start (0) to the end (1) of that side */
export type OutlineSide = {
  from: V;
  to: V;
  tangents: [V, V];
  offset: (t: number) => V; // from the straight side to the smooth curve
  offsetSlope: (t: number) => V;
  normal: (t: number) => V; // outwards, neighbouring sides have the same one in their shared corner
  normalSlope: V;
};

const POINTS_PER_SIDE = 12;
/** Largest bulge as a part of the height of a storey */
export const BULGE = 0.15;

const unit = (a: V): V => a.map((x) => x / (len(a) || 1));

/** Curve through both corners with the given directions, for equal turns this is as good as an arc */
export const createOutlineSide = (from: V, to: V, tangents: [V, V]): OutlineSide => {
  const side = sub(to, from);
  const [a, b] = tangents.map((tangent) => {
    const cos = (tangent[0] * side[0] + tangent[1] * side[1]) / len(side);
    return tangent.map((x) => (x * 2 * len(side)) / (3 * (1 + Math.max(cos, 0.1))));
  });
  const [low, high] = [a, sub(side, b)]; // control points, relative to the start
  const [normalFrom, normalTo] = tangents.map(([x, y]) => [y, -x]);
  return {
    from,
    to,
    tangents,
    offset: (t) => side.map((x, i) => 3 * t * (1 - t) ** 2 * low[i] + 3 * t ** 2 * (1 - t) * high[i] + (t ** 3 - t) * x),
    offsetSlope: (t) => side.map((x, i) => 3 * (1 - t) ** 2 * low[i] + 6 * t * (1 - t) * (high[i] - low[i]) + 3 * t ** 2 * (x - high[i]) - x),
    normal: (t) => mix(normalFrom, normalTo, t),
    normalSlope: sub(normalTo, normalFrom),
  };
};

export const createOutlineSides = (outline: V[]): OutlineSide[] => {
  const n = outline.length;
  const directions = outline.map((p, i) => unit(sub(outline[(i + 1) % n], p)));
  const tangents = directions.map((direction, i) => unit(add(directions[(i + n - 1) % n], direction)));
  return outline.map((p, i) => createOutlineSide(p, outline[(i + 1) % n], [tangents[i], tangents[(i + 1) % n]]));
};

/** The outline of the lamp in plan with its smoothing, as far out as a bulge gets when that is asked for */
export const createSmoothOutline = (lamp: Lamp, outwards = 0): V[] => {
  const [outline] = getOutlines(createFootprint(lamp).cells);
  const around = lamp.smoothing?.around ?? 0;
  if (!around && !outwards) return outline;
  return createOutlineSides(outline).flatMap(({ from, to, offset, normal }) =>
    range(POINTS_PER_SIDE).map((i) => {
      const t = i / POINTS_PER_SIDE;
      const [curve, out] = [offset(t), normal(t)];
      return mix(from, to, t).map((x, axis) => x + curve[axis] * around + out[axis] * outwards);
    })
  );
};

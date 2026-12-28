import type { Triangle } from './lampMesh';
import { mix, V } from './vector';

const TOLERANCE = 1e-3;

/** Cuts a polygon at a height into the part below and the part above */
const cut = (polygon: V[], height: number): [V[], V[]] => {
  const [below, above]: [V[], V[]] = [[], []];
  polygon.forEach((p, i) => {
    const next = polygon[(i + 1) % polygon.length];
    const [side, nextSide] = [p, next].map(([, , z]) => (Math.abs(z - height) < TOLERANCE ? 0 : Math.sign(z - height)));
    if (side <= 0) below.push(p);
    if (side >= 0) above.push(p);
    if (side * nextSide < 0) {
      // always from low to high, so both triangles along an edge get the very same point
      const [low, high] = side < 0 ? [p, next] : [next, p];
      const point = mix(low, high, (height - low[2]) / (high[2] - low[2]));
      below.push(point);
      above.push(point);
    }
  });
  return [below, above];
};

/** Splits triangles so none is higher than the step. A closed mesh stays closed, because the cuts only depend on the edges */
export const splitByHeight = (triangles: Triangle[], step: number): Triangle[] =>
  triangles.flatMap((triangle) => {
    const heights = triangle.map((p) => p[2]);
    const [first, last] = [Math.floor(Math.min(...heights) / step) + 1, Math.ceil(Math.max(...heights) / step) - 1];
    const pieces: Triangle[] = [];
    const add = (polygon: V[]) => polygon.slice(2).forEach((p, i) => pieces.push([polygon[0], polygon[i + 1], p]));

    let rest: V[] = triangle;
    for (let i = first; i <= last; i++) {
      const [below, above] = cut(rest, i * step);
      add(below);
      rest = above;
    }
    add(rest);
    return pieces;
  });

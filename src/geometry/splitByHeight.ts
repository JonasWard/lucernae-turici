import type { Triangle } from './lampMesh';
import { V } from './vector';

const TOLERANCE = 1e-3;

const getSide = (p: V, height: number) => (p[2] > height + TOLERANCE ? 1 : p[2] < height - TOLERANCE ? -1 : 0);

/** Cuts a polygon at a height into the part below and the part above */
const cut = (polygon: V[], height: number): [V[], V[]] => {
  const [below, above]: [V[], V[]] = [[], []];
  for (let i = 0; i < polygon.length; i++) {
    const [p, next] = [polygon[i], polygon[(i + 1) % polygon.length]];
    const [side, nextSide] = [getSide(p, height), getSide(next, height)];
    if (side <= 0) below.push(p);
    if (side >= 0) above.push(p);
    if (side * nextSide < 0) {
      // always from low to high, so both triangles along an edge get the very same point
      const [low, high] = side < 0 ? [p, next] : [next, p];
      const t = (height - low[2]) / (high[2] - low[2]);
      const point = [low[0] + (high[0] - low[0]) * t, low[1] + (high[1] - low[1]) * t, height];
      below.push(point);
      above.push(point);
    }
  }
  return [below, above];
};

/** Splits triangles so none is higher than the step. A closed mesh stays closed, because the cuts only depend on the edges */
export const splitByHeight = (triangles: Triangle[], step: number): Triangle[] => {
  const pieces: Triangle[] = [];
  const add = (polygon: V[]) => {
    for (let i = 2; i < polygon.length; i++) pieces.push([polygon[0], polygon[i - 1], polygon[i]]);
  };

  for (const triangle of triangles) {
    const [a, b, c] = [triangle[0][2], triangle[1][2], triangle[2][2]];
    const last = Math.ceil(Math.max(a, b, c) / step) - 1;
    let rest: V[] = triangle;
    for (let i = Math.floor(Math.min(a, b, c) / step) + 1; i <= last; i++) {
      const [below, above] = cut(rest, i * step);
      add(below);
      rest = above;
    }
    add(rest);
  }
  return pieces;
};

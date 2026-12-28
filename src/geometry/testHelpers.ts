import { Triangle } from './lampMesh';
import { len, range, sub, V } from './vector';

/** Every edge of a closed mesh is used exactly once in both directions */
export const countProblems = (triangles: Triangle[]) => {
  const ids = new Map<string, number>();
  const edges = new Map<number, number>();
  const toEdge = (from: number, to: number) => from * 2 ** 26 + to;
  let [open, shared, degenerate, invalid] = [0, 0, 0, 0];

  triangles.forEach((triangle) => {
    if (!triangle.flat().every(isFinite)) invalid++;
    // the offset keeps round numbers away from the point where rounding flips
    const [a, b, c] = triangle.map(([x, y, z]) => {
      const key = `${Math.round(x * 1e4 + 0.27)},${Math.round(y * 1e4 + 0.27)},${Math.round(z * 1e4 + 0.27)}`;
      if (!ids.has(key)) ids.set(key, ids.size);
      return ids.get(key) as number;
    });
    if (a === b || b === c || c === a) degenerate++;
    [toEdge(a, b), toEdge(b, c), toEdge(c, a)].forEach((edge) => edges.set(edge, (edges.get(edge) ?? 0) + 1));
  });
  edges.forEach((count, edge) => {
    if (count !== edges.get(toEdge(edge % 2 ** 26, Math.floor(edge / 2 ** 26)))) open++;
    if (count > 1) shared++;
  });
  return { open, shared, degenerate, invalid };
};

/** The same for a mesh with rounded numbers: points that are this close count as one */
const TOLERANCE = 5e-4;

/** The number of every point, equal for points at the same place */
export const weld = (positions: Float32Array): number[] => {
  const size = TOLERANCE * 20;
  const found = new Map<string, number[]>();
  return [...Array(positions.length / 3).keys()].map((i) => {
    const p = positions.subarray(i * 3, i * 3 + 3);
    const isClose = (j: number) => [0, 1, 2].every((axis) => Math.abs(positions[j * 3 + axis] - p[axis]) < TOLERANCE);
    // only next to the side of a box there can be something close in the next one
    const [xs, ys, zs] = [...p].map((x) => [...new Set([Math.floor((x - TOLERANCE) / size), Math.floor((x + TOLERANCE) / size)])]);
    for (const x of xs) for (const y of ys) for (const z of zs) for (const j of found.get(`${x},${y},${z}`) ?? []) if (isClose(j)) return j;
    const key = [...p].map((x) => Math.floor(x / size)).join();
    found.set(key, [...(found.get(key) ?? []), i]);
    return i;
  });
};

export const countOpenEdges = ({ positions, indices }: { positions: Float32Array; indices: Uint32Array }): number => {
  const ids = weld(positions);
  const edges = new Map<string, number>();
  for (let i = 0; i < indices.length; i += 3) {
    const triangle = [0, 1, 2].map((j) => ids[indices[i + j]]);
    if (new Set(triangle).size < 3) continue;
    triangle.forEach((a, j) => {
      const b = triangle[(j + 1) % 3];
      edges.set(`${a} ${b}`, (edges.get(`${a} ${b}`) ?? 0) + 1);
      edges.set(`${b} ${a}`, (edges.get(`${b} ${a}`) ?? 0) - 1);
    });
  }
  return [...edges.values()].filter((count) => count !== 0).length;
};

export const toTriangles = ({ positions, indices }: { positions: Float32Array; indices: Uint32Array }): Triangle[] =>
  [...Array(indices.length / 3).keys()].map((i) => [0, 1, 2].map((j) => [...positions.subarray(indices[i * 3 + j] * 3, indices[i * 3 + j] * 3 + 3)]) as Triangle);

const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** How far a line goes through a triangle, 0 when it doesn't or only touches it */
const getPassedDepth = (from: V, to: V, [a, b, c]: Triangle): number => {
  const [direction, sideA, sideB] = [sub(to, from), sub(b, a), sub(c, a)];
  const normal = cross(sideA, sideB);
  const determinant = -dot(direction, normal);
  if (Math.abs(determinant) < 1e-7) return 0;
  const start = sub(from, a);
  const moment = cross(start, direction);
  const [t, u, v] = [dot(start, normal), dot(sideB, moment), -dot(sideA, moment)].map((x) => x / determinant);
  if (t < 0.01 || t > 0.99 || u < 0.01 || v < 0.01 || u + v > 0.99) return 0;
  return (Math.min(t, 1 - t) * Math.abs(determinant)) / len(normal);
};

const BOX_SIZE = 5;
// with fewer points than an exported file round surfaces overlap a tiny bit
const MINIMUM_DEPTH = 0.1;

/** Compares all the triangles that are close to each other, exact but slow */
export const hasCrossingWalls = (mesh: { positions: Float32Array; indices: Uint32Array }): boolean => {
  const ids = weld(mesh.positions);
  const triangles = toTriangles(mesh).map((points, i) => ({ points, corners: [0, 1, 2].map((j) => ids[mesh.indices[i * 3 + j]]) }));
  const boxes = new Map<string, typeof triangles>();
  triangles.forEach((triangle) => {
    const [xs, ys, zs] = [0, 1, 2].map((axis) => {
      const values = triangle.points.map((p) => Math.floor(p[axis] / BOX_SIZE));
      const low = Math.min(...values);
      return range(Math.max(...values) - low + 1).map((i) => low + i);
    });
    for (const x of xs) for (const y of ys) for (const z of zs) boxes.set(`${x},${y},${z}`, [...(boxes.get(`${x},${y},${z}`) ?? []), triangle]);
  });
  return [...boxes.values()].some((box) =>
    box.some(({ points, corners }) =>
      box.some((other) => !other.corners.some((corner) => corners.includes(corner)) && points.some((p, i) => getPassedDepth(p, points[(i + 1) % 3], other.points) > MINIMUM_DEPTH))
    )
  );
};

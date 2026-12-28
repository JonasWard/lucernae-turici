import { Triangle } from './lampMesh';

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

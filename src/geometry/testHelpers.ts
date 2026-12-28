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

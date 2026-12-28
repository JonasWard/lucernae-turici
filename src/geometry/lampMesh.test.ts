import { expect, test } from 'bun:test';
import { parserObjects } from '../geometryGeneration/versions/parserObjects';
import { parseUrlMethod } from '../urlAsState/objectmap/versionReading';
import fixtures from './fixtures.json';
import { getLampFrom } from './fromLegacyData';
import { createLampMesh, Triangle } from './lampMesh';
import { len, sub } from './vector';

const readLink = (link: string) => getLampFrom(parseUrlMethod(link, parserObjects));

const measure = (triangles: Triangle[]) => {
  let [area, volume, radius, height] = [0, 0, 0, 0];
  triangles.forEach(([a, b, c]) => {
    const [u, w] = [sub(b, a), sub(c, a)];
    const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    area += len(normal) / 2;
    volume += (a[0] * normal[0] + a[1] * normal[1] + a[2] * normal[2]) / 6;
    radius = Math.max(radius, ...[a, b, c].map(([x, y]) => Math.hypot(x, y)));
    height = Math.max(height, a[2], b[2], c[2]);
  });
  return [area, volume, radius, height];
};

/** Every edge of a closed mesh is used exactly once in both directions */
const countProblems = (triangles: Triangle[]) => {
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

test('lamps of existing links keep their shape', () => {
  const different = (fixtures as (string | number)[][]).filter(([link, , area, volume, , radius, height]) => {
    const triangles = createLampMesh(readLink(link as string));
    const expected = [area, volume, radius, height] as number[];
    return measure(triangles).some((x, i) => Math.abs(x - expected[i]) > 0.02 + Math.abs(x) * 0.004);
  });
  expect(different).toEqual([]);
});

test('lamps are closed', () => {
  const broken = (fixtures as (string | number)[][])
    .filter(([, count]) => (count as number) < 20000) // the larger ones only repeat more of the same
    .map(([link]) => ({ link, ...countProblems(createLampMesh(readLink(link as string), 2)) }))
    .filter(({ open, invalid }) => open || invalid);
  expect(broken).toEqual([]);
});

import { expect, test } from 'bun:test';
import { parserObjects } from '../geometryGeneration/versions/parserObjects';
import { parseUrlMethod } from '../urlAsState/objectmap/versionReading';
import fixtures from './fixtures.json';
import { getLampFrom } from './fromLegacyData';
import { createLampMesh, Triangle } from './lampMesh';
import { len, mean, sub } from './vector';

const readLink = (link: string) => getLampFrom(parseUrlMethod(link, parserObjects));

const measure = (triangles: Triangle[]) => {
  let [area, volume, spread, radius, height] = [0, 0, 0, 0, 0];
  triangles.forEach(([a, b, c]) => {
    const [u, w] = [sub(b, a), sub(c, a)];
    const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    area += len(normal) / 2;
    volume += (a[0] * normal[0] + a[1] * normal[1] + a[2] * normal[2]) / 6;
    spread += (len(normal) / 2) * len(mean([a, b, c]));
    radius = Math.max(radius, ...[a, b, c].map(([x, y]) => Math.hypot(x, y)));
    height = Math.max(height, a[2], b[2], c[2]);
  });
  return [area, volume, spread / area, radius, height];
};

test('lamps of existing links keep their shape', () => {
  const different = (fixtures as (string | number)[][]).filter(([link, count, ...expected]) => {
    const triangles = createLampMesh(readLink(link as string));
    return triangles.length !== count || measure(triangles).some((x, i) => Math.abs(x - (expected[i] as number)) > 0.02 + Math.abs(x) * 0.004);
  });
  expect(different).toEqual([]);
});

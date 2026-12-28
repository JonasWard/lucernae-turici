import { expect, setDefaultTimeout, test } from 'bun:test';
import { getDefaultLamp, readLink, upgradeLamp } from '../state/lampSchema';
import { createBaseMesh } from './baseMesh';
import fixtures from './fixtures.json';
import { createFootprint } from './footprints';
import { Lamp } from './lamp';
import { getWarnings } from './getWarnings';
import { createLampMesh, getVolume, Triangle } from './lampMesh';
import { createShadeMesh, createShadeRings } from './shadeMesh';
import { createDeformation, getFloors } from './shape';
import { len, range, sub, V } from './vector';

// the fixtures take a few seconds, more on a busy machine
setDefaultTimeout(30000);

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
    const triangles = createLampMesh(readLink(link as string).lamp);
    const expected = [area, volume, radius, height] as number[];
    return measure(triangles).some((x, i) => Math.abs(x - expected[i]) > 0.02 + Math.abs(x) * 0.004);
  });
  expect(different).toEqual([]);
});

test('lamps are closed', () => {
  const broken = (fixtures as (string | number)[][])
    .filter(([, count]) => (count as number) < 20000) // the larger ones only repeat more of the same
    .map(([link]) => ({ link, ...countProblems(createLampMesh(readLink(link as string).lamp, 2)) }))
    .filter(({ open, invalid }) => open || invalid);
  expect(broken).toEqual([]);
});

const lamp: Lamp = {
  version: 1,
  extrusion: { type: 'arc', radiusTop: 0.35, insetTop: 0.25, insetBottom: 0.25, insetSides: 0.25 },
  footprint: { type: 'square', size: 50 },
  heights: { totalHeight: 150, storyCount: 5, method: { type: 'none' } },
  base: { sideHeight: 20, sideInnerRadius: 5 },
};
const none = { type: 'none' } as const;
const incremental = { type: 'incremental', total: 5, angle: 2 } as const;
const wave = { type: 'sin', min: 0.5, max: 2, period: 100, phaseShift: 0.1 } as const;
const cylinder = { type: 'cylinder', bufferInside: 2, radius0: 12, radius1: 12, radius2: 12, bufferOutside: 2, segments: 8 } as const;
const malculmius = { type: 'malculmius', circleRadius: 35, circleDivisions: 5, angleSplit: 0.5, offsetA: 0, offsetB: 0, innerRadius: 5 } as const;

test.each<[string, Partial<Lamp>]>([
  ['cylinder without buffers', { footprint: { ...cylinder, bufferInside: 0, bufferOutside: 0 } }],
  ['cylinder with only a core', { footprint: { ...cylinder, bufferInside: 0, radius1: 0, radius2: 0 } }],
  ['cylinder with a buffer larger than its core', { footprint: { ...cylinder, radius0: 8, bufferInside: 10 } }],
  ['malculmius with inner radius above outer', { footprint: { ...malculmius, innerRadius: 40, circleRadius: 10 } }],
  ['malculmius pushed in past its inner side', { footprint: { ...malculmius, circleRadius: 10, offsetA: -20, offsetB: -20 } }],
  ['sin heights without amplitude', { heights: { ...lamp.heights, method: { type: 'sin', min: 0, max: 0, period: 1, phaseShift: 0 } } }],
  ['sin heights with a vanishing story', { heights: { ...lamp.heights, method: { type: 'sin', min: 0, max: 1, period: 0, phaseShift: 270 } } }],
])('%s is closed and not inside out', (_, change) => {
  const triangles = createLampMesh({ ...lamp, ...change });
  expect(countProblems(triangles)).toMatchObject({ open: 0, invalid: 0 });
  expect(measure(triangles)[1]).toBeGreaterThan(0);
});

test('bases are closed, not inside out and below the lamp', () => {
  const broken = (fixtures as (string | number)[][])
    .map(([link]) => {
      const lamp = readLink(link as string).lamp;
      const triangles = createBaseMesh(lamp);
      return { link, ...countProblems(triangles), volume: measure(triangles)[1], maximum: Math.max(...triangles.flat().map((p) => p[2])) };
    })
    .filter(({ open, shared, degenerate, invalid, volume, maximum }) => open || shared || degenerate || invalid || volume <= 0 || maximum > 0);
  expect(broken).toEqual([]);
});

test.each([incremental, wave])('twist keeps the distance to the axis', (twist) => {
  const deform = createDeformation({ ...lamp, version: 2, preProcessing: { warp: none, twist } });
  range(20).forEach((i) => expect(Math.hypot(...deform([3, 4], i * 9).slice(0, 2))).toBeCloseTo(5));
  expect(deform([3, 4], 30)).not.toEqual([3, 4, 30]);
});

test('a sin twist turns back and forth', () => {
  const deform = createDeformation({ ...lamp, version: 2, preProcessing: { warp: none, twist: wave } });
  const getAngle = (z: number) => Math.atan2(...(deform([1, 0], z).slice(0, 2).reverse() as [number, number]));
  expect(getAngle(0)).toBeCloseTo(getAngle(100));
  expect(Math.max(...range(100).map(getAngle))).toBeCloseTo(2, 2);
  expect(Math.min(...range(100).map(getAngle))).toBeCloseTo(0.5, 2);
});

test('all combinations of warp and twist have a volume, also the ones that used to collapse', () => {
  [1, 2].forEach((version) =>
    [none, incremental, wave].forEach((warp) =>
      [none, incremental, wave].forEach((twist) => {
        const triangles = createLampMesh({ ...lamp, version, preProcessing: { warp, twist } });
        expect(countProblems(triangles)).toMatchObject({ open: 0, invalid: 0 });
        expect(measure(triangles)[1]).toBeGreaterThan(1000);
      })
    )
  );
});

test('version 2 has no openings that are inside out or without a width', () => {
  const fullArch = { ...lamp, version: 2, extrusion: { ...lamp.extrusion, radiusTop: 1 } } as Lamp;
  expect(countProblems(createLampMesh(fullArch))).toEqual({ open: 0, shared: 0, degenerate: 0, invalid: 0 });

  const lowStories = { ...lamp, version: 2, footprint: { ...malculmius, circleDivisions: 20 }, heights: { ...lamp.heights, totalHeight: 50, storyCount: 20 } };
  expect(countProblems(createLampMesh(lowStories))).toEqual({ open: 0, shared: 0, degenerate: 0, invalid: 0 });
});

const grids = (['squareGrid', 'triangleGrid', 'hexGrid'] as const).flatMap((type) =>
  range(4).map((shellThickness) => ({ type, size: 20, xCount: 5, yCount: 3, shellThickness, bufferInside: 2, bufferOutside: 2 }))
);

test.each(grids)('rims of a $type with shell $shellThickness are closed', (footprint) => {
  const create = (change: object) => createLampMesh({ ...lamp, version: 2, footprint: { ...footprint, ...change } }, 2);
  const getVolume = (change: object) => measure(create(change))[1];
  expect(countProblems(create({}))).toEqual({ open: 0, shared: 0, degenerate: 0, invalid: 0 });
  expect(getVolume({ bufferOutside: 3 })).toBeGreaterThan(getVolume({}));
  if (footprint.shellThickness === 1) expect(getVolume({ bufferInside: 3 })).toBeGreaterThan(getVolume({}));
  [{ bufferInside: 10, bufferOutside: 10 }, { bufferInside: 0, bufferOutside: 0 }].forEach((change) => expect(countProblems(create(change)).open).toBe(0));
});

test.each(['AVbKgQJ4-JSKIU-ITjA', 'AS6MrVJRFC7owEUxRHmyA', 'ASJOhkSETkY9IAS06A30mgE', 'AUnEUDXsEoQy4K9QkvGZ5HlpOIFEQ'])('the existing link %s, that used to pinch to a point, has a body', (link) => {
  const { lamp } = readLink(link);
  const deform = createDeformation(lamp);
  getFloors(lamp.heights).forEach((z) => expect(Math.hypot(...deform([1, 0], z).slice(0, 2))).toBeGreaterThan(0.099));
  expect(getVolume(createLampMesh(lamp, 2))).toBeGreaterThan(0);
});

test('openings that turn an existing lamp inside out get limited', () => {
  const footprint = { ...malculmius, circleRadius: 36, circleDivisions: 7, angleSplit: 0.47, offsetA: -20, offsetB: 20, innerRadius: 40 };
  expect(getVolume(createLampMesh({ ...lamp, footprint }))).toBeGreaterThan(0);
});

test('warnings only show for lamps that are hard to print', () => {
  expect(getWarnings(getDefaultLamp())).toEqual([]);
  expect(getWarnings({ ...lamp, heights: { ...lamp.heights, totalHeight: 300 } })).toHaveLength(1);
  expect(getWarnings({ ...lamp, heights: { ...lamp.heights, totalHeight: 50, storyCount: 40 } })).toHaveLength(1);
  expect(getWarnings({ ...lamp, footprint: { type: 'hexGrid', size: 60, xCount: 4, yCount: 2 } })).toHaveLength(1);
});

test('version 3 without its new options is the same as version 2', () => {
  (fixtures as (string | number)[][]).slice(0, 40).forEach(([link]) => {
    const old = { ...readLink(link as string).lamp, version: 2 };
    if (old.preProcessing) expect(createLampMesh(upgradeLamp(old), 2)).toEqual(createLampMesh(old, 2));
  });
});

test('smooth lamps are closed and curved', () => {
  [none, incremental, wave].forEach((warp) =>
    [none, incremental, wave].forEach((twist) =>
      [cylinder, malculmius, { type: 'square', size: 50 } as const].forEach((footprint) => {
        const triangles = createLampMesh({ ...lamp, version: 3, footprint, preProcessing: { warp, twist, smooth: true } }, 4);
        expect(countProblems(triangles)).toEqual({ open: 0, shared: 0, degenerate: 0, invalid: 0 });
        expect(measure(triangles)[1]).toBeGreaterThan(1000);
      })
    )
  );
  // every point of a corner has to be on the curve, also halfway a story
  const preProcessing = { warp: none, twist: { ...incremental, total: 20 }, smooth: true };
  const radii = createLampMesh({ ...lamp, version: 3, preProcessing }).flatMap((t) => t.map(([x, y]) => Math.hypot(x, y)));
  expect(Math.max(...radii.slice(0, 5000))).toBeCloseTo(Math.SQRT2 * 25);
});

const shapes = { distance: 5, smoothness: 0.5, thickness: 0.8 };
const shades: Lamp['shade'][] = [
  { type: 'plain', ...shapes },
  { type: 'plain', ...shapes, smoothness: 0, distance: 1 },
  { type: 'plain', ...shapes, smoothness: 1, distance: 20 },
  { type: 'ribs', ...shapes, count: 24, depth: 3 },
  { type: 'waves', ...shapes, count: 12, rows: 5, depth: 3 },
  { type: 'dimples', ...shapes, count: 60, rows: 20, depth: 10 },
];
const footprints: Lamp['footprint'][] = [{ type: 'square', size: 50 }, cylinder, { ...malculmius, offsetA: 15, offsetB: -10 }, { ...grids[1], xCount: 3 }, { ...grids[5], xCount: 3 }];

const isWithin = ([x, y]: V, loop: V[]) =>
  loop.filter(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
  }).length %
    2 ===
  1;

test.each(shades)('shade %j is closed, around the lamp and on the base', (shade) => {
  footprints.forEach((footprint) =>
    [none, wave].forEach((warp) =>
      [true, false].forEach((smooth) => {
        const shaded: Lamp = { ...lamp, version: 3, footprint, shade, preProcessing: { warp, twist: { ...incremental, total: 20 }, smooth } };
        [createShadeMesh(shaded), createBaseMesh(shaded)].forEach((m) => {
          expect(countProblems(m)).toEqual({ open: 0, shared: 0, degenerate: 0, invalid: 0 });
          expect(getVolume(m)).toBeGreaterThan(0);
        });

        const [deform, getRings] = [createDeformation(shaded), createShadeRings(shaded)];
        const corners = createFootprint(shaded).cells.flat();
        getFloors(shaded.heights).forEach((z) => {
          const { inside } = getRings!(z);
          expect(corners.filter((p) => !isWithin(deform(p, z), inside))).toEqual([]);
        });
      })
    )
  );
});

test('without a shade nothing changes', () => {
  expect(createShadeMesh({ ...lamp, shade: { type: 'none' } })).toEqual([]);
  expect(createBaseMesh({ ...lamp, shade: { type: 'none' } })).toEqual(createBaseMesh(lamp));
});

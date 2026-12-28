import { expect, setDefaultTimeout, test } from 'bun:test';
import { Extrusion, Footprint, Lamp, Smoothing } from './lamp';
import { createLampMesh, getVolume } from './lampMesh';
import { createLampParts, VALUES_PER_PLACE } from './lampParts';
import { createLampPoints } from './lampPoints';
import { countOpenEdges, toTriangles } from './testHelpers';
import { len, sub } from './vector';

setDefaultTimeout(30000);

const none = { type: 'none' } as const;
const insets = { insetTop: 0.2, insetBottom: 0.2, insetSides: 0.25 };
const cylinder = { type: 'cylinder', bufferInside: 2, radius0: 12, radius1: 12, radius2: 12, bufferOutside: 4, segments: 8 } as const;
const star = { type: 'malculmius', circleRadius: 35, circleDivisions: 5, angleSplit: 0.5, offsetA: 12, offsetB: -6, innerRadius: 10 } as const;
const grid = { size: 16, xCount: 3, yCount: 1, shellThickness: 1, bufferInside: 2, bufferOutside: 3 };
const lamp: Lamp = {
  version: 5,
  extrusion: { type: 'arc', radiusTop: 0.5, ...insets },
  footprint: star,
  heights: { totalHeight: 120, storyCount: 3, method: { type: 'incremental', total: 2, angle: 0.5 } },
  base: { sideHeight: 20, sideInnerRadius: 5 },
  preProcessing: { warp: none, twist: none },
};
const preProcessing: Lamp['preProcessing'] = {
  warp: { type: 'sin', absolute: false, min: 0.7, max: 1.2, period: 120, phaseShift: 0 },
  twist: { type: 'incremental', absolute: false, total: 12, angle: 1.6 },
};
const footprints: Footprint[] = [
  { type: 'square', size: 50 },
  cylinder,
  star,
  ...(['squareGrid', 'triangleGrid', 'hexGrid'] as const).map((type) => ({ type, ...grid })),
];
const openings: Extrusion[] = [
  { type: 'square', ...insets },
  { type: 'arc', radiusTop: 1, ...insets },
  { type: 'ellipse', radiusTop: 0.5, ...insets },
  { type: 'gothic', radiusTop: 0.5, pointedness: 0.3, ...insets, insetTop: 0.01 },
  { type: 'nested', radiusTop: 0.7, pointedness: 1, divisionPointedness: 1, divisionCount: 3, divisionResolution: 3, ...insets },
  { type: 'nested', radiusTop: 0.5, pointedness: 0, divisionPointedness: 0, divisionCount: 1, divisionResolution: 1, ...insets },
];
const amounts: Smoothing[] = [
  { around: 0, up: 0, bulge: 0 },
  { around: 1, up: 1, bulge: 0 },
  { around: 2, up: 2, bulge: 1 },
  { around: -1, up: -1, bulge: -1 },
];

test.each(footprints)('a lamp with footprint %j is closed with every opening and smoothing', (footprint) => {
  openings.forEach((extrusion) =>
    amounts.forEach((smoothing) => {
      const mesh = createLampPoints({ ...lamp, footprint, extrusion, preProcessing, smoothing }, 3);
      expect([extrusion.type, smoothing, countOpenEdges(mesh)]).toEqual([extrusion.type, smoothing, 0]);
      expect([mesh.positions, mesh.normals].every((values) => values.every(isFinite))).toBe(true);
      expect(getVolume(toTriangles(mesh))).toBeGreaterThan(0);
    })
  );
});

test('openings of different sizes also fit with a lot of points', () => {
  const mesh = createLampPoints({ ...lamp, footprint: { ...star, angleSplit: 0.2, circleRadius: 55 }, smoothing: amounts[1] }, 32);
  expect(countOpenEdges(mesh)).toBe(0);
});

test('low storeys and small cells are closed', () => {
  const heights = { ...lamp.heights, totalHeight: 50, storyCount: 20 };
  const mesh = createLampPoints({ ...lamp, footprint: { ...star, circleDivisions: 20 }, heights, preProcessing, smoothing: amounts[1] }, 3);
  expect(countOpenEdges(mesh)).toBe(0);
});

test('flat and smooth lamps have the same volume as before', () => {
  const getDifference = (changed: Lamp, isSmooth: boolean) => {
    const smoothing = { around: 0, up: isSmooth ? 1 : 0, bulge: 0 };
    const old = createLampMesh({ ...changed, version: 4, preProcessing: { ...changed.preProcessing, smooth: isSmooth } as Lamp['preProcessing'] });
    return Math.abs(getVolume(toTriangles(createLampPoints({ ...changed, smoothing }))) / getVolume(old) - 1);
  };
  footprints.forEach((footprint) => {
    openings.forEach((extrusion) => expect(getDifference({ ...lamp, footprint, extrusion }, false)).toBeLessThan(1e-4));
    expect(getDifference({ ...lamp, footprint, preProcessing }, true)).toBeLessThan(5e-3);
  });
});

test('without smoothing every flat surface has a single normal', () => {
  const { positions, normals, indices } = createLampPoints({ ...lamp, footprint: footprints[0], extrusion: openings[0] });
  toTriangles({ positions, indices }).forEach(([a, b, c], i) => {
    const [u, w] = [sub(b, a), sub(c, a)];
    const cross = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    [0, 1, 2].forEach((j) => {
      const at = indices[i * 3 + j] * 3;
      cross.forEach((x, axis) => expect(normals[at + axis]).toBeCloseTo(x / len(cross), 3));
    });
  });
});

test('the normals are smooth where the lamp is', () => {
  // round and straight, so on the outside every normal points away from the axis
  const { positions, normals } = createLampPoints({ ...lamp, footprint: { ...star, offsetA: 0, offsetB: 0 }, smoothing: { around: 1, up: 0, bulge: 0 } });
  const angles = [...Array(positions.length / 3).keys()].flatMap((i) => {
    const [[x, y], [nx, ny, nz]] = [positions.subarray(i * 3, i * 3 + 2), normals.subarray(i * 3, i * 3 + 3)];
    const radius = Math.hypot(x, y);
    const isOnOutside = radius > 34.9 && Math.abs(nz) < 1e-6 && (x * nx + y * ny) / radius > 0.8;
    return isOnOutside ? [Math.acos(Math.min((x * nx + y * ny) / radius, 1))] : [];
  });
  expect(angles.length).toBeGreaterThan(500);
  expect(Math.max(...angles)).toBeLessThan(0.02);
});

test('cells that look alike use the same parts', () => {
  const footprint = { type: 'hexGrid', ...grid, xCount: 6, yCount: 3, shellThickness: 0 } as const;
  const parts = createLampParts({ ...lamp, footprint, smoothing: amounts[1] });
  expect(parts.reduce((sum, { places }) => sum + places.length / VALUES_PER_PLACE, 0)).toBeGreaterThan(3000);
  expect(parts.length).toBeLessThan(40);
});

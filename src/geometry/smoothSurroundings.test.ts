import { expect, setDefaultTimeout, test } from 'bun:test';
import { createBaseMesh } from './baseMesh';
import { Footprint, Lamp } from './lamp';
import { createLampPoints } from './lampPoints';
import { getVolume } from './lampMesh';
import { createShadeMesh, createShadeRings } from './shadeMesh';
import { countProblems } from './testHelpers';
import { V } from './vector';

setDefaultTimeout(30000);

const insets = { insetTop: 0.2, insetBottom: 0.2, insetSides: 0.25 };
const lamp: Lamp = {
  version: 5,
  extrusion: { type: 'arc', radiusTop: 0.5, ...insets },
  footprint: { type: 'square', size: 50 },
  heights: { totalHeight: 120, storyCount: 4, method: { type: 'none' } },
  base: { sideHeight: 20, sideInnerRadius: 5 },
  preProcessing: {
    warp: { type: 'sin', absolute: false, min: 0.8, max: 1.1, period: 150, phaseShift: 0.1 },
    twist: { type: 'incremental', absolute: false, total: 12, angle: 0.8 },
  },
};
const footprints: Footprint[] = [
  { type: 'square', size: 50 },
  { type: 'malculmius', circleRadius: 35, circleDivisions: 5, angleSplit: 0.5, offsetA: 12, offsetB: -6, innerRadius: 10 },
  { type: 'hexGrid', size: 16, xCount: 2, yCount: 1, shellThickness: 1, bufferInside: 2, bufferOutside: 3 },
];
const amounts = [
  { around: 1, up: 1, bulge: 0 },
  { around: 1.5, up: 0.5, bulge: 1 },
  { around: -0.5, up: 0, bulge: -0.5 },
];

const isWithin = ([x, y]: V, loop: V[]) =>
  loop.filter(([ax, ay], i) => {
    const [bx, by] = loop[(i + 1) % loop.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax;
  }).length % 2 === 1; // prettier-ignore

test.each(footprints)('shade and base of a smooth %j are closed and around the lamp', (footprint) => {
  amounts.forEach((smoothing) => {
    const smooth: Lamp = { ...lamp, footprint, smoothing };
    const shaded: Lamp = { ...smooth, shade: { type: 'plain', distance: 1, smoothness: 0, thickness: 0.8 } };
    [createBaseMesh(smooth), createBaseMesh(shaded), createShadeMesh(shaded)].forEach((mesh) => {
      expect(countProblems(mesh)).toEqual({ open: 0, shared: 0, degenerate: 0, invalid: 0 });
      expect(getVolume(mesh)).toBeGreaterThan(0);
    });

    const { positions } = createLampPoints(smooth, 4);
    const rings = new Map<number, V[]>();
    const getRing = (z: number) => rings.get(z) ?? rings.set(z, createShadeRings(shaded)!(z).inside).get(z)!;
    const outside = [...Array(positions.length / 3).keys()].map((i) => [...positions.subarray(i * 3, i * 3 + 3)]).filter((p) => !isWithin(p, getRing(Math.min(p[2], 120))));
    expect(outside).toEqual([]);

    // the base continues the outline of the lamp
    const foot = createBaseMesh(smooth).flat().filter((p) => p[2] === 0);
    const getReach = (points: V[]) => Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
    expect(getReach(foot)).toBeCloseTo(getReach([...Array(positions.length / 3).keys()].map((i) => [...positions.subarray(i * 3, i * 3 + 3)]).filter((p) => p[2] < 1e-6)), 0);
  });
});

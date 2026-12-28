import { expect, setDefaultTimeout, test } from 'bun:test';
import { getDefaultLamp } from '../state/lampSchema';
import { canWallsCross } from './crossing';
import { getWarnings } from './getWarnings';
import { Footprint, Lamp, Smoothing } from './lamp';
import { createLampPoints } from './lampPoints';
import { hasCrossingWalls } from './testHelpers';

setDefaultTimeout(60000);

const lamp: Lamp = {
  version: 5,
  extrusion: { type: 'arc', radiusTop: 0.5, insetTop: 0.2, insetBottom: 0.2, insetSides: 0.25 },
  footprint: { type: 'square', size: 50 },
  heights: { totalHeight: 140, storyCount: 4, method: { type: 'none' } },
  base: { sideHeight: 20, sideInnerRadius: 5 },
};
const twisted: Lamp = {
  ...lamp,
  preProcessing: {
    warp: { type: 'sin', absolute: false, min: 0.7, max: 1.2, period: 120, phaseShift: 0 },
    twist: { type: 'incremental', absolute: false, total: 12, angle: 1.6 },
  },
};
const footprints: Footprint[] = [
  { type: 'malculmius', circleRadius: 35, circleDivisions: 3, angleSplit: 0.5, offsetA: 0, offsetB: 0, innerRadius: 10 },
  { type: 'cylinder', bufferInside: 2, radius0: 12, radius1: 12, radius2: 12, bufferOutside: 4, segments: 8 },
  { type: 'hexGrid', size: 16, xCount: 2, yCount: 0, shellThickness: 0, bufferInside: 2, bufferOutside: 0 },
];
const amounts: Smoothing[] = [
  { around: 1, up: 0, bulge: 0 },
  { around: 0, up: 1, bulge: 0.5 },
  { around: -1, up: 0, bulge: 0 },
  { around: -1, up: -1, bulge: -1 },
];

test.each(footprints)('walls that cross in a %j always give a warning', (footprint) => {
  // curved walls need more detail, or their triangles overlap where the surfaces don't
  const results = [{ shape: lamp, divisions: 6 }, { shape: twisted, divisions: 16 }].flatMap(({ shape, divisions }) =>
    amounts.map((smoothing) => {
      const smooth = { ...shape, footprint, smoothing };
      return { smoothing, isCrossing: hasCrossingWalls(createLampPoints(smooth, divisions)), hasWarning: canWallsCross(smooth) };
    })
  );
  expect(results.filter(({ isCrossing, hasWarning }) => isCrossing && !hasWarning)).toEqual([]);
  expect(results.some(({ isCrossing }) => isCrossing)).toBe(true);
  expect(results.filter(({ hasWarning }) => !hasWarning).length).toBeGreaterThanOrEqual(3);
});

test('ordinary smoothing gives no warnings', () => {
  footprints.forEach((footprint) =>
    [{ around: 0, up: 0, bulge: 0 }, amounts[0], amounts[1], { around: 1.5, up: 1, bulge: 0.2 }].forEach((smoothing) =>
      expect([smoothing, getWarnings({ ...lamp, footprint, smoothing })]).toEqual([smoothing, []])
    )
  );
  expect(getWarnings({ ...getDefaultLamp(), version: 5, smoothing: amounts[0] })).toEqual([]);
});

test('the width of a lamp includes its smoothing', () => {
  const wide: Lamp = { ...lamp, footprint: { type: 'square', size: 230 } };
  expect(getWarnings({ ...wide, smoothing: { around: 0, up: 0, bulge: 0 } })).toEqual([]);
  expect(getWarnings({ ...wide, smoothing: amounts[0] })).toHaveLength(1);
});

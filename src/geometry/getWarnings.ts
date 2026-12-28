import { canWallsCross } from './crossing';
import { createFootprint } from './footprints';
import { Lamp } from './lamp';
import { createAxis, getFloors } from './shape';
import { BULGE, createSmoothOutline } from './smoothOutline';
import { range } from './vector';

const MINIMUM_STORY = 2;
const MAXIMUM_WIDTH = 250;
const MAXIMUM_HEIGHT = 300;

/** What makes a lamp hard to print on a common 3D printer */
export const getWarnings = (lamp: Lamp): string[] => {
  const floors = getFloors(lamp.heights);
  const getAxis = createAxis(lamp);
  const highest = Math.max(...floors.slice(1).map((z, i) => z - floors[i]));
  const corners = lamp.smoothing ? createSmoothOutline(lamp, Math.max(lamp.smoothing.bulge, 0) * BULGE * highest) : createFootprint(lamp).cells.flat();
  const isCurved = lamp.smoothing?.up || lamp.preProcessing?.smooth;
  const heights = isCurved ? range(50).map((i) => (floors[floors.length - 1] * i) / 49) : floors;
  const points = heights.flatMap((z) => {
    const [cos, sin] = getAxis(z);
    return corners.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
  });
  const getWidth = (axis: number) => {
    const [min, max] = points.reduce(([low, high], p) => [Math.min(low, p[axis]), Math.max(high, p[axis])], [Infinity, -Infinity]);
    return max - min;
  };

  const lowest = Math.min(...floors.slice(1).map((z, i) => z - floors[i]));
  const { shade } = lamp;
  const shadeWidth = !shade || shade.type === 'none' ? 0 : shade.distance + shade.thickness;
  const width = Math.max(getWidth(0), getWidth(1)) + 2 * shadeWidth;
  const height = floors[floors.length - 1] + lamp.base.sideHeight;
  return [
    ...(canWallsCross(lamp) ? ['With this much smoothing some walls get too thin or run into each other.'] : []),
    ...(lowest < MINIMUM_STORY ? [`The lowest storey is only ${lowest.toFixed(1)} mm, too thin to print well.`] : []),
    ...(width > MAXIMUM_WIDTH ? [`At ${Math.round(width)} mm wide this doesn't fit on most printers.`] : []),
    ...(height > MAXIMUM_HEIGHT ? [`At ${Math.round(height)} mm tall this doesn't fit on most printers.`] : []),
  ];
};

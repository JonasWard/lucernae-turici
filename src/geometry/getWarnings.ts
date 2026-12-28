import { createFootprint } from './footprints';
import { Lamp } from './lamp';
import { createDeformation, getFloors } from './shape';
import { range } from './vector';

const MINIMUM_STORY = 2;
const MAXIMUM_WIDTH = 250;
const MAXIMUM_HEIGHT = 300;

/** What makes a lamp hard to print on a common 3D printer */
export const getWarnings = (lamp: Lamp): string[] => {
  const floors = getFloors(lamp.heights);
  const deform = createDeformation(lamp);
  const corners = createFootprint(lamp).cells.flat();
  const heights = lamp.preProcessing?.smooth ? range(50).map((i) => (floors[floors.length - 1] * i) / 49) : floors;
  const points = heights.flatMap((z) => corners.map((p) => deform(p, z)));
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
    ...(lowest < MINIMUM_STORY ? [`The lowest storey is only ${lowest.toFixed(1)} mm, too thin to print well.`] : []),
    ...(width > MAXIMUM_WIDTH ? [`At ${Math.round(width)} mm wide this doesn't fit on most printers.`] : []),
    ...(height > MAXIMUM_HEIGHT ? [`At ${Math.round(height)} mm tall this doesn't fit on most printers.`] : []),
  ];
};

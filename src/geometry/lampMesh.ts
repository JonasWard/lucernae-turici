import { Cell, createFootprint, createOutsideCheck } from './footprints';
import { Lamp } from './lamp';
import { createProfile } from './profile';
import { createDeformation, getFloors, isDeformed } from './shape';
import { splitByHeight } from './splitByHeight';
import { add, len, mean, mix, range, sub, V } from './vector';

export type Triangle = [V, V, V];

// height in which a smooth lamp gets split, divided by the divisions of an arch: 8 mm on the screen and 2 mm in exports
const SMOOTH_STEP = 64;

const MINIMUM_VERTICAL_COVERING = 1.5;
const MINIMUM_HORIZONTAL_COVERING = 3;

/** Half of the side of a cell, or the plane between the middle and a corner: this is what the outline of an opening gets mapped to */
type Quad = { middleLow: V; middleHigh: V; cornerLow: V; cornerHigh: V };

const fan = (polygon: V[]): Triangle[] => range(polygon.length - 2).map((i) => [polygon[0], polygon[i + 1], polygon[i + 2]]);

// includes the middles of the sides, because that is where the openings of the stories get connected
const createCap = (polygon: V[]): Triangle[] => {
  const center = mean(polygon);
  const outline = polygon.flatMap((p, i) => [p, mix(p, polygon[(i + 1) % polygon.length], 0.5)]);
  return outline.map((p, i) => [center, p, outline[(i + 1) % outline.length]]);
};

const moveTowards = (from: V, to: V, part: number, minimum: number, maximumPart: number): V => {
  const direction = sub(to, from);
  const length = len(direction);
  if (length < 1e-3) return from;
  return add(from, direction.map((x) => (x / length) * Math.min(Math.max(length * part, minimum), length * maximumPart))); // prettier-ignore
};

export const getVolume = (triangles: Triangle[]): number =>
  triangles.reduce((sum, [a, b, c]) => {
    const normal = [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]];
    return sum + (a[0] * normal[0] + a[1] * normal[1] + a[2] * normal[2]) / 6;
  }, 0);

/**
 * Creates the lamp as a list of triangles, with the outside on the counterclockwise side (z is up)
 * each cell of the footprint is repeated for every story, and gets an opening on all of its sides
 */
export const createLampMesh = (lamp: Lamp, divisions = 8, hasLimits = lamp.version >= 2): Triangle[] => {
  if (lamp.preProcessing?.smooth && isDeformed(lamp)) {
    const deform = createDeformation(lamp);
    const straight = createLampMesh({ ...lamp, preProcessing: undefined }, divisions, hasLimits);
    return splitByHeight(straight, SMOOTH_STEP / divisions).map((triangle) => triangle.map((p) => deform(p, p[2])) as Triangle);
  }

  const { extrusion } = lamp;
  const { cells, rims } = createFootprint(lamp);
  const isOutside = createOutsideCheck(cells);
  const floors = getFloors(lamp.heights);
  const deform = createDeformation(lamp);
  const { bottom, top } = createProfile(extrusion, divisions);
  const profile = [...bottom, ...top];
  const split = bottom.length - 1;

  // without a maximum the openings of low stories and small cells turn inside out, only kept like that for existing links
  const [maximumSides, maximumHeight] = hasLimits ? [0.9, 0.45] : [Infinity, Infinity];
  const moveSideways = (from: V, to: V) => moveTowards(from, to, extrusion.insetSides, MINIMUM_HORIZONTAL_COVERING, maximumSides);
  const moveVertically = (from: V, to: V, inset: number) => moveTowards(from, to, inset, MINIMUM_VERTICAL_COVERING, maximumHeight);

  const createOpening = ({ middleLow, middleHigh, cornerLow, cornerHigh }: Quad): V[] => {
    const [sideLow, sideHigh] = [moveSideways(cornerLow, middleLow), moveSideways(cornerHigh, middleHigh)];
    // the names are the wrong way around: insetTop is the distance to the floor, changing this would change all the existing lamps
    const low = [moveVertically(middleLow, middleHigh, extrusion.insetTop), moveVertically(sideLow, sideHigh, extrusion.insetTop)];
    const high = [moveVertically(middleHigh, middleLow, extrusion.insetBottom), moveVertically(sideHigh, sideLow, extrusion.insetBottom)];
    return profile.map(([u, v]) => mix(mix(low[0], high[0], v), mix(low[1], high[1], v), u));
  };

  // surface between two openings
  const loft = (a: V[], b: V[]): Triangle[] => range(a.length - 1).flatMap((i) => fan([a[i], b[i], b[i + 1], a[i + 1]]));

  // closes the outside between an opening and the side of its cell
  const createFrame = ({ middleLow, middleHigh, cornerLow, cornerHigh }: Quad, opening: V[], isRightSide: boolean): Triangle[] => {
    const triangles: Triangle[] = [
      [opening[0], middleLow, cornerLow],
      ...range(split).map((i): Triangle => [opening[i + 1], opening[i], cornerLow]),
      [opening[split], cornerLow, cornerHigh],
      ...range(opening.length - split - 1).map((i): Triangle => [opening[split + i + 1], opening[split + i], cornerHigh]),
      [opening[opening.length - 1], cornerHigh, middleHigh],
    ];
    return isRightSide ? triangles.map(([a, b, c]) => [c, b, a]) : triangles;
  };

  const createCellStory = (cell: Cell, story: number): Triangle[] => {
    const n = cell.length;
    const low = cell.map((p) => deform(p, floors[story]));
    const high = cell.map((p) => deform(p, floors[story + 1]));
    const middle: V[] = [mean(low), mean(high)];

    // half of a side of the cell, between a corner and the middle of the side to a neighbouring corner
    const getHalfSide = (corner: number, neighbour: number): Quad => {
      const [i, j] = [(corner + n) % n, (neighbour + n) % n];
      return { middleLow: mix(low[i], low[j], 0.5), middleHigh: mix(high[i], high[j], 0.5), cornerLow: low[i], cornerHigh: high[i] };
    };

    const triangles: Triangle[] = [];
    if (story === 0) triangles.push(...createCap([...low].reverse()));
    if (story === floors.length - 2) triangles.push(...createCap(high));

    const outsides = range(n).filter((i) => isOutside(cell, i));
    if (rims.has(cell)) {
      const [i] = outsides;
      const [left, right] = [getHalfSide(i + 1, i), getHalfSide(i, i + 1)];
      const [leftOpening, rightOpening] = [createOpening(left), createOpening(right)];
      triangles.push(...loft(createOpening(getHalfSide(i + 2, i + 3)), leftOpening), ...createFrame(left, leftOpening, false));
      triangles.push(...loft(rightOpening, createOpening(getHalfSide(i + 3, i + 2))), ...createFrame(right, rightOpening, true));
      return triangles;
    }

    range(n).forEach((i) => {
      const inside = createOpening({ middleLow: middle[0], middleHigh: middle[1], cornerLow: low[i], cornerHigh: high[i] });
      const [left, right] = [getHalfSide(i, i - 1), getHalfSide(i, i + 1)];
      const [leftOpening, rightOpening] = [createOpening(left), createOpening(right)];
      triangles.push(...loft(inside, leftOpening), ...loft(rightOpening, inside));
      if (outsides.includes((i + n - 1) % n)) triangles.push(...createFrame(left, leftOpening, false));
      if (outsides.includes(i)) triangles.push(...createFrame(right, rightOpening, true));
    });
    return triangles;
  };

  // arches over the full height start in the corner of the opening, which gives triangles without a surface
  const isSame = (a: V, b: V) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(a[2] - b[2]) < 1e-6;
  const hasSurface = ([a, b, c]: Triangle) => !isSame(a, b) && !isSame(b, c) && !isSame(c, a);
  const triangles = range(floors.length - 1)
    .flatMap((story) => cells.flatMap((cell) => createCellStory(cell, story)))
    .filter(hasSurface);
  return hasLimits || getVolume(triangles) > 0 ? triangles : createLampMesh(lamp, divisions, true);
};

import { createFootprint, getOutlines, getPointKey } from './footprints';
import { Lamp } from './lamp';
import { getCovering, MINIMUM_HORIZONTAL_COVERING, MINIMUM_VERTICAL_COVERING } from './lampParts';
import { createAxis, createDeformation, getFloors, isDeformed } from './shape';
import { BULGE, createOutlineSides, OutlineSide } from './smoothOutline';
import { len, mean, mix, range, sub, V } from './vector';

// thinner walls than this are as bad as walls that cross
const MINIMUM_WALL = 0.4;
const POINTS_PER_SIDE = 8;
const LEVELS = [0, 0.2, 0.5, 0.8, 1]; // in the height of an opening
const COLUMNS = [0, 0.5, 1]; // from the middle of an opening to its side

const isLeft = (a: V, b: V, p: V) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0;

const isCrossingItself = (loop: V[]): boolean => {
  const n = loop.length;
  for (let i = 0; i < n - 2; i++) {
    const [a, b] = [loop[i], loop[i + 1]];
    const [minX, maxX] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
    // the first and the last side are neighbours as well
    for (let j = i + 2; j < (i ? n : n - 1); j++) {
      const c = loop[j];
      const d = loop[j + 1 === n ? 0 : j + 1];
      if (maxX < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < minX) continue;
      if (isLeft(a, b, c) !== isLeft(a, b, d) && isLeft(c, d, a) !== isLeft(c, d, b)) return true;
    }
  }
  return false;
};

/** How far a point lies behind a line that has the inside on its left */
const getDepth = (line: V[], p: V): number => {
  let [closest, depth] = [Infinity, 0];
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const length = Math.sqrt(dx * dx + dy * dy) || 1;
    const t = Math.min(Math.max(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length ** 2, 0), 1);
    const [x, y] = [p[0] - a[0] - dx * t, p[1] - a[1] - dy * t];
    const distance = Math.sqrt(x * x + y * y);
    const side = (dx * y - dy * x) / length;
    if (distance > closest + 1e-9) continue;
    // in a corner both sides count
    depth = distance < closest - 1e-9 ? side : depth + side;
    closest = Math.min(distance, closest);
  }
  return Math.sign(depth) * closest;
};

/** Whether the smoothing moves the outside of the lamp into or through the walls behind it. Only looks at some of the points, so it's quick */
export const canWallsCross = (lamp: Lamp): boolean => {
  const { around = 0, up = 0, bulge = 0 } = lamp.smoothing ?? {};
  const isTurned = isDeformed(lamp) && (up < 0 || up > 1);
  if (!around && !bulge && !isTurned) return false;

  const { cells, rims } = createFootprint(lamp);
  const sides = createOutlineSides(getOutlines(cells)[0]);
  const floors = getFloors(lamp.heights);
  const storeys = floors.slice(1).map((top, i) => ({ floor: floors[i], height: top - floors[i] }));
  const highest = Math.max(...storeys.map(({ height }) => height));

  const getLine = ({ from, to, offset, normal }: OutlineSide, out: number): V[] =>
    range(POINTS_PER_SIDE + 1).map((i) => {
      const t = i / POINTS_PER_SIDE;
      const [curve, outwards] = [offset(t), normal(t)];
      return mix(from, to, t).map((x, axis) => x + curve[axis] * around + outwards[axis] * out);
    });
  if ([0, bulge * BULGE * highest].some((out) => isCrossingItself(sides.flatMap((side) => getLine(side, out).slice(1))))) return true;

  // the openings inside of the cells along the outline, these are what the outside could run into
  const byCorner = new Map(sides.map((side, i) => [getPointKey(side.from), i]));
  const getIndex = (from: V, to: V): number | undefined => {
    const index = byCorner.get(getPointKey(from));
    return index !== undefined && getPointKey(sides[index].to) === getPointKey(to) ? index : undefined;
  };
  const walls = cells.flatMap((cell) =>
    cell.flatMap((from, i) => {
      const n = cell.length;
      const to = cell[(i + 1) % n];
      const index = getIndex(from, to);
      if (index === undefined) return [];
      const createLine = (middle: V, corner: V) => {
        const side = mix(corner, middle, getCovering(len(sub(corner, middle)), lamp.extrusion.insetSides, MINIMUM_HORIZONTAL_COVERING, 0.9));
        return COLUMNS.map((u) => mix(middle, side, u));
      };
      const isRim = rims.has(cell);
      const [before, after] = [cell[(i + n - 1) % n], cell[(i + 2) % n]];
      const points = isRim
        ? [createLine(mix(before, after, 0.5), before), createLine(mix(before, after, 0.5), after)]
        : [
            createLine(mean(cell), from),
            createLine(mean(cell), to),
            // sides that are on the outside themselves move along
            ...(getIndex(before, from) === undefined ? [createLine(mix(from, before, 0.5), from)] : []),
            ...(getIndex(to, after) === undefined ? [createLine(mix(to, after, 0.5), to)] : []),
          ];
      return [{ index, points: points.flat() }];
    })
  );

  const deform = createDeformation(lamp);
  const getAxis = createAxis(lamp);
  const getInside = createAxis({ ...lamp, smoothing: { around, up: Math.min(Math.max(up, 0), 1), bulge } });
  const scale = (z: number) => Math.hypot(...deform([1, 0], z).slice(0, 2));
  const checked = new Set<string>();

  return storeys.some(({ floor, height }) =>
    LEVELS.some((level) => {
      const [low, high] = [lamp.extrusion.insetTop, lamp.extrusion.insetBottom].map((inset) => getCovering(height, inset, MINIMUM_VERTICAL_COVERING, 0.45));
      const t = low + (1 - low - high) * level;
      const z = floor + t * height;
      const [[ax, ay], [bx, by]] = [getAxis(z), getInside(z)];
      // turns a point of the inside to where the outside would have it
      const length = ax * ax + ay * ay;
      const [cos, sin] = isTurned ? [(ax * bx + ay * by) / length, (ax * by - ay * bx) / length] : [1, 0];
      const out = bulge * BULGE * height * 4 * t * (1 - t);
      const size = Math.min(scale(z), 1);
      const key = [cos, sin, out, size].map((x) => x.toFixed(3)).join();
      if (checked.has(key)) return false;
      checked.add(key);

      const lines = sides.map((side) => getLine(side, out));
      return walls.some(({ index, points }) => {
        const n = sides.length;
        const line = [...lines[(index + n - 1) % n], ...lines[index].slice(1), ...lines[(index + 1) % n].slice(1)];
        return points.some(([x, y]) => getDepth(line, [cos * x - sin * y, sin * x + cos * y]) * size < MINIMUM_WALL);
      });
    })
  );
};

import { createFootprint, getOutlines } from './footprints';
import { Lamp, Shade } from './lamp';
import type { Triangle } from './lampMesh';
import { createDeformation, getFloors } from './shape';
import { len, mix, polar, range, sub, V } from './vector';

const MINIMUM_SIDES = 180;
const POINTS_PER_BUMP = 6;
const LEVEL_HEIGHT = 5;
// steeper bumps would make the wall too thin
const MAXIMUM_DEPTH = 0.3;

type ActiveShade = Exclude<Shade, { type: 'none' }>;
type Rings = { inside: V[]; outside: V[] };

/** Distance from the axis to the outline in every direction */
const getRadii = (outline: V[], sides: number): number[] => {
  const step = (Math.PI * 2) / sides;
  const radii = range(sides).map((i) => {
    const direction = polar(1, i * step);
    return Math.max(
      0,
      ...outline.map((a, j) => {
        const side = sub(outline[(j + 1) % outline.length], a);
        const determinant = direction[0] * side[1] - direction[1] * side[0];
        if (Math.abs(determinant) < 1e-9) return 0;
        const along = (a[0] * direction[1] - a[1] * direction[0]) / determinant;
        return along < -1e-9 || along > 1 + 1e-9 ? 0 : (a[0] * side[1] - a[1] * side[0]) / determinant;
      })
    );
  });
  // a corner between two directions counts for both of them
  outline.forEach((p) => {
    const i = Math.floor(((Math.atan2(p[1], p[0]) + Math.PI * 2) % (Math.PI * 2)) / step);
    [i, i + 1].forEach((j) => (radii[j % sides] = Math.max(radii[j % sides], len(p))));
  });
  return radii;
};

/** Mean over a part of the circle around every direction */
const blur = (values: number[], width: number): number[] => {
  const n = values.length;
  const half = Math.min(Math.round((width * n) / 2), Math.floor((n - 1) / 2));
  let sum = range(half * 2 + 1).reduce((total, i) => total + values[(i - half + n) % n], 0);
  return values.map((_, i) => {
    const mean = sum / (half * 2 + 1);
    sum += values[(i + half + 1) % n] - values[(i - half + n) % n];
    return mean;
  });
};

/** Radii of a line that stays at least the distance away from the outline and is as round as asked for */
const getShadeRadii = (radii: number[], { distance, smoothness }: ActiveShade): number[] => {
  const n = radii.length;
  // next to a corner the shade needs to stay away from that corner as well
  const wide = radii.map((r, i) => {
    const reach = Math.min(Math.ceil((Math.atan2(distance, Math.max(r, 1)) / (Math.PI * 2)) * n), Math.floor(n / 4));
    return Math.max(...range(reach * 2 + 1).map((j) => radii[(i + j - reach + n) % n]));
  });
  const smooth = blur(blur(wide, smoothness), smoothness / 2);
  const missing = Math.max(...wide.map((r, i) => r - smooth[i]));
  return smooth.map((r) => r + missing + distance);
};

/** Height of a bump, from 0 to 1, for a direction and a part of the height */
const getBump = (shade: ActiveShade, angle: number, t: number): number => {
  switch (shade.type) {
    case 'plain':
      return 0;
    case 'ribs':
      return Math.cos(shade.count * angle) / 2 + 0.5;
    case 'waves':
      return Math.cos(shade.count * angle + Math.PI * 2 * shade.rows * t) / 2 + 0.5;
    case 'dimples':
      return (Math.cos(shade.count * angle) / 2 + 0.5) * (Math.cos(Math.PI * 2 * shade.rows * t) / 2 + 0.5);
  }
};

const getDepth = (shade: ActiveShade, radius: number, height: number): number => {
  if (shade.type === 'plain') return 0;
  const width = (Math.PI * 2 * radius) / shade.count;
  return Math.min(shade.depth, width * MAXIMUM_DEPTH, shade.type === 'ribs' ? Infinity : (height / shade.rows) * MAXIMUM_DEPTH);
};

/** Creates the method that gives the inside and outside of the shade at a height, undefined without a shade */
export const createShadeRings = (lamp: Lamp, pointsPerBump = POINTS_PER_BUMP): ((z: number) => Rings) | undefined => {
  const { shade } = lamp;
  if (!shade || shade.type === 'none') return undefined;

  const floors = getFloors(lamp.heights);
  const sides = Math.max(MINIMUM_SIDES, shade.type === 'plain' ? 0 : shade.count * pointsPerBump);
  const outline = getOutlines(createFootprint(lamp).cells)[0];
  const radii = getRadii(outline, sides);
  const deform = createDeformation(lamp);
  const height = floors[floors.length - 1];

  // the walls of a lamp that isn't smooth are straight between two floors, so the shade has to follow those
  const getAxis = (z: number): V => {
    if (lamp.preProcessing?.smooth) return deform([1, 0], z);
    const i = Math.max(floors.findIndex((floor) => floor >= z) - 1, 0);
    return mix(deform([1, 0], floors[i]), deform([1, 0], floors[i + 1]), (z - floors[i]) / (floors[i + 1] - floors[i]));
  };

  return (z) => {
    const [x, y] = getAxis(z);
    const [scale, turn] = [Math.hypot(x, y), Math.atan2(y, x)];
    const inner = getShadeRadii(radii.map((r) => r * scale), shade);
    const depth = getDepth(shade, Math.min(...inner), height);
    const angles = range(sides).map((i) => (i / sides) * Math.PI * 2);
    const bumped = angles.map((angle, i) => inner[i] + depth * getBump(shade, angle, z / height));
    const createRing = (offset: number) => angles.map((angle, i) => [...polar(bumped[i] + offset, angle + turn), z]);
    return { inside: createRing(0), outside: createRing(shade.thickness) };
  };
};

/** Thin wall around the lamp, open at the top and standing on the base. Without a shade this is empty */
export const createShadeMesh = (lamp: Lamp, pointsPerBump = POINTS_PER_BUMP): Triangle[] => {
  const { shade } = lamp;
  const getRings = createShadeRings(lamp, pointsPerBump);
  if (!shade || !getRings) return [];

  const floors = getFloors(lamp.heights);
  const height = floors[floors.length - 1];
  const rows = shade.type === 'waves' || shade.type === 'dimples' ? shade.rows * pointsPerBump : 0;
  const count = Math.max(Math.ceil(height / LEVEL_HEIGHT), rows);
  const levels = [...range(count + 1).map((i) => (i / count) * height), ...floors]
    .sort((a, b) => a - b)
    .filter((z, i, all) => i === 0 || z - all[i - 1] > 1e-3);
  const rings = levels.map(getRings);

  const connect = (a: V[], b: V[]): Triangle[] =>
    a.flatMap((p, i): Triangle[] => {
      const j = (i + 1) % a.length;
      return [
        [p, a[j], b[j]],
        [p, b[j], b[i]],
      ];
    });
  const [first, last] = [rings[0], rings[rings.length - 1]];
  return [
    ...connect(first.inside, first.outside),
    ...rings.slice(1).flatMap((ring, i) => [...connect(rings[i].outside, ring.outside), ...connect(ring.inside, rings[i].inside)]),
    ...connect(last.outside, last.inside),
  ];
};

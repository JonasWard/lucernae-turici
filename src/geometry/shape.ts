import { Heights, Lamp, Method } from './lamp';
import { mix, polar, range, V } from './vector';

const getStoryHeight = (method: Method, i: number, base: number): number => {
  switch (method.type) {
    case 'none':
      return base;
    case 'incremental':
      return 1 + i * method.angle + base;
    case 'sin':
      return base * (method.min + (method.max - method.min) * (Math.sin(method.period * i + (method.phaseShift * Math.PI) / 180) / 2 + 0.5));
  }
};

/** The heights of all the floors, starting from 0 */
export const getFloors = ({ storyCount, method, totalHeight, baseHeight }: Heights): number[] => {
  const heights = range(storyCount).map((i) => getStoryHeight(method, i, baseHeight ?? 1));
  // no story can disappear, when all of them would they become equal
  const minimum = Math.max(...heights) * 1e-3 || 1;
  const floors = [0];
  heights.forEach((height, i) => floors.push(floors[i] + Math.max(height, minimum)));
  if (totalHeight === undefined) return floors;
  return floors.map((z) => (z * totalHeight) / floors[storyCount]);
};

const getAngle = (method: Method, z: number, min = 0, delta = 1): number => {
  switch (method.type) {
    case 'none':
      return 1;
    case 'incremental':
      return (method.angle * z) / (method.total * 10);
    case 'sin':
      return min + delta * Math.PI * 2 * (z / method.period + method.phaseShift + 0.25);
  }
};

const getRange = (method: Method): [number, number] => (method.type === 'sin' ? [method.min, method.max - method.min] : [0, 1]);

// below this part of its width a lamp can't be made
const MINIMUM_SCALE = 0.1;

/**
 * Warp and twist the way versions 0 and 1 did it, only here to keep the lamps of existing links as they are
 * @returns cos and sin parts of the transformation at a height
 */
const getLegacyDeformation = (warp: Method, twist: Method, z: number): [number, number] => {
  const twistAngle = getAngle(twist, z, ...getRange(twist));
  const [cos, sin] = [Math.cos(twistAngle), Math.sin(twistAngle)];
  if (warp.type === 'none') return [cos, sin];

  const [min, delta] = getRange(warp);
  const absolute = warp.absolute ? 1 : 0;
  const wave = Math.sin(getAngle(warp, z)) / 2;
  // a negative width is the same as a positive one that is turned around
  if (twist.type === 'none') return [Math.max(Math.abs(min + (delta * wave + 0.5 + absolute) * delta), MINIMUM_SCALE), 0];

  const scale = (warp.type === 'sin' ? min + (0.5 + wave) * delta : 0) + absolute;
  const direction = [0.5 + cos / 2, 0.5 + sin / 2];
  const length = Math.hypot(...direction);
  return polar(Math.max(length * scale, MINIMUM_SCALE), Math.atan2(direction[1], direction[0])) as [number, number];
};

const getWave = (method: { max: number; min: number; period: number; phaseShift: number }, z: number) =>
  method.min + (method.max - method.min) * (Math.sin(Math.PI * 2 * (z / method.period + method.phaseShift)) / 2 + 0.5);

/** @returns the angle of the twist and the scale of the plan at a height */
const getDeformation = (warp: Method, twist: Method, z: number): [number, number] => {
  const angle = twist.type === 'sin' ? getWave(twist, z) : twist.type === 'incremental' ? getAngle(twist, z) : 0;
  if (warp.type === 'none') return [angle, 1];
  const scale = (warp.type === 'sin' ? getWave(warp, z) : Math.sin(getAngle(warp, z)) / 2 + 0.5) + (warp.absolute ? 1 : 0);
  return [angle, Math.max(scale, MINIMUM_SCALE)];
};

// in these cases the old calculation gives a lamp without any width
const isLegacyCollapsed = (warp: Method, twist: Method) =>
  warp.type !== 'none' && !warp.absolute && (warp.type === 'sin' ? warp.max === 0 && warp.min === 0 : twist.type !== 'none');

export const isDeformed = ({ preProcessing }: Lamp): boolean =>
  Boolean(preProcessing && (preProcessing.warp.type !== 'none' || preProcessing.twist.type !== 'none'));

/** Creates the method that moves a point in plan to its position at height z */
export const createDeformation = (lamp: Lamp): ((p: V, z: number) => V) => {
  const { version, preProcessing } = lamp;
  if (!preProcessing || !isDeformed(lamp)) return ([x, y], z) => [x, y, z];

  const { warp, twist } = preProcessing;
  const isLegacy = version < 2 && !isLegacyCollapsed(warp, twist);

  // a lamp has far more points than heights
  const known = new Map<number, V>();
  const getMatrix = (z: number): V => {
    const matrix =
      known.get(z) ?? (isLegacy ? getLegacyDeformation(warp, twist, z) : polar(...(getDeformation(warp, twist, z).reverse() as [number, number])));
    known.set(z, matrix);
    return matrix;
  };

  return ([x, y], z) => {
    const [cos, sin] = getMatrix(z);
    return [x * cos - y * sin, x * sin + y * cos, z];
  };
};

/** Creates the method that gives where the outside of the lamp goes at a height: the position of the point [1, 0] */
export const createAxis = (lamp: Lamp): ((z: number) => V) => {
  const floors = getFloors(lamp.heights);
  const deform = createDeformation(lamp);
  const up = lamp.smoothing?.up ?? (lamp.preProcessing?.smooth ? 1 : 0);
  if (up === 1) return (z) => deform([1, 0], z);

  // without smoothing the walls are straight between two floors
  return (z) => {
    const i = Math.max(floors.findIndex((floor) => floor >= z - 1e-9) - 1, 0);
    const line = mix(deform([1, 0], floors[i]), deform([1, 0], floors[i + 1]), (z - floors[i]) / (floors[i + 1] - floors[i]));
    return up === 0 ? line : mix(line, deform([1, 0], z), up);
  };
};

import { Heights, Lamp, Method } from './lamp';
import { range, V } from './vector';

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
  if (twist.type === 'none') return [min + (delta * wave + 0.5 + absolute) * delta, 0];

  const scale = (warp.type === 'sin' ? min + (0.5 + wave) * delta : 0) + absolute;
  return [(0.5 + cos / 2) * scale, (0.5 + sin / 2) * scale];
};

/** Creates the method that moves a point in plan to its position at height z */
export const createDeformation = ({ preProcessing }: Lamp): ((p: V, z: number) => V) => {
  if (!preProcessing || (preProcessing.warp.type === 'none' && preProcessing.twist.type === 'none')) return ([x, y], z) => [x, y, z];

  return ([x, y], z) => {
    const [cos, sin] = getLegacyDeformation(preProcessing.warp, preProcessing.twist, z);
    return [x * cos - y * sin, x * sin + y * cos, z];
  };
};

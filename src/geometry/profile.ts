import { Extrusion } from './lamp';
import { range, V } from './vector';

/**
 * Quarter of an arch in the unit square, from the side [1, 0] to the top [0, 1]
 * @param pointedness - part of a quarter circle that is used, below .05 this becomes a straight line
 */
const createArch = (divisions: number, pointedness = 1): V[] => {
  const angle = (Math.PI / 2) * pointedness;
  const point = (t: number): V =>
    pointedness < 0.05 ? [t, t] : [(Math.cos(angle * t) - Math.cos(angle)) / (1 - Math.cos(angle)), Math.sin(angle * t) / Math.sin(angle)];

  return range(divisions + 1).map((i) => (i === 0 ? [1, 0] : i === divisions ? [0, 1] : point(i / divisions)));
};

// every step of the main arch gets its own smaller arch
const createNestedArch = (main: V[], small: V[]): V[] =>
  main.flatMap((a, i) => {
    const b = main[i + 1];
    return b ? [a, ...small.slice(1, -1).map(([u, v]) => [b[0] + u * (a[0] - b[0]), a[1] + v * (b[1] - a[1])])] : [a];
  });

/**
 * Half of the outline of an opening, u goes from the middle to the side and v from the bottom to the top
 * @returns the part along the bottom and the part along the side and the top
 */
export const createProfile = (extrusion: Extrusion, divisions: number): { bottom: V[]; top: V[] } => {
  const flatBottom = [[0, 0], [1, 0]]; // prettier-ignore
  if (extrusion.type === 'square') return { bottom: flatBottom, top: [[1, 1], [0, 1]] }; // prettier-ignore

  const start = 1 - extrusion.radiusTop;
  const placeOnTop = (arch: V[]) => arch.map(([u, v]) => [u, start + v * extrusion.radiusTop]);

  switch (extrusion.type) {
    case 'nested': {
      const main = createArch(extrusion.divisionCount, extrusion.pointedness);
      const small = createArch(extrusion.divisionResolution, extrusion.divisionPointedness);
      return { bottom: flatBottom, top: placeOnTop(createNestedArch(main, small)) };
    }
    case 'gothic':
      return { bottom: flatBottom, top: placeOnTop(createArch(divisions, extrusion.pointedness)) };
    case 'arc':
      return { bottom: flatBottom, top: placeOnTop(createArch(divisions)) };
    case 'ellipse': {
      const arch = createArch(divisions);
      const mirrored = arch
        .slice(1, -1)
        .reverse()
        .map(([u, v]) => [u, start - v * start]);
      return { bottom: [[0, 0], ...mirrored], top: placeOnTop(arch) };
    }
  }
};

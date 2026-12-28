import { Loop, wave } from '../explore';

export type ShadeSetting = 'distance' | 'roundness' | 'bumps';

export interface ShadePreset {
  type: 'plain' | 'ribs' | 'waves' | 'dimples';
  count: number;
  rows: number;
  /** millimetres, when bumps is 1 */
  depth: number;
}

export interface ShadeLoop extends Loop<ShadeSetting> {
  presets: ShadePreset[];
  /** closer than this to both ends of the loop there is no shade */
  gap: number;
}

/** Links refer to this loop. Never change it once it is published, add a new one instead */
export const shadeLoop0: ShadeLoop = {
  gap: 4,
  settings: {
    distance: (u) => 0.12 + 0.35 * wave(2 * u),
    roundness: (u) => 0.15 + 0.7 * wave(3 * u + 0.1),
    bumps: (u) => wave(u) * (0.6 + 0.4 * wave(4 * u)),
  },
  presets: [
    { type: 'plain', count: 12, rows: 4, depth: 2 },
    { type: 'ribs', count: 16, rows: 4, depth: 6 },
    { type: 'ribs', count: 40, rows: 5, depth: 4 },
    { type: 'waves', count: 24, rows: 3, depth: 6 },
    { type: 'waves', count: 9, rows: 2, depth: 10 },
    { type: 'dimples', count: 12, rows: 6, depth: 9 },
    { type: 'dimples', count: 24, rows: 12, depth: 6 },
  ],
  // prettier-ignore
  pace: [
    0, 3.92, 10.12, 14.65, 16.91, 18.61, 20.32, 21.79, 23.15, 24.51, 26.17, 27.92, 31.66, 33.35,
    35.02, 36.36, 37.6, 39.14, 40.37, 41.68, 43.16, 44.61, 46, 47.33, 48.46, 49.82, 51.14, 52.28,
    53.46, 55.3, 57.93, 61.2, 62.02, 64.28, 65.12, 66.88, 68.74, 70.47, 72.72, 74.36, 76.32, 78,
    79.86, 81.65, 83.45, 86.93, 89.91, 96.08, 100,
  ],
};

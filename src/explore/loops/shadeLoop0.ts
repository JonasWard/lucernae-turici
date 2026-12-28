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
    0, 3.91, 9.93, 14.67, 17.23, 19.04, 20.9, 22.46, 23.99, 25.65, 27.49, 30.65, 32.81, 34.4,
    35.75, 37.07, 38.39, 39.76, 40.85, 42.28, 43.67, 45, 46.33, 47.57, 48.67, 49.93, 51.17, 52.29,
    53.41, 55.02, 56.66, 60.97, 61.72, 62.64, 64.62, 66.27, 67.36, 70.02, 72.03, 73.69, 75.94, 77.56,
    79.24, 80.89, 83.09, 86.5, 90.15, 96.09, 100,
  ],
};

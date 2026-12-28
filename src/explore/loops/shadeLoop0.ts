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
  pace: [0, 100],
};

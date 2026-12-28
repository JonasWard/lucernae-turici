import { Loop, wave } from '../explore';

export type LampSetting = 'openness' | 'detail' | 'movement' | 'height';

export interface LampPreset {
  plan: 'star' | 'cylinder' | 'hexGrid' | 'squareGrid';
  opening: 'arc' | 'ellipse' | 'gothic';
  /** millimetres */
  radius: number;
  /** part of the radius */
  hole: number;
  /** how far the points and the gaps of a star are moved, in parts of the radius */
  points: number;
  gaps: number;
  /** part of the opening */
  arch: number;
  roundness: number;
  /** how much taller each storey is than the one below */
  growth: number;
  /** at full movement: how much of the width disappears in the waist, how often and where it starts */
  waist: number;
  waves: number;
  start: number;
  /** radians over the whole height at full movement */
  twist: number;
}

export interface LampLoop extends Loop<LampSetting> {
  presets: LampPreset[];
}

/** Links refer to this loop. Never change it once it is published, add a new one instead */
export const lampLoop0: LampLoop = {
  // every wave goes up and down a whole number of times, so the end of the loop is its start
  settings: {
    openness: (u) => 0.35 + 0.5 * wave(3 * u + 0.2),
    detail: (u) => 0.2 + 0.6 * wave(2 * u + 0.05),
    movement: (u) => wave(3 * u) * (0.45 + 0.55 * wave(u)),
    height: (u) => 0.3 + 0.45 * wave(2 * u + 0.3),
  },
  // neighbours look alike, because the kind of plan and opening can only change at once
  // prettier-ignore
  presets: [
    { plan: 'star', opening: 'gothic', radius: 38, hole: 0.2, points: 0, gaps: 0, arch: 0.4, roundness: 0.35, growth: 0.3, waist: 0.1, waves: 1, start: 0, twist: 0.6 },
    { plan: 'star', opening: 'gothic', radius: 42, hole: 0.3, points: 0.22, gaps: -0.1, arch: 0.5, roundness: 0.5, growth: 0.15, waist: 0.2, waves: 1, start: 0.1, twist: 1.8 },
    { plan: 'star', opening: 'arc', radius: 44, hole: 0.35, points: 0.1, gaps: 0.1, arch: 0.5, roundness: 0.5, growth: 0.05, waist: 0.4, waves: 1, start: 0.35, twist: 0.8 },
    { plan: 'cylinder', opening: 'ellipse', radius: 45, hole: 0.3, points: 0, gaps: 0, arch: 0.5, roundness: 0.5, growth: 0, waist: 0.45, waves: 1, start: 0.6, twist: 0.2 },
    { plan: 'cylinder', opening: 'arc', radius: 46, hole: 0.3, points: 0, gaps: 0, arch: 0.6, roundness: 0.5, growth: 0.1, waist: 0.35, waves: 2, start: 0.5, twist: 0.5 },
    { plan: 'hexGrid', opening: 'gothic', radius: 48, hole: 0.3, points: 0, gaps: 0, arch: 0.6, roundness: 0.45, growth: 0.2, waist: 0.25, waves: 1, start: 0.8, twist: 0.9 },
    { plan: 'hexGrid', opening: 'gothic', radius: 46, hole: 0.3, points: 0, gaps: 0, arch: 0.7, roundness: 0.3, growth: 0.1, waist: 0.15, waves: 1, start: 0.9, twist: 1.6 },
    { plan: 'squareGrid', opening: 'arc', radius: 42, hole: 0.25, points: 0, gaps: 0, arch: 0.5, roundness: 0.4, growth: 0.25, waist: 0.2, waves: 1, start: 1, twist: 1.1 },
  ],
  pace: [0, 100],
};

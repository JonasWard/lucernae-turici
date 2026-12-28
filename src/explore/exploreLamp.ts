import { Extrusion, Footprint, Lamp, Shade } from '../geometry/lamp';
import { createReader, getSettings, Place, Settings } from './explore';
import { lampLoops, shadeLoops } from './loops';
import { LampPreset, LampSetting } from './loops/lampLoop0';
import { ShadeSetting } from './loops/shadeLoop0';

/** A lamp described by a place on both loops */
export interface Explore {
  lamp: Place<LampSetting>;
  shade: Place<ShadeSetting>;
}

export const NO_LAMP_OFFSETS: Settings<LampSetting> = { openness: 0, detail: 0, movement: 0, height: 0 };
export const NO_SHADE_OFFSETS: Settings<ShadeSetting> = { distance: 0, roundness: 0, bumps: 0 };

export const getDefaultExplore = (): Explore => ({
  lamp: { loop: lampLoops.length - 1, position: 0, offsets: NO_LAMP_OFFSETS },
  shade: { loop: shadeLoops.length - 1, position: 0, offsets: NO_SHADE_OFFSETS },
});

const getRandomOffsets = <Name extends string>(offsets: Settings<Name>): Settings<Name> =>
  Object.fromEntries(Object.keys(offsets).map((name) => [name, Number((Math.random() * 0.5 - 0.25).toFixed(2))])) as Settings<Name>;

/** A random lamp, about half of the time with a shade */
export const createSurprise = (): Explore => {
  const { lamp, shade } = getDefaultExplore();
  const hasShade = Math.random() < 0.5;
  return {
    lamp: { ...lamp, position: Math.random() * 100, offsets: getRandomOffsets(lamp.offsets) },
    shade: hasShade ? { ...shade, position: 10 + Math.random() * 80, offsets: getRandomOffsets(shade.offsets) } : shade,
  };
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Read = (getValue: (preset: LampPreset) => number) => number;

const createPlan = (plan: LampPreset['plan'], radius: number, detail: number, read: Read): Footprint => {
  const hole = radius * read((p) => p.hole);
  const sides = Math.round(mix(4, 10, detail));
  const cells = Math.round(mix(2, 4, detail));
  const rims = { shellThickness: 1, bufferInside: 2, bufferOutside: 2 };

  switch (plan) {
    case 'star':
      return {
        type: 'malculmius',
        circleRadius: radius,
        circleDivisions: sides,
        angleSplit: 0.5,
        offsetA: radius * read((p) => p.points),
        offsetB: radius * read((p) => p.gaps),
        innerRadius: hole,
      };
    case 'cylinder': {
      const ring = (radius - hole - 2) / 2;
      return { type: 'cylinder', bufferInside: 2, radius0: hole, radius1: ring, radius2: ring, bufferOutside: 2, segments: sides * 2 };
    }
    case 'hexGrid':
      return { type: 'hexGrid', size: (radius - 2) / (Math.sqrt(3) * (cells - 1) + 1), xCount: cells, yCount: 0, ...rims };
    case 'squareGrid':
      return { type: 'squareGrid', size: ((radius - 2) * 1.75) / (cells + 1), xCount: cells + 1, yCount: 0, ...rims };
  }
};

const createShade = (place: Place<ShadeSetting>): Shade => {
  const loop = shadeLoops[place.loop];
  if (place.position < loop.gap || place.position > 100 - loop.gap) return { type: 'none' };
  const { distance, roundness, bumps } = getSettings(loop, place);
  const { closest, read } = createReader(loop.presets, place.position);
  const shape = { distance: mix(2, 20, distance), smoothness: roundness, thickness: 0.8 };
  const depth = bumps * read((p) => p.depth);
  if (closest.type === 'plain' || depth < 0.5) return { type: 'plain', ...shape };
  const count = Math.round(read((p) => p.count));
  if (closest.type === 'ribs') return { type: 'ribs', ...shape, count, depth };
  return { type: closest.type, ...shape, count, rows: Math.round(read((p) => p.rows)), depth };
};

/** Values still have to be rounded to what fits in a link */
export const createExploredLamp = ({ lamp: place, shade }: Explore): Omit<Lamp, 'version'> => {
  const loop = lampLoops[place.loop];
  const { openness, detail, movement, height } = getSettings(loop, place);
  const { closest, read } = createReader(loop.presets, place.position);

  const totalHeight = mix(90, 260, height);
  const waist = movement * read((p) => p.waist);
  // the waist makes a lamp narrower, this keeps the overall size the same
  const radius = read((p) => p.radius) / (1 - waist / 2);
  const inset = mix(0.4, 0.06, openness);
  const insets = { insetTop: inset, insetBottom: inset, insetSides: inset };
  const arch = { radiusTop: read((p) => p.arch), ...insets };
  const extrusion: Extrusion =
    closest.opening === 'gothic' ? { type: 'gothic', ...arch, pointedness: read((p) => p.roundness) } : { type: closest.opening, ...arch };

  return {
    extrusion,
    footprint: createPlan(closest.plan, radius, detail, read),
    heights: {
      totalHeight,
      storyCount: Math.max(Math.round(totalHeight / mix(44, 14, detail)), 2),
      method: { type: 'incremental', total: 2, angle: read((p) => p.growth) },
    },
    base: { sideHeight: 20, sideInnerRadius: 5 },
    preProcessing: {
      warp: { type: 'sin', absolute: false, max: 1, min: 1 - waist, period: totalHeight / read((p) => p.waves), phaseShift: read((p) => p.start) },
      twist: { type: 'incremental', absolute: false, total: 20, angle: (movement * read((p) => p.twist) * 200) / totalHeight },
      smooth: true,
    },
    shade: createShade(shade),
  };
};

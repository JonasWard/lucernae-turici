/** Everything that defines a lamp, all lengths in millimetres */
export interface Lamp {
  version: number;
  extrusion: Extrusion;
  footprint: Footprint;
  heights: Heights;
  base: { sideHeight: number; sideInnerRadius: number };
  preProcessing?: { warp: Method; twist: Method; smooth?: boolean }; // the alpha links don't have these
  shade?: Shade; // since version 3
  smoothing?: Smoothing; // since version 4, before that preProcessing has smooth
}

/** Parts of the way from flat (0) to smooth (1) for the outside, also possible below and above that */
export type Smoothing = { around: number; up: number; bulge: number };

type ShadeShape = { distance: number; smoothness: number; thickness: number };
export type Shade =
  | { type: 'none' }
  | (ShadeShape & { type: 'plain' })
  | (ShadeShape & { type: 'ribs'; count: number; depth: number })
  | (ShadeShape & { type: 'waves' | 'dimples'; count: number; rows: number; depth: number });

type Insets = { insetTop: number; insetBottom: number; insetSides: number };

export type Extrusion = Insets &
  (
    | { type: 'square' }
    | { type: 'arc' | 'ellipse'; radiusTop: number }
    | { type: 'gothic'; radiusTop: number; pointedness: number }
    | { type: 'nested'; radiusTop: number; pointedness: number; divisionPointedness: number; divisionCount: number; divisionResolution: number }
  );

// grids without a shell thickness are the ones from the alpha links, these are laid out as a plain rectangle
export type Grid = {
  type: 'squareGrid' | 'triangleGrid' | 'hexGrid';
  size: number;
  xCount: number;
  yCount: number;
  shellThickness?: number;
  bufferInside?: number;
  bufferOutside?: number;
};
export type Cylinder = {
  type: 'cylinder';
  bufferInside: number;
  radius0: number;
  radius1: number;
  radius2: number;
  bufferOutside: number;
  segments: number;
};
export type Malculmius = {
  type: 'malculmius';
  circleRadius: number;
  circleDivisions: number;
  angleSplit: number;
  offsetA: number;
  offsetB: number;
  innerRadius: number;
};
export type Footprint = { type: 'square'; size: number } | Grid | Cylinder | Malculmius;

// total is in centimetres
export type Method =
  | { type: 'none' }
  | { type: 'incremental'; absolute?: boolean; total: number; angle: number }
  | { type: 'sin'; absolute?: boolean; max: number; min: number; period: number; phaseShift: number };

export type Heights = { storyCount: number; method: Method; totalHeight?: number; baseHeight?: number };

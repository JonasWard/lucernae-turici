import { base64url, bool, densing, DenseField, DenseSchema, fixed, getDefaultData, int, object, schema, undensing, union } from 'densing';
import { createExploredLamp, Explore, NO_LAMP_OFFSETS, NO_SHADE_OFFSETS } from '../explore/exploreLamp';
import { lampLoops, shadeLoops } from '../explore/loops';
import { Lamp } from '../geometry/lamp';
import { fitToFields } from './fields';

// The order and the ranges of the fields are the format of the links, changing any of these breaks all the existing links!

const createInsets = (min: number, max: number) => ['insetTop', 'insetBottom', 'insetSides'].map((name) => fixed(name, min, max, 0.01, 0.25));

const createCylinder = (maxSegments: number) => [
  fixed('bufferInside', 0, 10, 0.1, 2),
  fixed('radius0', 8, 40, 0.1, 12),
  fixed('radius1', 0, 40, 0.1, 12),
  fixed('radius2', 0, 40, 0.1, 12),
  fixed('bufferOutside', 0, 10, 0.1, 2),
  int('segments', 3, maxSegments, 5),
];

const createMethod = (name: string, defaultType: string, sin: DenseField[], shared: DenseField[] = []) =>
  union(name, 'type', { none: [], incremental: [...shared, int('total', 1, 20, 2), fixed('angle', 0, 15, 0.01, 5)], sin: [...shared, ...sin] }, defaultType);

// version 0
const createAlphaSchema = (): DenseSchema => {
  const createGrid = () => [fixed('size', 8, 120, 1, 20), int('xCount', 1, 20, 3), int('yCount', 1, 20, 3)];
  const createArch = () => [fixed('radiusTop', 0.1, 0.5, 0.01, 0.35), ...createInsets(0.1, 0.5)];
  const createSin = (phaseShift: DenseField) => [fixed('max', 0, 15, 0.1, 4), fixed('min', 0, 5, 0.01, 1), fixed('period', 0.2, 200, 0.1, 1), phaseShift];

  return schema(
    int('version', 0, 255, 0),
    union('extrusion', 'type', { square: createInsets(0.1, 0.5), arc: createArch(), ellipse: createArch() }),
    union(
      'footprint',
      'type',
      {
        square: [fixed('size', 40, 120, 1, 50)],
        squareGrid: createGrid(),
        triangleGrid: createGrid(),
        hexGrid: createGrid(),
        cylinder: createCylinder(50),
        malculmius: [
          fixed('circleRadius', 10, 80, 0.1, 35),
          int('circleDivisions', 3, 30, 5),
          fixed('angleSplit', 0.01, 0.99, 0.01, 0.5),
          fixed('offsetA', -50, 50, 0.1, 0),
          fixed('offsetB', -50, 50, 0.1, 0),
          fixed('innerRadius', 4, 40, 0.1, 5),
        ],
      },
      'malculmius'
    ),
    object(
      'heights',
      fixed('baseHeight', 12, 200, 1, 15),
      int('storyCount', 2, 20, 7),
      createMethod('method', 'incremental', createSin(fixed('phaseShift', 0, 360, 1, 0)))
    ),
    object('base', fixed('sideHeight', 10, 200, 1, 20), fixed('sideInnerRadius', 0, 40, 0.1, 5)),
    createMethod('postProcessing', 'incremental', createSin(fixed('phaseShift', 0, 90, 0.1, 4))) // never had an effect
  );
};

const createShade = () => {
  const shape = () => [fixed('distance', 1, 20, 0.5, 5), fixed('smoothness', 0, 1, 0.05, 0.5), fixed('thickness', 0.4, 3, 0.1, 0.8)];
  const [count, rows, depth] = [int('count', 3, 60, 12), int('rows', 1, 20, 8), fixed('depth', 0.5, 10, 0.5, 2)];
  return union('shade', 'type', {
    none: [],
    plain: shape(),
    ribs: [...shape(), count, depth],
    waves: [...shape(), count, rows, depth],
    dimples: [...shape(), count, rows, depth],
  });
};

/**
 * Versions 1 and 2 only differ in how the shape gets calculated
 * @param isLatest - version 3 and later, these also have a shade and smooth curves
 * @param smooth - the field for the smooth curves within the width and twist, since version 5 smoothing is a group of its own
 */
const createBetaFields = (isLatest: boolean, smooth: DenseField[] = isLatest ? [bool('smooth')] : []): DenseField[] => {
  const createGrid = () => [
    fixed('size', 8, 120, 1, 20),
    int('xCount', 1, 16, 3),
    int('yCount', 0, 8, 0),
    int('shellThickness', 0, 3, 0),
    fixed('bufferInside', 0, 10, 0.1, 2),
    fixed('bufferOutside', 0, 10, 0.1, 2),
  ];
  const createArch = (maxRadius: number) => [fixed('radiusTop', 0.2, maxRadius, 0.01, 0.35), ...createInsets(0.01, 0.45)];
  const createShapeMethod = (name: string) =>
    createMethod(
      name,
      'none',
      [fixed('max', 0, 4, 0.1, 1), fixed('min', 0, 4, 0.01, 1), fixed('period', 2, 2000, 1, 500), fixed('phaseShift', 0, 1, 0.01, 0)],
      [bool('absolute')]
    );

  return [
    int('version', 0, 255, isLatest ? 3 : 1),
    union(
      'extrusion',
      'type',
      {
        square: createInsets(0.01, 0.45),
        arc: createArch(1),
        ellipse: createArch(0.8),
        gothic: [...createArch(0.8), fixed('pointedness', 0.1, 0.5, 0.01, 0.25)],
        nested: [
          ...createArch(1),
          fixed('pointedness', 0, 1, 0.01, 1),
          fixed('divisionPointedness', 0, 1, 0.01, 1),
          int('divisionCount', 1, 10, 1),
          int('divisionResolution', 1, 32, 1),
        ],
      },
      'gothic'
    ),
    union(
      'footprint',
      'type',
      {
        square: [fixed('size', 40, 120, 1, 50)],
        squareGrid: createGrid(),
        triangleGrid: createGrid(),
        hexGrid: createGrid(),
        cylinder: createCylinder(20),
        malculmius: [
          fixed('circleRadius', 10, 55, 0.1, 35),
          int('circleDivisions', 3, 20, 5),
          fixed('angleSplit', 0.1, 0.9, 0.01, 0.5),
          fixed('offsetA', -20, 20, 0.1, 0),
          fixed('offsetB', -20, 20, 0.1, 0),
          fixed('innerRadius', 4, 40, 0.1, 5),
        ],
      },
      'malculmius'
    ),
    object(
      'heights',
      fixed('totalHeight', 50, 300, 1, 150),
      int('storyCount', 1, 20, 7),
      createMethod('method', 'incremental', [
        fixed('max', 0, 4, 0.1, 1),
        fixed('min', 0, 4, 0.01, 1),
        fixed('period', 0.2, 200, 0.1, 1),
        fixed('phaseShift', 0, 360, 1, 0),
      ])
    ),
    object('base', fixed('sideHeight', 10, 100, 1, 20), fixed('sideInnerRadius', 0, 20, 0.1, 5)),
    object('preProcessing', createShapeMethod('warp'), createShapeMethod('twist'), ...smooth),
    ...(isLatest ? [createShade()] : []),
  ];
};

/** The fields of the panels, for version 4 these are the manual half of the link */
const [alpha, beta, manual] = [createAlphaSchema(), schema(...createBetaFields(false)), schema(...createBetaFields(true))];

const createPlace = (name: string, settings: string[]) =>
  object(name, int('loop', 0, 63), fixed('position', 0, 100, 0.01), object('offsets', ...settings.map((setting) => fixed(setting, -1, 1, 0.01, 0))));

/** Version 4 stores one of two descriptions: the places on the loops of the explorer, or all the values */
const latest = schema(
  int('version', 0, 255, 4),
  union('source', 'type', {
    explore: [createPlace('lamp', Object.keys(NO_LAMP_OFFSETS)), createPlace('shade', Object.keys(NO_SHADE_OFFSETS))],
    manual: createBetaFields(true).slice(1),
  })
);

/** Version 5 is only for lamps by hand, the explorer stays with version 4 */
const smoothed = schema(
  int('version', 0, 255, 5),
  ...createBetaFields(true, []).slice(1),
  object('smoothing', fixed('around', -1, 2, 0.05, 0), fixed('up', -1, 2, 0.05, 0), fixed('bulge', -1, 1, 0.05, 0))
);

const schemas = [alpha, beta, beta, manual, latest, smoothed];

const getLinkSchema = (version: number): DenseSchema => {
  if (!schemas[version]) throw new Error(`unknown version ${version}`);
  return schemas[version];
};

/** The fields to edit a lamp by hand */
export const getSchema = (version: number): DenseSchema => (version === 4 ? manual : getLinkSchema(version));

// the first 8 bits are the version
const readVersion = (link: string) => base64url.indexOf(link[0]) * 4 + (base64url.indexOf(link[1]) >> 4);

// rounded, because by hand you have to get the very same numbers
const createLamp = (explore: Explore) => fitToFields(manual, manual.fields, { version: 4, ...createExploredLamp(explore) }) as Lamp;

/** @returns the lamp, and its place on the loops when that is what the link describes */
export const readLink = (link: string): { lamp: Lamp; explore?: Explore } => {
  const data = undensing(getLinkSchema(readVersion(link)), link);
  if (data.version !== 4) return { lamp: data };
  const { type, ...values } = data.source;
  if (type === 'manual') return { lamp: { version: 4, ...values } };
  if (!lampLoops[values.lamp.loop] || !shadeLoops[values.shade.loop]) throw new Error('unknown loop');
  return { lamp: createLamp(values), explore: values };
};

export const writeLink = (lamp: Lamp): string => {
  const { version, ...values } = lamp;
  return densing(getLinkSchema(version), version === 4 ? { version, source: { type: 'manual', ...values } } : lamp);
};

export const writeExploreLink = ({ lamp, shade }: Explore): string => {
  const source = { type: 'explore', lamp, shade };
  const [, field] = latest.fields;
  return densing(latest, { version: 4, source: fitToFields(latest, [field], { source }).source });
};

export const getDefaultLamp = (): Lamp => ({ ...getDefaultData(manual), version: 4 });

/** Lamps of version 2 and 3 stay exactly the same, version 1 lamps get the improved shapes */
export const upgradeLamp = (lamp: Lamp): Lamp => {
  const { preProcessing, shade } = getDefaultLamp();
  return { shade, ...lamp, version: 4, preProcessing: { ...preProcessing, ...lamp.preProcessing } as Lamp['preProcessing'] };
};

/** Gives a lamp the smoothing of version 5. Only walls that are twisted but not smooth can change a bit, where they have their minimum thickness */
export const addSmoothing = (lamp: Lamp): Lamp => {
  const { preProcessing, ...values } = upgradeLamp(lamp);
  const { warp, twist, smooth } = preProcessing!;
  return { ...values, version: 5, preProcessing: { warp, twist }, smoothing: { around: 0, up: smooth ? 1 : 0, bulge: 0 } };
};

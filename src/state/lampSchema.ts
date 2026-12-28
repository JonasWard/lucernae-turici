import { base64url, bool, densing, DenseField, DenseSchema, fixed, getDefaultData, int, object, schema, undensing, union } from 'densing';
import { Lamp } from '../geometry/lamp';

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
 * @param isLatest - version 3, which also has smooth curves and a shade
 */
const createBetaSchema = (isLatest: boolean): DenseSchema => {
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

  return schema(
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
    object('preProcessing', createShapeMethod('warp'), createShapeMethod('twist'), ...(isLatest ? [bool('smooth')] : [])),
    ...(isLatest ? [createShade()] : [])
  );
};

const [alpha, beta, latest] = [createAlphaSchema(), createBetaSchema(false), createBetaSchema(true)];

export const getSchema = (version: number): DenseSchema => {
  const schemas = [alpha, beta, beta, latest];
  if (!schemas[version]) throw new Error(`unknown version ${version}`);
  return schemas[version];
};

// the first 8 bits are the version
const readVersion = (link: string) => base64url.indexOf(link[0]) * 4 + (base64url.indexOf(link[1]) >> 4);

export const readLink = (link: string): Lamp => undensing(getSchema(readVersion(link)), link);
export const writeLink = (lamp: Lamp): string => densing(getSchema(lamp.version), lamp);
export const getDefaultLamp = (): Lamp => getDefaultData(latest);

/** Version 2 lamps stay exactly the same in version 3, version 1 lamps get the improved shapes */
export const upgradeLamp = (lamp: Lamp): Lamp => {
  const { preProcessing, shade } = getDefaultLamp();
  return { ...lamp, version: 3, preProcessing: { ...preProcessing, ...lamp.preProcessing } as Lamp['preProcessing'], shade };
};

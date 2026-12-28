import { expect, test } from 'bun:test';
import { DenseField, DenseSchema, ObjectField, UnionField } from 'densing';
import { roundTo, switchVariant } from './fields';
import { addSmoothing, getDefaultLamp, getSchema, readLink, upgradeLamp, writeLink } from './lampSchema';
import links from './links.json';

/** The names of the variants of the union at a path like "heights.method" */
const variantNamesOf = (schema: DenseSchema, path: string): string[] => {
  const field = path.split('.').reduce<DenseField | DenseSchema | undefined>((parent, name) => (parent as ObjectField)?.fields.find((f) => f.name === name), schema);
  return Object.keys((field as UnionField).variants);
};

test('existing links keep their values and stay the same', () => {
  (links as [string, ...number[]][]).forEach(([link, ...expected]) => {
    const { lamp } = readLink(link);
    const getValues = (data: object, path = ''): number[] =>
      Object.entries(data).flatMap(([key, value]) => {
        if (typeof value === 'object') return getValues(value, path ? `${path}.${key}` : key);
        if (typeof value === 'string') return variantNamesOf(getSchema(lamp.version), path).indexOf(value);
        return key === 'total' ? value * 10 : Number(value);
      });
    const values = getValues(lamp);
    expect(values.length).toBe(expected.length);
    values.forEach((value, i) => expect(value).toBeCloseTo(expected[i], 3));
    expect(writeLink(lamp)).toBe(link);
  });
});

test('the default lamp fits in a link', () => {
  expect(readLink(writeLink(getDefaultLamp())).lamp).toEqual(getDefaultLamp());
});

test.each(['', 'A', 'hello', '_w', 'AVlM8-n0I_PimApEUnXqFDJCfQAAAA'])('broken link "%s" is refused', (link) => {
  expect(() => readLink(link)).toThrow();
});

test('switching to another type keeps the shared values', () => {
  const schema = getSchema(1);
  const field = schema.fields.find((f) => f.name === 'extrusion') as UnionField;
  const arc = switchVariant(schema, field, { type: 'gothic', radiusTop: 0.6, insetTop: 0.1, insetBottom: 0.2, insetSides: 0.3, pointedness: 0.4 }, 'arc');
  expect(arc).toEqual({ type: 'arc', radiusTop: 0.6, insetTop: 0.1, insetBottom: 0.2, insetSides: 0.3 });
});

test('a version 2 lamp fits in a version 4 link', () => {
  const lamp = { ...getDefaultLamp(), version: 2 };
  expect(readLink(writeLink(upgradeLamp(readLink(writeLink(lamp)).lamp))).lamp).toEqual(getDefaultLamp());
});

test('smoothing fits in a version 5 link', () => {
  const old = getDefaultLamp();
  const lamp = { ...addSmoothing(old), smoothing: { around: 1.35, up: -0.95, bulge: 0.05 } };
  expect(readLink(writeLink(lamp)).lamp).toEqual(lamp);
  expect(addSmoothing(old).smoothing!.up).toBe(0);
  expect(addSmoothing({ ...old, preProcessing: { ...old.preProcessing!, smooth: true } }).smoothing!.up).toBe(1);
});

test.each([
  [5.5, 0.5],
  [0.55, 0.05],
  [0.3, 0.1],
  [12.34, 0.01],
  [7, 1],
])('%d stays the same in steps of %d', (value, step) => expect(roundTo(value, step)).toBe(value));

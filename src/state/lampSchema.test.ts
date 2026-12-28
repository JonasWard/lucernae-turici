import { expect, test } from 'bun:test';
import { UnionField } from 'densing';
import { Lamp } from '../geometry/lamp';
import { morph, switchVariant, variantNamesOf } from './fields';
import { getDefaultLamp, getSchema, readLink, upgradeLamp, writeLink } from './lampSchema';
import links from './links.json';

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

test('every step of the morph is a valid lamp', () => {
  [0, 1, 2, 3].forEach((version) => {
    for (let t = 0; t <= 1; t += 0.01) expect(() => writeLink(morph(getSchema(version), version, t) as Lamp)).not.toThrow();
  });
});

test('a version 2 lamp fits in a version 4 link', () => {
  const lamp = { ...getDefaultLamp(), version: 2 };
  expect(readLink(writeLink(upgradeLamp(readLink(writeLink(lamp)).lamp))).lamp).toEqual(getDefaultLamp());
});

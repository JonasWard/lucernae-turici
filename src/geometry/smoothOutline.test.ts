import { expect, test } from 'bun:test';
import { createOutlineSides } from './smoothOutline';
import { add, mix, polar, range } from './vector';

const hexagon = range(6).map((i) => polar(30, (i / 6) * Math.PI * 2));
const sides = createOutlineSides(hexagon);
const steps = range(11).map((i) => i / 10);

test('a regular outline becomes a circle', () => {
  sides.forEach(({ from, to, offset }) =>
    steps.forEach((t) => expect(Math.abs(Math.hypot(...add(mix(from, to, t), offset(t))) - 30)).toBeLessThan(0.02))
  );
});

test('the corners stay in place, and get the same normal from both sides', () => {
  sides.forEach(({ offset, normal }, i) => {
    [0, 1].forEach((t) => offset(t).forEach((x) => expect(x).toBeCloseTo(0, 9)));
    normal(1).forEach((x, axis) => expect(x).toBeCloseTo(sides[(i + 1) % 6].normal(0)[axis], 9));
    expect(normal(0)).toEqual(hexagon[i].map((x) => expect.closeTo(x / 30, 9)));
  });
});

test('the slope belongs to the offset', () => {
  const [{ offset, offsetSlope }] = createOutlineSides([[0, 0], [20, -5], [30, 25], [4, 18]]); // prettier-ignore
  steps.forEach((t) => offsetSlope(t).forEach((x, axis) => expect(x).toBeCloseTo((offset(t + 1e-5)[axis] - offset(t - 1e-5)[axis]) / 2e-5, 4)));
});

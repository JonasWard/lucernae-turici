import { expect, setDefaultTimeout, test } from 'bun:test';
import { createLampMesh, getVolume, Triangle } from '../geometry/lampMesh';
import { createShadeMesh } from '../geometry/shadeMesh';
import { getWarnings } from '../geometry/getWarnings';
import { readLink, writeExploreLink, writeLink } from '../state/lampSchema';
import { getOffsets, getPositionForSlider, getSettings, getSliderForPosition, Loop, Place } from './explore';
import { Explore, getDefaultExplore, NO_LAMP_OFFSETS, NO_SHADE_OFFSETS } from './exploreLamp';
import { lampLoops, shadeLoops } from './loops';

setDefaultTimeout(60000);

const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count);
const at = (position: number, shadePosition = 0): Explore => ({
  lamp: { loop: 0, position, offsets: NO_LAMP_OFFSETS },
  shade: { loop: 0, position: shadePosition, offsets: NO_SHADE_OFFSETS },
});
const read = (explore: Explore) => readLink(writeExploreLink(explore)).lamp;

const isClosed = (triangles: Triangle[]) => {
  const edges = new Map<string, number>();
  triangles.forEach((t) => {
    const keys = t.map((p) => p.map((x) => Math.round(x * 1e4 + 0.27)).join());
    keys.forEach((key, i) => edges.set(`${key}|${keys[(i + 1) % 3]}`, (edges.get(`${key}|${keys[(i + 1) % 3]}`) ?? 0) + 1));
  });
  return [...edges].every(([edge, count]) => edges.get(edge.split('|').reverse().join('|')) === count);
};

([...lampLoops, ...shadeLoops] as Loop<string>[]).forEach((loop, i) => {
  const place = (position: number, offsets = {}): Place<string> => ({ loop: 0, position, offsets: { ...NO_LAMP_OFFSETS, ...NO_SHADE_OFFSETS, ...offsets } });

  test(`loop ${i} ends where it starts, with a pace that covers all of it`, () => {
    Object.entries(getSettings(loop, place(0))).forEach(([name, v]) => expect(getSettings(loop, place(100))[name]).toBeCloseTo(v, 9));
    expect([loop.pace[0], loop.pace[loop.pace.length - 1]]).toEqual([0, 100]);
    loop.pace.slice(1).forEach((v, j) => expect(v).toBeGreaterThan(loop.pace[j]));
    steps(200).forEach((v) => expect(getSliderForPosition(loop, getPositionForSlider(loop, v))).toBeCloseTo(v, 9));
  });

  test(`loop ${i} keeps the settings when only the position changes`, () => {
    const settings = getSettings(loop, place(20));
    const moved = getSettings(loop, place(70, getOffsets(loop, 70, settings)));
    Object.entries(settings).forEach(([name, v]) => expect(Math.abs(moved[name] - v)).toBeLessThan(0.006));
  });
});

test('every lamp on the loop is printable, and exactly the same by hand', () => {
  steps(400).forEach((u) => {
    const lamp = read(at(u * 100, u * 100));
    expect([u, getWarnings(lamp)]).toEqual([u, []]);
    expect(readLink(writeLink(lamp)).lamp).toEqual(lamp);
  });
});

test('the sizes never jump', () => {
  const getSizes = (u: number) => {
    const { heights, footprint } = read(at(u * 100));
    const corners = footprint.type === 'malculmius' ? footprint.circleRadius : null;
    return [heights.totalHeight as number, corners];
  };
  steps(400).slice(1).forEach((u) => {
    const [[height, radius], [lastHeight, lastRadius]] = [getSizes(u), getSizes(u - 1 / 400)];
    expect(Math.abs(height! - lastHeight!)).toBeLessThan(5);
    if (radius && lastRadius) expect(Math.abs(radius - lastRadius)).toBeLessThan(2);
  });
});

test('lamps are closed, also with the settings at their extremes', () => {
  steps(16).forEach((u, i) => {
    const extreme = (n: number) => (Math.floor(i / 2 ** n) % 2 ? 1 : -1);
    const explore = at(u * 100, u * 100);
    explore.lamp.offsets = { openness: extreme(0), detail: extreme(1), movement: extreme(2), height: extreme(3) };
    explore.shade.offsets = { distance: extreme(1), roundness: extreme(0), bumps: extreme(2) };
    [at(u * 100, u * 100), explore].forEach((e) => {
      const lamp = read(e);
      const body = createLampMesh(lamp, 2);
      expect(getVolume(body)).toBeGreaterThan(0);
      expect(isClosed(body)).toBe(true);
      expect(isClosed(createShadeMesh(lamp))).toBe(true);
    });
  });
});

test('a link keeps the place and the changes', () => {
  const explore = at(12.34, 56.78);
  explore.lamp.offsets = { ...explore.lamp.offsets, movement: 0.25 };
  const link = writeExploreLink(explore);
  expect(readLink(link).explore).toEqual(explore);
  expect(link.length).toBeLessThan(26);
  expect(readLink(writeExploreLink(getDefaultExplore())).explore).toEqual(getDefaultExplore());
  explore.lamp.loop = 63;
  expect(() => readLink(writeExploreLink(explore))).toThrow();
});

test('the loops are the same as when they were published', () => {
  const values = steps(20).map((u) => read(at(getPositionForSlider(lampLoops[0], u), getPositionForSlider(shadeLoops[0], u))));
  expect(Bun.hash(JSON.stringify(values)).toString()).toBe('14899839298822032477');
});

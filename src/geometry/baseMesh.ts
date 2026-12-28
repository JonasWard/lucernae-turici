import { Cell, createFootprint, createOutsideCheck } from './footprints';
import { Lamp } from './lamp';
import { Triangle } from './lampMesh';
import { createDeformation } from './shape';
import { add, len, mean, mix, polar, range, sub, V } from './vector';

const DIVISIONS = 12;

const getArea = (loop: V[]) => loop.reduce((area, [x, y], i) => area + (x * loop[(i + 1) % loop.length][1] - y * loop[(i + 1) % loop.length][0]) / 2, 0);
const toKey = (p: V) => p.map((x) => Math.round(x * 100)).join();

/** The largest of the loops formed by the sides without a neighbour, counterclockwise */
export const getOutline = (cells: Cell[]): V[] => {
  const isOutside = createOutsideCheck(cells);
  const next = new Map<string, V>();
  cells.forEach((cell) => cell.forEach((p, i) => isOutside(cell, i) && next.set(toKey(p), cell[(i + 1) % cell.length])));

  const loops: V[][] = [];
  while (next.size) {
    const loop: V[] = [];
    let key = next.keys().next().value as string;
    while (next.has(key)) {
      const p = next.get(key) as V;
      next.delete(key);
      loop.push(p);
      key = toKey(p);
    }
    loops.push(loop);
  }
  return loops.reduce((a, b) => (getArea(b) > getArea(a) ? b : a));
};

const getDistanceToSide = (p: V, a: V, b: V) => {
  const [d, e] = [sub(b, a), sub(p, a)];
  const t = Math.min(Math.max((d[0] * e[0] + d[1] * e[1]) / (d[0] ** 2 + d[1] ** 2), 0), 1);
  return len(sub(e, d.map((x) => x * t)));
};

/** Plate below the lamp with the outline of the lamp and a round hole for the fitting */
export const createBaseMesh = (lamp: Lamp): Triangle[] => {
  const deform = createDeformation(lamp);
  const outline = getOutline(createFootprint(lamp.footprint)).map((p) => deform(p, 0).slice(0, 2));
  const center = mean(outline);
  const sides = outline.map((p, i): [V, V] => [p, outline[(i + 1) % outline.length]]);
  const radius = Math.min(lamp.base.sideInnerRadius, ...sides.map(([a, b]) => getDistanceToSide(center, a, b) * 0.9));

  const outer = sides.flatMap(([a, b]) => range(DIVISIONS).map((i) => mix(a, b, i / DIVISIONS)));
  // straight towards the center, with a bit of even spacing for the sides that point right at it
  const angles = outer.map((p) => Math.atan2(p[1] - center[1], p[0] - center[0]));
  const inner = angles.map((angle, i) => {
    const even = angles[0] + (i / outer.length) * Math.PI * 2;
    const difference = Math.atan2(Math.sin(even - angle), Math.cos(even - angle));
    return add(center, polar(radius, angle + difference * 0.05));
  });
  const [low, high] = [-lamp.base.sideHeight, 0];

  return outer.flatMap((_, i) => {
    const j = (i + 1) % outer.length;
    const [a, b, c, d] = [outer[i], outer[j], inner[j], inner[i]];
    const at = (p: V, z: number): V => [...p, z];
    const quad = (p: V, q: V, r: V, s: V): Triangle[] => [[p, q, r], [p, r, s]]; // prettier-ignore
    const wall = quad(at(a, low), at(b, low), at(b, high), at(a, high));

    if (radius < 0.5) return [...wall, [at(a, high), at(b, high), at(center, high)], [at(b, low), at(a, low), at(center, low)]] as Triangle[];
    return [
      ...wall,
      ...quad(at(a, high), at(b, high), at(c, high), at(d, high)),
      ...quad(at(b, low), at(a, low), at(d, low), at(c, low)),
      ...quad(at(c, low), at(d, low), at(d, high), at(c, high)),
    ];
  });
};

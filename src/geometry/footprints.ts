import { Cylinder, Grid, Lamp, Malculmius } from './lamp';
import { add, len, mix, polar, range, sub, V } from './vector';

/** Counterclockwise polygon in plan */
export type Cell = V[];

type Row = { x: number; y: number; dx: number; count: number };

const isNearEdge = (i: number, count: number, width: number) => i < width || i >= count - width;

/** Repeats a cell along rows, with a shell only the cells close to the outline are kept */
const lattice = (rows: Row[], cell: (i: number, j: number) => Cell, shell = 0, cellsPerStep = 1): Cell[] =>
  rows.flatMap(({ x, y, dx, count }, j) =>
    range(count)
      .filter((i) => !shell || isNearEdge(j, rows.length, shell) || isNearEdge(i, count, shell * cellsPerStep))
      .map((i) => cell(i, j).map((p) => add(p, [x + i * dx, y])))
  );

const createGrid = ({ type, size, xCount, yCount, shellThickness }: Grid): Cell[] => {
  const isPlain = shellThickness === undefined;
  const h = (size * Math.sqrt(3)) / 2;
  const [plainX, plainY] = [(-size * xCount) / 2, (-size * yCount) / 2];
  const rows = range(isPlain ? yCount : xCount);

  switch (type) {
    case 'squareGrid': {
      const cell = [[0, 0], [size, 0], [size, size], [0, size]]; // prettier-ignore
      const count = isPlain ? xCount : xCount + yCount;
      return lattice(
        rows.map((j) => ({ x: (-size * count) / 2, y: (-size * rows.length) / 2 + size * j, dx: size, count })),
        () => cell,
        shellThickness
      );
    }
    case 'triangleGrid': {
      const up = [[0, 0], [size, 0], [size / 2, h]]; // prettier-ignore
      const down = [[size / 2, 0], [size, h], [0, h]]; // prettier-ignore
      return lattice(
        rows.map((j) =>
          isPlain
            ? { x: plainX, y: plainY + h * j, dx: size / 2, count: 2 * xCount }
            : { x: (size * (j - xCount - yCount)) / 2, y: h * (j - xCount / 2), dx: size / 2, count: 2 * (xCount - j + yCount) - 1 }
        ),
        (i, j) => ((isPlain ? i + j : i) % 2 ? down : up),
        shellThickness,
        2
      );
    }
    case 'hexGrid': {
      const cell = [[h, -size / 2], [h, size / 2], [0, size], [-h, size / 2], [-h, -size / 2], [0, -size]]; // prettier-ignore
      return lattice(
        isPlain
          ? rows.map((j) => ({ x: plainX + h * (1 + (j % 2)), y: plainY + size * (1 + 1.5 * j), dx: 2 * h, count: xCount }))
          : range(2 * xCount - 1)
              .map((j) => j + 1 - xCount)
              .map((j) => ({ x: h * (Math.abs(j) + 2 - 2 * xCount - yCount), y: 1.5 * size * j, dx: 2 * h, count: 2 * xCount - 1 - Math.abs(j) + yCount })),
        () => cell,
        shellThickness
      );
    }
  }
};

const createCylinder = ({ radius0, radius1, radius2, bufferInside, bufferOutside, segments }: Cylinder): Cell[] => {
  const radii = bufferInside >= 0.1 ? [Math.max(radius0 - bufferInside, 1), radius0] : [radius0];
  [radius1, radius2].filter((r) => r >= 1).forEach((r) => radii.push(radii[radii.length - 1] + r));
  if (radius2 >= 0.1 && bufferOutside >= 0.1) radii.push(radii[radii.length - 1] + bufferOutside);
  if (radii.length === 1) radii.unshift(1); // without any other ring the core becomes the lamp

  const at = (i: number, j: number) => polar(radii[j], (Math.PI * 2 * (i % segments)) / segments);
  return range(segments).flatMap((i) => range(radii.length - 1).map((j) => [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]));
};

const createMalculmius = ({ circleRadius, circleDivisions, angleSplit, offsetA, offsetB, ...footprint }: Malculmius): Cell[] => {
  const innerRadius = Math.min(footprint.innerRadius, circleRadius - 0.5);

  // every division is split into two sectors, of which the middle of the outer side is pushed out (or in)
  const createSector = (from: number, to: number, offset: number): Cell[] => {
    const [a, b] = [from, to].map((t) => (Math.PI * 2 * t) / circleDivisions);
    const [inA, inB, outA, outB] = [polar(innerRadius, a), polar(innerRadius, b), polar(circleRadius, a), polar(circleRadius, b)];
    if (Math.abs(offset) < 0.01) return [[inB, inA, outA, outB]];

    // stays outside of the inner side
    const middle = polar(Math.max(len(mix(outA, outB, 0.5)) + offset, len(mix(inA, inB, 0.5)) + 1), (a + b) / 2);
    if (offset > 0) return [[inB, inA, outA, middle, outB]];
    return [
      [inB, inA, middle],
      [middle, inA, outA],
      [outB, inB, middle],
    ];
  };

  return range(circleDivisions).flatMap((i) => [...createSector(i, i + angleSplit, offsetA), ...createSector(i + angleSplit, i + 1, offsetB)]);
};

/** The same for points that are less than a hundredth of a millimetre apart */
export const getPointKey = (p: V) => p.map((x) => Math.round(x * 100)).join();
const getSide = (cell: Cell, i: number): [V, V] => [cell[i], cell[(i + 1) % cell.length]];
const getSideKey = (side: V[]) => side.map(getPointKey).sort().join('|');

/** Creates the method that tells whether side i of a cell (from corner i to i + 1) isn't shared with another cell */
export const createOutsideCheck = (cells: Cell[]) => {
  const counts = new Map<string, number>();
  cells.forEach((cell) =>
    cell.forEach((_, i) => {
      const key = getSideKey(getSide(cell, i));
      counts.set(key, (counts.get(key) ?? 0) + 1);
    })
  );
  return (cell: Cell, i: number) => counts.get(getSideKey(getSide(cell, i))) === 1;
};

const getArea = (loop: V[]) => loop.reduce((area, [x, y], i) => area + (x * loop[(i + 1) % loop.length][1] - y * loop[(i + 1) % loop.length][0]) / 2, 0);

/** The loops formed by the outsides of the cells: first the outline (counterclockwise), then the holes (clockwise) */
export const getOutlines = (cells: Cell[]): V[][] => {
  const isOutside = createOutsideCheck(cells);
  const next = new Map<string, V>();
  cells.forEach((cell) => cell.forEach((p, i) => isOutside(cell, i) && next.set(getPointKey(p), cell[(i + 1) % cell.length])));

  const loops: V[][] = [];
  while (next.size) {
    const loop: V[] = [];
    let key = next.keys().next().value as string;
    while (next.has(key)) {
      const p = next.get(key) as V;
      next.delete(key);
      loop.push(p);
      key = getPointKey(p);
    }
    loops.push(loop);
  }
  return loops.sort((a, b) => getArea(b) - getArea(a));
};

/** Cells along the outside of a loop, for a hole this is the inside of that hole */
const createRim = (loop: V[], width: number): Cell[] => {
  const normals = loop.map((p, i) => {
    const [x, y] = sub(loop[(i + 1) % loop.length], p);
    return [y / len([x, y]), -x / len([x, y])];
  });
  const moved = loop.map((p, i) => {
    const [a, b] = [normals[(i + loop.length - 1) % loop.length], normals[i]];
    return add(p, add(a, b).map((x) => (x * width) / (1 + a[0] * b[0] + a[1] * b[1]))); // prettier-ignore
  });
  return loop.map((p, i) => {
    const j = (i + 1) % loop.length;
    return [loop[j], p, moved[i], moved[j]];
  });
};

/** @returns the cells and those of them that are a rim, these only get an opening from the outside to the inside */
export const createFootprint = ({ footprint, version }: Lamp): { cells: Cell[]; rims: Set<Cell> } => {
  switch (footprint.type) {
    case 'square':
      return { cells: createGrid({ type: 'squareGrid', size: footprint.size, xCount: 1, yCount: 1 }), rims: new Set() };
    case 'malculmius':
      return { cells: createMalculmius(footprint), rims: new Set() };
    case 'cylinder': {
      const cells = createCylinder(footprint);
      const isOutside = createOutsideCheck(cells);
      return { cells, rims: new Set(cells.filter((cell) => range(4).filter((i) => isOutside(cell, i)).length === 1)) };
    }
    default: {
      const cells = createGrid(footprint);
      if (version < 2) return { cells, rims: new Set() };
      const { bufferInside = 0, bufferOutside = 0, size, type } = footprint;
      const maximum = size * (type === 'triangleGrid' ? 0.2 : 0.4); // what fits in a hole of a single cell
      const [outline, ...holes] = getOutlines(cells);
      const rims = [
        ...(bufferOutside >= 0.1 ? createRim(outline, Math.min(bufferOutside, maximum)) : []),
        ...(bufferInside >= 0.1 ? holes.flatMap((hole) => createRim(hole, Math.min(bufferInside, maximum))) : []),
      ];
      return { cells: [...cells, ...rims], rims: new Set(rims) };
    }
  }
};

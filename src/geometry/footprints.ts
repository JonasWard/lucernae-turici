import { Cylinder, Footprint, Grid, Malculmius } from './lamp';
import { add, len, mix, polar, range, V } from './vector';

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

export const createFootprint = (footprint: Footprint): Cell[] => {
  switch (footprint.type) {
    case 'square':
      return createGrid({ type: 'squareGrid', size: footprint.size, xCount: 1, yCount: 1 });
    case 'cylinder':
      return createCylinder(footprint);
    case 'malculmius':
      return createMalculmius(footprint);
    default:
      return createGrid(footprint);
  }
};

const getPointKey = (p: V) => p.map((x) => Math.round(x * 100)).join();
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

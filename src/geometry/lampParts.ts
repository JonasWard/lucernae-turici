import { Cell, createFootprint, createOutsideCheck, getOutlines, getPointKey } from './footprints';
import { Lamp } from './lamp';
import { createProfile } from './profile';
import { getFloors, isDeformed } from './shape';
import { createOutlineSide, createOutlineSides, OutlineSide } from './smoothOutline';
import { add, len, mean, mix, range, sub, V } from './vector';

/**
 * Point of a part, everything that is needed to move it later on: x, y and the height as a part of the storey,
 * whether it is on the outside (0 or 1), the offset to the smooth outline and the outwards normal.
 * It is followed by two directions along the surface, these have the same eight values
 */
export const VALUES_PER_POINT = 24;
/** Direction of the side (x, y), its start (x, y), height of the floor and of the storey, number of the storey */
export const VALUES_PER_PLACE = 7;

export type Part = { points: number[]; triangles: number[]; places: number[] };

export const MINIMUM_VERTICAL_COVERING = 1.5;
export const MINIMUM_HORIZONTAL_COVERING = 3;
// height of the rows on curved surfaces and width of the columns, divided by the divisions of an arch: 8 mm on the screen and 2 mm in exports
const STEP = 64;
// sharper turns than this in the outline of an opening are an edge
const SHARP_COS = Math.cos(0.6);

const NOTHING = [0, 0, 0, 0, 0];

/** The part of a length that stays closed next to an opening */
export const getCovering = (length: number, part: number, minimum: number, maximumPart: number) => Math.min(Math.max(part, minimum / length), maximumPart);
const getEvenParts = (count: number) => range(count + 1).map((i) => i / count);

class PartBuilder {
  points: number[] = [];
  triangles: number[] = [];

  addPoint(position: V, directionA: V, directionB: V): number {
    this.points.push(...position, ...directionA, ...directionB);
    return this.points.length / VALUES_PER_POINT - 1;
  }

  private isSame(a: number, b: number) {
    return [0, 1, 2].every((axis) => Math.abs(this.points[a * VALUES_PER_POINT + axis] - this.points[b * VALUES_PER_POINT + axis]) < 1e-6);
  }

  addTriangle(a: number, b: number, c: number, isFlipped = false) {
    if (this.isSame(a, b) || this.isSame(b, c) || this.isSame(c, a)) return;
    this.triangles.push(...(isFlipped ? [c, b, a] : [a, b, c]));
  }

  addQuad(a: number, b: number, c: number, d: number, isFlipped = false) {
    this.addTriangle(a, b, c, isFlipped);
    this.addTriangle(a, c, d, isFlipped);
  }
}

/** The outline of half an opening, in pieces that meet in an edge. All of them go from the middle of the floor to the middle of the top */
const createOpening = ({ extrusion }: Lamp, divisions: number, columns: number, getRows: (part: number) => number) => {
  const profile = createProfile(extrusion, divisions);
  // on a curved side also a straight line needs points
  const getCount = (from: V, to: V) => Math.max(Math.ceil(Math.abs(to[0] - from[0]) * columns - 1e-6), getRows(Math.abs(to[1] - from[1])));
  const split = (line: V[]) => [...line.slice(0, -1).flatMap((p, i) => getEvenParts(getCount(p, line[i + 1])).slice(0, -1).map((t) => mix(p, line[i + 1], t))), line[line.length - 1]]; // prettier-ignore

  const [, start] = profile.top[0];
  const bottom = split(extrusion.type === 'ellipse' ? [...profile.bottom, [1, start]] : profile.bottom);
  const top = split(profile.top);
  const [, end] = bottom[bottom.length - 1];
  const side = start - end > 1e-6 ? getEvenParts(getRows(start - end)).map((t) => [1, end + (start - end) * t]) : [];
  return { bottom, side, top };
};

/** Method that tells which way a line goes at its points, before and after a point these are only different in an edge */
const createDirections = (line: V[], height: number) => {
  const steps = line.slice(1).map((p, i) => {
    const step = sub(p, line[i]);
    const length = Math.hypot(step[0], step[1], step[2] * height) || 1;
    return step.map((x) => x / length);
  });
  const isSharp = (i: number) => {
    const [a, b] = [steps[i - 1], steps[i]];
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] * height ** 2 < SHARP_COS;
  };
  return {
    isSharp,
    getDirection: (i: number, isBefore: boolean) => {
      if (i === 0) return steps[0];
      if (i === steps.length) return steps[i - 1];
      return isSharp(i) ? steps[isBefore ? i - 1 : i] : add(steps[i - 1], steps[i]);
    },
  };
};

/**
 * Creates every distinct part of the lamp once, with all the places where it is needed.
 * The cells are split into their sides, because even different cells mostly have the same ones.
 * All parts lie along the x axis with the outside at the bottom, and go from height 0 to 1
 */
export const createLampParts = (lamp: Lamp, divisions = 8): Part[] => {
  const { extrusion, smoothing } = lamp;
  const { cells, rims } = createFootprint(lamp);
  const isOutside = createOutsideCheck(cells);
  const floors = getFloors(lamp.heights);
  const lastStorey = floors.length - 2;
  const step = STEP / divisions;
  const isCurvedUp = Boolean(smoothing?.bulge || (smoothing?.up && isDeformed(lamp)));

  const getSideKey = (from: V, to: V) => `${getPointKey(from)} ${getPointKey(to)}`;
  const outlineSides = new Map(createOutlineSides(getOutlines(cells)[0]).map((side) => [getSideKey(side.from, side.to), side]));
  // equal for all the openings, because these meet inside of a cell
  const longest = Math.max(...cells.flatMap((cell) => cell.map((p, i) => len(sub(cell[(i + 1) % cell.length], p)))));
  const openingColumns = smoothing?.around ? Math.max(Math.ceil(longest / 2 / step), 4) : 1;

  // storeys only need their own part when they are so low that the minimum covering counts
  const storeys = new Map<string, { floor: number; top: number; height: number; places: { index: number; z: number; height: number }[] }>();
  range(lastStorey + 1).forEach((index) => {
    const [z, height] = [floors[index], floors[index + 1] - floors[index]];
    // the names are the wrong way around, insetTop is the distance to the floor
    const floor = getCovering(height, extrusion.insetTop, MINIMUM_VERTICAL_COVERING, 0.45);
    const top = 1 - getCovering(height, extrusion.insetBottom, MINIMUM_VERTICAL_COVERING, 0.45);
    const key = `${floor.toFixed(5)},${top.toFixed(5)}`;
    const storey = storeys.get(key) ?? { floor, top, height: 0, places: [] };
    storey.height = Math.max(storey.height, height);
    storey.places.push({ index, z, height });
    storeys.set(key, storey);
  });

  const parts = new Map<string, Part>();
  const addPlaces = (key: string, places: number[], create: () => PartBuilder) => {
    const part = parts.get(key) ?? { ...create(), places: [] };
    parts.set(key, part);
    places.forEach((x) => part.places.push(x));
  };

  const addSide = (cell: Cell, i: number) => {
    const corner = (n: number) => cell[(i + n) % cell.length];
    const [from, to] = [corner(0), corner(1)];
    const length = len(sub(to, from));
    const direction = sub(to, from).map((x) => x / length);
    const turn = ([x, y]: V): V => [x * direction[0] + y * direction[1], y * direction[0] - x * direction[1]];
    const toLocal = (p: V) => turn(sub(p, from));

    const isRim = rims.has(cell);
    const hasFrame = isOutside(cell, i);
    const outlineSide = hasFrame ? outlineSides.get(getSideKey(from, to)) : undefined;
    const round: OutlineSide | undefined = outlineSide && createOutlineSide([0, 0], [length, 0], outlineSide.tangents.map(turn) as [V, V]);
    const center = toLocal(mean(cell));
    // the opening goes to the planes between the middle of the cell and its corners, for a rim to its other side
    const [middle, start, end] = isRim ? [toLocal(mix(corner(2), corner(3), 0.5)), toLocal(corner(3)), toLocal(corner(2))] : [center, [0, 0], [length, 0]];
    const key = [[length], center, middle, start, ...(round?.tangents ?? [])].flat().map((x) => (x + 1e-9).toFixed(4)).join() + hasFrame;

    /** t goes along the side, from 0 to 1 */
    const onSide = (t: number, height: number): V => [t * length, 0, height, ...(round ? [1, ...round.offset(t), ...round.normal(t)] : NOTHING)];
    const alongSide = (t: number): V => [length, 0, 0, ...(round ? [0, ...round.offsetSlope(t), ...round.normalSlope] : NOTHING)];
    const upwards = [0, 0, 1, ...NOTHING];

    // the points along a floor only depend on the side, so everything that meets there fits
    const pillar = getCovering(length / 2, extrusion.insetSides, MINIMUM_HORIZONTAL_COVERING, 0.9) / 2;
    const pillarColumns = round && smoothing?.around ? Math.max(Math.ceil((pillar * length) / step), 2) : 1;
    const pillarLine = getEvenParts(pillarColumns).map((t) => t * pillar);
    const toSide = (u: number) => 0.5 + u * (pillar - 0.5);
    const floorLine = getEvenParts(openingColumns).map((t) => toSide(1 - t));

    const createStorey = ({ floor, top, height }: { floor: number; top: number; height: number }) => {
      const part = new PartBuilder();
      const getRows = (share: number) => (isCurvedUp ? Math.max(Math.ceil((share * height) / step), 1) : 1);
      const opening = createOpening(lamp, divisions, openingColumns, (share) => getRows(share * (top - floor)));
      const toHeight = (v: number) => floor + (top - floor) * v;
      // beside an arch the wall above it is a lot higher than in the middle
      const [below, above] = [toHeight(opening.bottom[opening.bottom.length - 1][1]), 1 - toHeight(opening.top[0][1])].map((share) => getEvenParts(getRows(share)));

      [true, false].forEach((isStart) => {
        const place = (t: number) => (isStart ? t : 1 - t);
        const inner = isStart ? start : end;
        const innerSide = mix(inner, middle, getCovering(len(sub(inner, middle)), extrusion.insetSides, MINIMUM_HORIZONTAL_COVERING, 0.9));

        /** Surface from the inside to the opening in this side */
        const addLoft = (piece: V[]) => {
          if (piece.length < 2) return;
          const outside = piece.map(([u, v]) => onSide(place(toSide(u)), toHeight(v)));
          const inside = piece.map(([u, v]) => [...mix(middle, innerSide, u), toHeight(v), ...NOTHING]);
          const [outsideDirections, insideDirections] = [outside, inside].map((line) => createDirections(line, height));
          const addPair = (i: number, isBefore: boolean) => {
            const across = sub(outside[i], inside[i]);
            const [a, b] = [insideDirections, outsideDirections].map(({ getDirection }) => getDirection(i, isBefore).map((x) => (isStart ? x : -x)));
            return [part.addPoint(inside[i], a, across), part.addPoint(outside[i], b, across)];
          };
          let last = addPair(0, false);
          piece.slice(1).forEach((_, j) => {
            const next = addPair(j + 1, true);
            if (isStart) part.addQuad(last[1], last[0], next[0], next[1]);
            else part.addQuad(last[0], last[1], next[1], next[0]);
            last = j + 2 < piece.length && outsideDirections.isSharp(j + 1) ? addPair(j + 1, false) : next;
          });
        };
        [opening.bottom, opening.side, opening.top].forEach(addLoft);
        if (!hasFrame) return;

        const addToFrame = (t: number, z: number) => part.addPoint(onSide(place(t), z), alongSide(place(t)), upwards);
        /** Columns with an equal number of points */
        const addGrid = (columns: number[], getHeights: (column: number) => number[]) => {
          const lines = columns.map((t, i) => getHeights(i).map((z) => addToFrame(t, z)));
          lines.slice(1).forEach((line, i) => line.slice(1).forEach((_, j) => part.addQuad(lines[i][j], line[j], line[j + 1], lines[i][j + 1], !isStart)));
        };
        /** Strip between any line and the points along a floor */
        const addStrip = (line: V[], z: number) => {
          const [a, b] = [line.map(([t, height]) => addToFrame(t, height)), floorLine.map((t) => addToFrame(t, z))];
          const isFlipped = isStart !== z > 0.5;
          let [i, j] = [0, 0];
          while (i < a.length - 1 || j < b.length - 1) {
            const isNextA = j === b.length - 1 || (i < a.length - 1 && line[i + 1][0] <= floorLine[j + 1] + 1e-9);
            if (isNextA) part.addTriangle(a[i], a[++i], b[j], isFlipped);
            else part.addTriangle(a[i], b[j + 1], b[j++], isFlipped);
          }
        };

        const [low, high] = [[...opening.bottom].reverse(), opening.top].map((line) => line.map(([u, v]) => [toSide(u), toHeight(v)]));
        const between = opening.side.length ? opening.side.map(([, v]) => toHeight(v)) : [low[0][1]];
        const lift = (z: number, t: number) => z + (1 - z) * t;
        const [aboveFirst, last] = [above.slice(0, -1), above[above.length - 2]];
        addGrid(pillarLine, () => [...below.slice(0, -1).map((t) => t * low[0][1]), ...between, ...above.slice(1).map((t) => lift(high[0][1], t))]);
        addGrid(low.map(([t]) => t), (i) => below.slice(1).map((t) => t * low[i][1])); // prettier-ignore
        addStrip(low.map(([t, z]) => [t, z * below[1]]), 0); // prettier-ignore
        addGrid(high.map(([t]) => t), (i) => aboveFirst.map((t) => lift(high[i][1], t))); // prettier-ignore
        addStrip(high.map(([t, z]) => [t, lift(z, last)]), 1); // prettier-ignore
      });
      return part;
    };

    const createCap = (z: number) => {
      const part = new PartBuilder();
      const half = hasFrame ? [...pillarLine.slice(0, -1), ...floorLine] : [0, 0.5];
      const line = [...half, ...half.slice(0, -1).reverse().map((t) => 1 - t)]; // prettier-ignore
      const directions: [V, V] = z ? [[1, 0, 0, ...NOTHING], [0, 1, 0, ...NOTHING]] : [[0, 1, 0, ...NOTHING], [1, 0, 0, ...NOTHING]]; // prettier-ignore
      const inside = part.addPoint([...center, z, ...NOTHING], ...directions);
      const points = line.map((t) => part.addPoint(onSide(t, z), ...directions));
      points.slice(1).forEach((p, j) => part.addTriangle(inside, points[j], p, !z));
      return part;
    };

    const createPlace = ({ index, z, height }: { index: number; z: number; height: number }) => [...direction, ...from, z, height, index];
    if (!isRim || hasFrame) storeys.forEach((storey, name) => addPlaces(`${key} ${name}`, storey.places.flatMap(createPlace), () => createStorey(storey)));
    [0, lastStorey].forEach((index, z) =>
      addPlaces(`${key} cap ${z}`, createPlace({ index, z: floors[index], height: floors[index + 1] - floors[index] }), () => createCap(z))
    );
  };

  cells.forEach((cell) => cell.forEach((_, i) => addSide(cell, i)));
  return [...parts.values()];
};

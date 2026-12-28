import { Lamp, Smoothing } from './lamp';
import { createLampParts, VALUES_PER_PLACE, VALUES_PER_POINT } from './lampParts';
import { createDeformation, getFloors } from './shape';
import { BULGE } from './smoothOutline';
import { range } from './vector';

const FLAT: Smoothing = { around: 0, up: 0, bulge: 0 };
const SAMPLES = 64; // per storey

type Turn = [number, number]; // cos and sin, also with a scale

/** Samples of the warp and twist with their slopes, for all the storeys: cos, sin and the change of both over a storey */
const createSamples = (lamp: Lamp, floors: number[]): Float64Array[] => {
  const deform = createDeformation(lamp);
  return floors.slice(1).map((top, storey) => {
    const height = top - floors[storey];
    const e = height * 1e-4;
    return Float64Array.from(
      range(SAMPLES + 1).flatMap((i) => {
        const z = floors[storey] + (height * i) / SAMPLES;
        const [[x, y], [xAfter, yAfter], [xBefore, yBefore]] = [z, z + e, z - e].map((h) => deform([1, 0], h));
        return [x, y, ((xAfter - xBefore) * height) / (2 * e), ((yAfter - yBefore) * height) / (2 * e)];
      })
    );
  });
};

export type LampPoints = { positions: Float32Array; normals: Float32Array; indices: Uint32Array };

/**
 * Puts all the parts of a lamp in their places, with the smoothing, warp and twist.
 * This runs for every point of the lamp, so it only works with numbers
 */
export const createLampPoints = (lamp: Lamp, divisions?: number): LampPoints => {
  const parts = createLampParts(lamp, divisions);
  const { around, up, bulge } = lamp.smoothing ?? FLAT;
  const inside = Math.min(Math.max(up, 0), 1); // only the outside goes further than flat and smooth
  const floors = getFloors(lamp.heights);
  const samples = createSamples(lamp, floors);

  const count = (getLength: (part: (typeof parts)[number]) => number) => parts.reduce((sum, part) => sum + (getLength(part) * part.places.length) / VALUES_PER_PLACE, 0);
  const pointCount = count(({ points }) => points.length / VALUES_PER_POINT);
  const positions = new Float32Array(pointCount * 3);
  const normals = new Float32Array(pointCount * 3);
  const indices = new Uint32Array(count(({ triangles }) => triangles.length));
  let [at, indexAt] = [0, 0];

  parts.forEach(({ points, triangles, places }) => {
    for (let p = 0; p < places.length; p += VALUES_PER_PLACE) {
      const [cos, sin, startX, startY, floor, height, storey] = places.slice(p, p + VALUES_PER_PLACE);
      const turns = samples[storey];
      const [low, high]: Turn[] = [[turns[0], turns[1]], [turns[SAMPLES * 4], turns[SAMPLES * 4 + 1]]]; // prettier-ignore
      const [lineX, lineY] = [high[0] - low[0], high[1] - low[1]];
      const largestBulge = bulge * BULGE * height;
      const firstPoint = at / 3;

      for (let q = 0; q < points.length; q += VALUES_PER_POINT) {
        const z = points[q + 2];
        const isOut = points[q + 3];
        const out = largestBulge * 4 * z * (1 - z);
        const outSlope = largestBulge * 4 * (1 - 2 * z);

        // the turn at this height: on the line between both floors, and on the curve
        const sample = Math.min(Math.floor(z * SAMPLES), SAMPLES - 1);
        const t = z * SAMPLES - sample;
        const s = sample * 4;
        const awayX = turns[s] + (turns[s + 4] - turns[s]) * t - (low[0] + lineX * z);
        const awayY = turns[s + 1] + (turns[s + 5] - turns[s + 1]) * t - (low[1] + lineY * z);
        const amount = isOut ? up : inside;
        const turnX = low[0] + lineX * z + awayX * amount;
        const turnY = low[1] + lineY * z + awayY * amount;
        const slopeX = lineX + (turns[s + 2] + (turns[s + 6] - turns[s + 2]) * t - lineX) * amount;
        const slopeY = lineY + (turns[s + 3] + (turns[s + 7] - turns[s + 3]) * t - lineY) * amount;

        // position in plan before it is turned
        const localX = points[q] + around * points[q + 4] + out * points[q + 6];
        const localY = points[q + 1] + around * points[q + 5] + out * points[q + 7];
        const x = cos * localX - sin * localY + startX;
        const y = sin * localX + cos * localY + startY;
        positions[at] = x * turnX - y * turnY;
        positions[at + 1] = x * turnY + y * turnX;
        positions[at + 2] = floor + z * height;

        // both directions along the surface go through the same steps
        let [ax, ay, az, bx, by, bz] = [0, 0, 0, 0, 0, 0];
        for (let d = q + 8; d < q + 24; d += 8) {
          const rise = points[d + 2];
          const alongX = points[d] + around * points[d + 4] + out * points[d + 6] + outSlope * rise * points[q + 6];
          const alongY = points[d + 1] + around * points[d + 5] + out * points[d + 7] + outSlope * rise * points[q + 7];
          const dx = cos * alongX - sin * alongY;
          const dy = sin * alongX + cos * alongY;
          const extraX = slopeX * rise + awayX * points[d + 3] * (up - inside);
          const extraY = slopeY * rise + awayY * points[d + 3] * (up - inside);
          [ax, ay, az] = [bx, by, bz];
          bx = dx * turnX - dy * turnY + x * extraX - y * extraY;
          by = dx * turnY + dy * turnX + x * extraY + y * extraX;
          bz = rise * height;
        }
        const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
        const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        normals[at] = nx / length;
        normals[at + 1] = ny / length;
        normals[at + 2] = nz / length;
        at += 3;
      }
      for (let i = 0; i < triangles.length; i++) indices[indexAt++] = firstPoint + triangles[i];
    }
  });
  return { positions, normals, indices };
};

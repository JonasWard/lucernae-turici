/** Point or vector of any dimension */
export type V = number[];

// these are used for every point of a lamp, writing them out for three dimensions is a lot faster
export const add = (a: V, b: V): V => (a.length === 3 ? [a[0] + b[0], a[1] + b[1], a[2] + b[2]] : a.map((x, i) => x + b[i]));
export const sub = (a: V, b: V): V => (a.length === 3 ? [a[0] - b[0], a[1] - b[1], a[2] - b[2]] : a.map((x, i) => x - b[i]));
export const mix = (a: V, b: V, t: number): V =>
  a.length === 3 ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] : a.map((x, i) => x + (b[i] - x) * t);
export const len = (a: V): number => Math.hypot(...a);
export const mean = (vs: V[]): V => vs.reduce(add).map((x) => x / vs.length);
export const polar = (radius: number, angle: number): V => [radius * Math.cos(angle), radius * Math.sin(angle)];
export const range = (n: number): number[] => [...Array(n).keys()];

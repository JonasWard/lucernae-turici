/** Point or vector of any dimension */
export type V = number[];

export const add = (a: V, b: V): V => a.map((x, i) => x + b[i]);
export const sub = (a: V, b: V): V => a.map((x, i) => x - b[i]);
export const mix = (a: V, b: V, t: number): V => a.map((x, i) => x + (b[i] - x) * t);
export const len = (a: V): number => Math.hypot(...a);
export const mean = (vs: V[]): V => vs.reduce(add).map((x) => x / vs.length);
export const polar = (radius: number, angle: number): V => [radius * Math.cos(angle), radius * Math.sin(angle)];
export const range = (n: number): number[] => [...Array(n).keys()];

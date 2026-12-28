/** All between 0 and 1 */
export type Settings<Name extends string> = { [name in Name]: number };

export interface Loop<Name extends string> {
  /** the value of every setting along the loop, u goes from 0 to 1 and both ends are the same */
  settings: { [name in Name]: (u: number) => number };
  /** positions (0 - 100) at even steps of the explore slider, spaced so the lamp changes at an even speed */
  pace: number[];
}

export interface Place<Name extends string> {
  /** which loop, links refer to it by this number */
  loop: number;
  /** 0 - 100 */
  position: number;
  /** what somebody added to the settings of the loop */
  offsets: Settings<Name>;
}

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const modulus = (a: number, b: number) => ((a % b) + b) % b;

/** Goes from 0 to 1 and back while u goes from 0 to 1 */
export const wave = (u: number) => 0.5 - 0.5 * Math.cos(2 * Math.PI * u);

const getNames = <Name extends string>(loop: Loop<Name>) => Object.keys(loop.settings) as Name[];

export const getSettings = <Name extends string>(loop: Loop<Name>, { position, offsets }: Place<Name>): Settings<Name> =>
  Object.fromEntries(getNames(loop).map((name) => [name, clamp(loop.settings[name](position / 100) + offsets[name])])) as Settings<Name>;

/** The offsets that are needed to have these settings at this position */
export const getOffsets = <Name extends string>(loop: Loop<Name>, position: number, settings: Settings<Name>): Settings<Name> =>
  Object.fromEntries(getNames(loop).map((name) => [name, Number((settings[name] - loop.settings[name](position / 100)).toFixed(2))])) as Settings<Name>;

/** Slope that keeps the curve between its neighbours (Fritsch-Carlson), so it never overshoots a preset */
const getSlope = (get: (i: number) => number, i: number) => {
  const [before, after] = [get(i) - get(i - 1), get(i + 1) - get(i)];
  return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
};

/** Creates the methods that read the presets of a loop at a position */
export const createReader = <Preset>(presets: Preset[], position: number) => {
  const at = modulus(position / 100, 1) * presets.length;
  const [i, u] = [Math.floor(at), at - Math.floor(at)];
  const getPreset = (n: number) => presets[modulus(n, presets.length)];
  return {
    /** the closest preset, for everything that can't be in between */
    closest: getPreset(u < 0.5 ? i : i + 1),
    /** smooth curve through the values of all the presets */
    read: (getValue: (preset: Preset) => number): number => {
      const get = (n: number) => getValue(getPreset(n));
      const [u2, u3] = [u * u, u * u * u];
      return (2 * u3 - 3 * u2 + 1) * get(i) + (u3 - 2 * u2 + u) * getSlope(get, i) + (3 * u2 - 2 * u3) * get(i + 1) + (u3 - u2) * getSlope(get, i + 1);
    },
  };
};

/** Position on the loop for the explore slider (0 - 1) */
export const getPositionForSlider = ({ pace }: Pick<Loop<string>, 'pace'>, slider: number): number => {
  const at = clamp(slider) * (pace.length - 1);
  const i = Math.min(pace.length - 2, Math.floor(at));
  return pace[i] + (pace[i + 1] - pace[i]) * (at - i);
};

export const getSliderForPosition = ({ pace }: Pick<Loop<string>, 'pace'>, position: number): number => {
  const next = pace.findIndex((v) => v > position);
  const i = next < 0 ? pace.length - 2 : Math.max(next - 1, 0);
  return (i + (position - pace[i]) / (pace[i + 1] - pace[i])) / (pace.length - 1);
};

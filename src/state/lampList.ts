import { Explore, getDefaultExplore } from '../explore/exploreLamp';
import { readLink, writeExploreLink } from './lampSchema';

/** A lamp with its history, every step is stored as its link */
export interface StoredLamp {
  id: string;
  past: string[];
  present: string;
  future: string[];
  editedAt: number;
  picture?: string;
}

const KEY = 'lamps';
const MAXIMUM_LAMPS = 30;
const MAXIMUM_STEPS = 200;

const isLink = (link?: string | null): link is string => {
  try {
    return Boolean(link && readLink(link));
  } catch {
    return false;
  }
};

const parse = <T>(key: string): T[] => {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const createId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const createLamp = (link: string): StoredLamp => ({ id: createId(), past: [], present: link, future: [], editedAt: Date.now() });

/** All the stored lamps, the one that was edited last comes first */
export const getLamps = (): StoredLamp[] => {
  const lamps = parse<StoredLamp>(KEY).filter((lamp) => isLink(lamp?.present));
  if (lamps.length || localStorage.getItem(KEY)) return lamps;

  // before there was a list, only the history of the last lamp was stored
  const present = localStorage.getItem('lastActive');
  if (!isLink(present)) return [];
  return [{ ...createLamp(present), past: parse<string>('undoStack').filter(isLink), future: parse<string>('redoStack').filter(isLink) }];
};

const write = (lamps: StoredLamp[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(lamps));
  } catch {
    // the storage is full: first give up the pictures, then the oldest lamps
    if (lamps.some((lamp) => lamp.picture)) write(lamps.map(({ picture, ...lamp }) => lamp));
    else if (lamps.length > 1) write(lamps.slice(0, -1));
  }
};

/** Only touches this lamp, others might have been changed in another tab */
export const storeLamp = (lamp: StoredLamp) => {
  const others = getLamps().filter(({ id }) => id !== lamp.id);
  write([lamp, ...others].sort((a, b) => b.editedAt - a.editedAt).slice(0, MAXIMUM_LAMPS));
};

export const removeLamp = (id: string) => write(getLamps().filter((lamp) => lamp.id !== id));

/** Opens the stored lamp that has this link somewhere in its history, or otherwise a new one. Without a link that's the last lamp */
export const openLink = (link?: string): StoredLamp => {
  const lamps = getLamps();
  if (!isLink(link)) return link || !lamps.length ? createDefaultLamp() : lamps[0];
  for (const lamp of lamps) {
    if (lamp.present === link) return lamp;
    const steps = [...lamp.past, lamp.present, ...[...lamp.future].reverse()];
    const index = steps.lastIndexOf(link);
    if (index >= 0) return { ...lamp, past: steps.slice(0, index), present: link, future: steps.slice(index + 1).reverse() };
  }
  return createLamp(link);
};

export const createDefaultLamp = (): StoredLamp => createLamp(writeExploreLink(getDefaultExplore()));
export const isUntouched = ({ present, past, future }: StoredLamp) => !past.length && !future.length && present === writeExploreLink(getDefaultExplore());
export const isBroken = (link?: string) => Boolean(link) && !isLink(link);

/** @param isSameStep - replaces the present instead of adding a step to the history */
export const changeLamp = (lamp: StoredLamp, link: string, isSameStep: boolean): StoredLamp => ({
  ...lamp,
  past: isSameStep ? lamp.past : [...lamp.past, lamp.present].slice(-MAXIMUM_STEPS),
  present: link,
  future: [],
  editedAt: Date.now(),
});

/** The last place on the loops of the explorer that this lamp has been at */
export const getLastExplore = ({ past, present }: StoredLamp): Explore =>
  [...past, present].reverse().map((link) => readLink(link).explore).find(Boolean) ?? getDefaultExplore();

export const undo = (lamp: StoredLamp): StoredLamp => {
  const { past, present, future } = lamp;
  if (!past.length) return lamp;
  return { ...lamp, past: past.slice(0, -1), present: past[past.length - 1], future: [...future, present], editedAt: Date.now() };
};

export const redo = (lamp: StoredLamp): StoredLamp => {
  const { past, present, future } = lamp;
  if (!future.length) return lamp;
  return { ...lamp, past: [...past, present], present: future[future.length - 1], future: future.slice(0, -1), editedAt: Date.now() };
};

import { useEffect, useMemo, useState } from 'react';
import { Lamp } from '../geometry/lamp';
import { getDefaultLamp, readLink, writeLink } from '../state/lampSchema';

/** Every state is stored as its link */
interface History {
  past: string[];
  present: string;
  future: string[];
}

const [PAST, PRESENT, FUTURE] = ['undoStack', 'lastActive', 'redoStack'];
const MAXIMUM_STEPS = 200;

const isLink = (link?: string | null): link is string => {
  try {
    return Boolean(link && readLink(link));
  } catch {
    return false;
  }
};

const readStack = (key: string): string[] => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? '[]') as string[]).filter(isLink);
  } catch {
    return [];
  }
};

// the stored history only belongs to the lamp that was edited last, a link to any other lamp starts with an empty one
const openLink = (link?: string): History => {
  const last = localStorage.getItem(PRESENT);
  const present = isLink(link) ? link : isLink(last) && !link ? last : writeLink(getDefaultLamp());
  if (present !== last) return { past: [], present, future: [] };
  return { past: readStack(PAST), present, future: readStack(FUTURE) };
};

/** The lamp that is being edited, together with its history. Keeps the url and the local storage up to date */
export const useLampState = (link?: string) => {
  const [history, setHistory] = useState<History>(() => openLink(link));
  const { past, present, future } = history;
  const lamp = useMemo(() => readLink(present), [present]);

  // only changes when somebody opens another link, not when the url gets replaced below
  useEffect(() => {
    if (link && link !== present) setHistory(openLink(link));
  }, [link]);

  useEffect(() => {
    window.history.replaceState(null, '', `#/configurator/${present}`);
    localStorage.setItem(PAST, JSON.stringify(past));
    localStorage.setItem(PRESENT, present);
    localStorage.setItem(FUTURE, JSON.stringify(future));
  }, [history]);

  const setLamp = (newLamp: Lamp) =>
    setHistory((h) => {
      const newLink = writeLink(newLamp);
      return newLink === h.present ? h : { past: [...h.past, h.present].slice(-MAXIMUM_STEPS), present: newLink, future: [] };
    });
  const undo = () =>
    setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [...h.future, h.present] } : h));
  const redo = () =>
    setHistory((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[h.future.length - 1], future: h.future.slice(0, -1) } : h));

  return { lamp, link: present, isLinkBroken: Boolean(link) && !isLink(link) && !past.length, setLamp, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
};

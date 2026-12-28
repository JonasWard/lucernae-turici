import { useEffect, useMemo, useRef, useState } from 'react';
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

// the stored history only belongs to the lamp that was edited last, a link that isn't part of it starts with an empty one
const openLink = (link?: string): History => {
  const last = localStorage.getItem(PRESENT);
  const present = isLink(link) ? link : isLink(last) && !link ? last : writeLink(getDefaultLamp());
  const steps = isLink(last) ? [...readStack(PAST), last, ...readStack(FUTURE).reverse()] : [];
  const index = present === last ? readStack(PAST).length : steps.lastIndexOf(present);
  if (index < 0) return { past: [], present, future: [] };
  return { past: steps.slice(0, index), present, future: steps.slice(index + 1).reverse() };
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
    localStorage.setItem(PAST, JSON.stringify(past));
    localStorage.setItem(PRESENT, present);
    localStorage.setItem(FUTURE, JSON.stringify(future));

    // waits for a pause, because browsers limit how often the url can change
    const timeout = setTimeout(() => window.history.replaceState(null, '', `#/configurator/${present}`), 150);
    return () => clearTimeout(timeout);
  }, [history]);

  // all the changes until the next press of a button or key form a single step, like dragging a slider or typing a number
  const [gesture, changedGesture] = [useRef(1), useRef(0)];
  useEffect(() => {
    const onPress = (e: Event) => {
      const isTyping = e instanceof KeyboardEvent && (e.repeat || e.target instanceof HTMLInputElement);
      if (!isTyping) gesture.current++;
    };
    window.addEventListener('pointerdown', onPress, true);
    window.addEventListener('keydown', onPress, true);
    return () => {
      window.removeEventListener('pointerdown', onPress, true);
      window.removeEventListener('keydown', onPress, true);
    };
  }, []);

  const setLamp = (newLamp: Lamp) => {
    const newLink = writeLink(newLamp);
    if (newLink === present) return;
    const isSameStep = gesture.current === changedGesture.current;
    changedGesture.current = gesture.current;
    setHistory((h) => ({ past: isSameStep ? h.past : [...h.past, h.present].slice(-MAXIMUM_STEPS), present: newLink, future: [] }));
  };
  const undo = () =>
    setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [...h.future, h.present] } : h));
  const redo = () =>
    setHistory((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[h.future.length - 1], future: h.future.slice(0, -1) } : h));

  return { lamp, link: present, isLinkBroken: Boolean(link) && !isLink(link) && !past.length, setLamp, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
};

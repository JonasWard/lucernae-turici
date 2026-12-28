import { useEffect, useMemo, useRef, useState } from 'react';
import { Lamp } from '../geometry/lamp';
import { changeLamp, createDefaultLamp, getLamps, isBroken, isUntouched, openLink, redo, removeLamp, StoredLamp, storeLamp, undo } from '../state/lampList';
import { readLink, upgradeLamp } from '../state/lampSchema';

/** The lamp that is being edited, together with its history. Keeps the url and the stored lamps up to date */
export const useLampState = (link?: string) => {
  const [stored, setStored] = useState<StoredLamp>(() => openLink(link));
  const { id, past, present, future } = stored;
  const lamp = useMemo(() => {
    const current = readLink(present);
    return current.version === 2 ? upgradeLamp(current) : current;
  }, [present]);

  // only changes when somebody opens another link, not when the url gets replaced below
  useEffect(() => {
    if (link && link !== present) setStored(openLink(link));
  }, [link]);

  useEffect(() => {
    if (!isUntouched(stored)) storeLamp(stored);
    // waits for a pause, because browsers limit how often the url can change
    const timeout = setTimeout(() => window.history.replaceState(null, '', `#/configurator/${present}`), 150);
    return () => clearTimeout(timeout);
  }, [stored]);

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
    const isSameStep = gesture.current === changedGesture.current;
    changedGesture.current = gesture.current;
    setStored((s) => {
      const changed = changeLamp(s, newLamp, isSameStep);
      return changed.present === s.present ? s : changed;
    });
  };

  return {
    lamp,
    link: present,
    isLinkBroken: isBroken(link) && !past.length,
    setLamp,
    history: { undo: () => setStored(undo), redo: () => setStored(redo), canUndo: past.length > 0, canRedo: future.length > 0 },
    list: {
      activeId: id,
      open: (lamp: StoredLamp) => setStored(lamp),
      create: () => setStored(createDefaultLamp()),
      remove: (removedId: string) => {
        removeLamp(removedId);
        if (removedId === id) setStored(getLamps()[0] ?? createDefaultLamp());
      },
      setPicture: (picture: string) => setStored((s) => (s.picture === picture ? s : { ...s, picture })),
    },
  };
};

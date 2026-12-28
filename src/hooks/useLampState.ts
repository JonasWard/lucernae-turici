import { useEffect, useMemo, useRef, useState } from 'react';
import { Explore } from '../explore/exploreLamp';
import { Lamp } from '../geometry/lamp';
import { changeLamp, createDefaultLamp, getLamps, getLastExplore, isBroken, isUntouched, openLink, redo, removeLamp, StoredLamp, storeLamp, undo } from '../state/lampList';
import { addSmoothing, readLink, upgradeLamp, writeExploreLink, writeLink } from '../state/lampSchema';

/** The lamp that is being edited, together with its history. Keeps the url and the stored lamps up to date */
export const useLampState = (link?: string) => {
  const [stored, setStored] = useState<StoredLamp>(() => openLink(link));
  const { id, past, present, future } = stored;
  const { lamp, explore } = useMemo(() => {
    const current = readLink(present);
    const { version } = current.lamp;
    return version === 2 || version === 3 ? { lamp: upgradeLamp(current.lamp) } : current;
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

  const setLink = (newLink: string) => {
    const isSameStep = gesture.current === changedGesture.current;
    changedGesture.current = gesture.current;
    setStored((s) => (newLink === s.present ? s : changeLamp(s, newLink, isSameStep)));
  };
  const setExplore = (newExplore: Explore) => setLink(writeExploreLink(newExplore));

  return {
    lamp,
    /** only there when the lamp is described by its place on the loops of the explorer */
    explore,
    link: present,
    isLinkBroken: isBroken(link) && !past.length,
    setLamp: (newLamp: Lamp) => setLink(writeLink(newLamp)),
    setExplore,
    /** by hand continues with this lamp, the explorer goes back to where it was */
    setIsExploring: (isExploring: boolean) => (isExploring ? setExplore(getLastExplore(stored)) : setLink(writeLink(addSmoothing(lamp)))),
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

import { RefObject, useEffect, useRef, useState } from 'react';

// a new lamp takes some time to create, more often than this would only make it stutter
const INTERVAL = 80;

/**
 * Calls a method again and again, until somebody presses anything
 * @param button - pressing this one doesn't count, because it already toggles
 */
export const usePlay = (onStep: (seconds: number) => void, button: RefObject<HTMLElement>) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const latest = useRef(onStep);
  latest.current = onStep;

  useEffect(() => {
    if (!isPlaying) return;

    let [frame, last] = [0, performance.now()];
    const run = (now: number) => {
      if (now - last >= INTERVAL) {
        latest.current(Math.min(now - last, INTERVAL * 3) / 1000);
        last = now;
      }
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);

    const stop = (e: Event) => !button.current?.contains(e.target as Node) && setIsPlaying(false);
    window.addEventListener('pointerdown', stop, true);
    window.addEventListener('keydown', stop, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointerdown', stop, true);
      window.removeEventListener('keydown', stop, true);
    };
  }, [isPlaying]);

  return { isPlaying, toggle: () => setIsPlaying((b) => !b) };
};

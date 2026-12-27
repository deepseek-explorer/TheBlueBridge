import { useEffect, useState } from 'react';

/**
 * A clock for a looping animation: counts up from 0 for ever while `playing`, staying on each
 * beat for its time in `durations` (in ms; they repeat). Stopped, it keeps its place.
 */
export function useBeat(durations: readonly number[], playing: boolean): number {
  const [beat, setBeat] = useState(0);
  const ms = durations[beat % durations.length];

  useEffect(() => {
    if (!playing || ms === undefined) return;
    const timer = window.setTimeout(() => {
      setBeat(beat + 1);
    }, ms);
    return () => {
      window.clearTimeout(timer);
    };
  }, [playing, beat, ms]);

  return beat;
}

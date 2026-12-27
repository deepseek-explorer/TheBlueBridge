import { useEffect, useState } from 'react';

import { prefersReducedMotion } from './motion';

/**
 * Walks from step 0 to `last` once, `delayMs` apart, while `playing`. With reduced motion it
 * starts at the last step: the finished state.
 */
export function useAutoStep(last: number, delayMs: number, playing: boolean) {
  const [step, setStep] = useState(() => (prefersReducedMotion() ? last : 0));

  useEffect(() => {
    if (!playing || step >= last) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [playing, step, last, delayMs]);

  return [step, setStep] as const;
}

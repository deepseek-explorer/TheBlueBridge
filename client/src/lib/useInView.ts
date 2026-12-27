import { useEffect, useState, type RefObject } from 'react';

interface InViewOptions {
  /** How much of the element must be on screen, 0 to 1. */
  threshold?: number;
  /** Stay true after the first time, and stop watching. */
  once?: boolean;
}

/**
 * True while the element is on screen: to start an entrance, or to pause motion nobody sees.
 * Always true in a browser that can't tell, so nothing waits for a signal that never comes.
 */
export function useInView(
  ref: RefObject<Element | null>,
  { threshold = 0, once = false }: InViewOptions = {},
): boolean {
  const [inView, setInView] = useState(() => !('IntersectionObserver' in window));

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        // Some browsers report `isIntersecting` below the threshold on the first call.
        const visible = entry.isIntersecting && entry.intersectionRatio >= threshold - 0.01;
        if (visible && once) observer.disconnect();
        setInView(visible);
      },
      { threshold },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [ref, threshold, once]);

  return inView;
}

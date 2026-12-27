import { useCallback, useSyncExternalStore } from 'react';

/** Breakpoints matching Tailwind's `sm`, `lg`, `xl` and our `wide` (tokens.css), and reduced motion. */
export const MEDIA = {
  sm: '(min-width: 40rem)',
  wide: '(min-width: 56.25rem)',
  lg: '(min-width: 64rem)',
  xl: '(min-width: 80rem)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
} as const;

/** Live `matchMedia` result. Correct on the first render (client-only app). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => {
        mql.removeEventListener('change', onChange);
      };
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

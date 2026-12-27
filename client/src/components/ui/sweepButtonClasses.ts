import { cn } from '../../lib/cn';

/** The colour that sweeps in from the left on hover and keyboard focus. */
const SWEEPS = {
  blue: 'before:bg-accent-soft hover:border-accent-soft focus-visible:border-accent-soft',
  pink: 'before:bg-accent-2-soft hover:border-accent-2-soft focus-visible:border-accent-2-soft',
} as const;

const RESTS = {
  /** On navy: an outline. */
  outline: 'border-text/50 text-text hover:text-on-primary focus-visible:text-on-primary',
  /** On paper: an outline. */
  paper: 'border-primary/50 text-primary',
  /** On paper: filled navy. */
  solid: 'border-primary bg-primary text-on-primary hover:text-primary focus-visible:text-primary',
} as const;

const SIZES = {
  main: 'min-h-12.5 min-w-37.5 px-4 text-excerpt max-[23.7rem]:min-w-0 max-[23.7rem]:px-3 max-[23.7rem]:text-sm md:min-w-44.5 md:px-6',
  small: 'min-h-11 px-5 text-sm',
} as const;

/**
 * The main action buttons of the home page, the member map and the footer: pills, alike at rest,
 * blue or pink on hover. (The header's "Join" is their smaller sibling.)
 */
export function sweepButtonClasses(
  sweep: keyof typeof SWEEPS,
  rest: keyof typeof RESTS = 'outline',
  size: keyof typeof SIZES = 'main',
): string {
  return cn(
    'relative isolate inline-flex items-center justify-center overflow-hidden rounded-full border font-medium transition-colors duration-300',
    'before:absolute before:-inset-px before:-z-10 before:origin-left before:scale-x-0 before:transition-transform before:duration-400 before:ease-out',
    'hover:before:scale-x-100 focus-visible:before:scale-x-100',
    SIZES[size],
    RESTS[rest],
    SWEEPS[sweep],
  );
}

import { useRef } from 'react';

import { cn } from '../../lib/cn';
import { useInView } from '../../lib/useInView';

interface SectionHeadingProps {
  /** For the section's `aria-labelledby`. */
  id: string;
  as?: 'h1' | 'h2';
  children: string;
  /** One line under the heading. */
  intro?: string | undefined;
}

/**
 * How a section of the Home and Community pages starts: its title, then two dots, blue and
 * pink, that a short line joins as it comes into view, then a line of text.
 */
export function SectionHeading({ id, as: Heading = 'h2', children, intro }: SectionHeadingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true });
  return (
    <div ref={ref}>
      <Heading id={id} className="text-question font-medium tracking-tight">
        {children}
      </Heading>
      <div aria-hidden="true" className="mt-4 flex w-28 items-center gap-1.75">
        <span className="size-2 rounded-full bg-accent-soft" />
        <span
          className={cn(
            'h-0.5 flex-1 origin-left bg-bridge transition-transform duration-1100 ease-out',
            !seen && 'scale-x-0',
          )}
        />
        <span className="size-2 rounded-full bg-accent-2-soft" />
      </div>
      {intro && <p className="mt-4 text-lede text-text-muted">{intro}</p>}
    </div>
  );
}

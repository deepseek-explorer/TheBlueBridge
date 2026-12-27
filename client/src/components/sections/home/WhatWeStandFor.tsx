import { useRef } from 'react';

import { Icon } from '../../../features/blogs/components/shared/Icons';
import { cn } from '../../../lib/cn';
import { useInView } from '../../../lib/useInView';
import type { Tone } from '../../layout/Section';
import { QuestionSection } from './QuestionSection';

const VALUES = [
  {
    title: 'Connect',
    body: 'Relationships that extend beyond introductions.',
    icon: (
      <path d="m9 15 6-6M10.5 6.5 12 5a4.95 4.95 0 0 1 7 7l-1.5 1.5M13.5 17.5 12 19a4.95 4.95 0 0 1-7-7l1.5-1.5" />
    ),
  },
  {
    title: 'Exchange',
    body: 'Knowledge grows when experience is shared.',
    icon: <path d="M4 8h15l-4-4M20 16H5l4 4" />,
  },
  {
    title: 'Collaborate',
    body: 'Good connections can lead to meaningful opportunities.',
    icon: (
      <>
        <circle cx="9" cy="12" r="5.5" />
        <circle cx="15" cy="12" r="5.5" />
      </>
    ),
  },
  {
    title: 'Pay it forward',
    body: 'Make the path a little easier for those who follow.',
    icon: <path d="M4 19c0-8 5-11 14-11M13.5 3.5 18 8l-4.5 4.5" />,
  },
] as const;

/** Four values on one line that draws itself: down the side on phones, across from `md`. */
export function WhatWeStandFor({ tone }: { tone: Tone }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { threshold: 0.12, once: true });
  const line = 'absolute transition-[clip-path] duration-1600 ease-out';

  return (
    <QuestionSection id="values" question="What do we stand for?" tone={tone}>
      <div
        ref={ref}
        className="relative [--icon:2.75rem] md:[--icon:4rem] lg:[--icon:clamp(5.5rem,14svh,8rem)]"
      >
        <span
          aria-hidden="true"
          className={cn(
            line,
            'top-5 bottom-0 left-5.25 w-0.5 bg-bridge-down md:hidden',
            seen ? '[clip-path:inset(0)]' : '[clip-path:inset(0_0_100%_0)]',
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            line,
            'top-[calc(var(--icon)/2-1px)] right-[calc(25%-var(--icon))] left-0 hidden h-0.5 bg-bridge md:block',
            seen ? '[clip-path:inset(0)]' : '[clip-path:inset(0_100%_0_0)]',
          )}
        />
        <ul className="relative grid gap-6.5 md:grid-cols-4">
          {VALUES.map(({ title, body, icon }, i) => (
            <li
              key={title}
              className={cn(
                'relative pl-15.5 md:pt-[calc(var(--icon)+1.75rem)] md:pr-4 md:pl-0',
                // On phones the line ends at the last icon: that item covers the rest of it.
                i === VALUES.length - 1 &&
                  (tone === 'surface' ? 'max-md:bg-surface' : 'max-md:bg-bg'),
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-0 left-0 grid size-(--icon) place-items-center rounded-full',
                  i % 2 === 0 ? 'bg-accent-2-tint text-accent-2' : 'bg-accent-tint text-accent',
                )}
              >
                <Icon className="size-[48%] lg:stroke-1">{icon}</Icon>
              </span>
              <h3 className="text-card-title font-medium text-primary lg:text-lead">{title}</h3>
              <p className="mt-1 text-lede text-text-muted">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </QuestionSection>
  );
}

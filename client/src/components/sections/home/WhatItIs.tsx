import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Icon } from '../../../features/blogs/components/shared/Icons';
import { cn } from '../../../lib/cn';
import { MEDIA, useMediaQuery } from '../../../lib/useMediaQuery';
import { useInView } from '../../../lib/useInView';
import { QuestionSection } from './QuestionSection';

/** One coin a line: an icon on each side. */
const STATEMENTS = [
  {
    before: 'Talent',
    after: 'is everywhere.',
    front: (
      <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.8-5.3-2.8-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8Z" />
    ),
    back: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20.5c.6-4.3 3.6-6.5 7.5-6.5s6.9 2.2 7.5 6.5" />
      </>
    ),
  },
  {
    before: 'Experience',
    after: 'is earned.',
    front: (
      <>
        <rect x="3" y="8" width="18" height="12" rx="2" />
        <path d="M8.5 8V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M3 13h18" />
      </>
    ),
    back: (
      <>
        <circle cx="12" cy="9" r="5.5" />
        <path d="m8.5 13.5-1.5 7.5 5-2.7 5 2.7-1.5-7.5" />
      </>
    ),
  },
  {
    before: 'Opportunity',
    after: 'grows through connection.',
    front: (
      <>
        <path d="M10.7 8.9c0-.9-.4-1.3-.9-1.9a3.5 3.5 0 1 1 5.4 0c-.5.6-.9 1-.9 1.9ZM11.3 11h2.4" />
        <path d="m2.5 16.2 2.7-1.5c1.2-.6 2.4-.5 3.5.1l1.5.8h2.6a1.5 1.5 0 0 1 0 3H9.5M14.2 17.5l4.6-2.3c1.7-.8 3 1.2 1.6 2.3l-4.9 3.7c-.6.4-1.2.6-1.9.6H8.3c-.7 0-1.4-.2-2-.5l-3.8-1.8" />
      </>
    ),
    back: (
      <>
        <circle cx="8" cy="15.5" r="4.5" />
        <path d="M11.3 12.3 20 3.5M16.5 7l3 3M14 9.5l2 2" />
      </>
    ),
  },
] as const;

const FLIP_EVERY_MS = 4200;
const FLIP_STAGGER_MS = 130;

export function WhatItIs() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const still = useMediaQuery(MEDIA.reducedMotion);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (!inView || still) return;
    const timer = window.setInterval(() => {
      setFlipped((was) => !was);
    }, FLIP_EVERY_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [inView, still]);

  return (
    <QuestionSection id="what" question="What is The Blue Bridge?" tone="default">
      <div className="grid gap-6.5 lg:gap-9">
        <div ref={ref} className="font-display text-statement font-medium tracking-tight">
          {STATEMENTS.map(({ before, after, front, back }, i) => (
            <p key={before} className="text-wrap">
              {before}{' '}
              <Coin
                front={front}
                back={back}
                pinkFirst={i % 2 === 1}
                flipped={flipped}
                delayMs={i * FLIP_STAGGER_MS}
              />{' '}
              {after}
            </p>
          ))}
        </div>
        <p className="max-w-narrow text-lede text-text-muted">
          <span className="md:block">Many women connected to Jodhpur have never met.</span>{' '}
          <span className="md:block">The Blue Bridge brings them together.</span>
        </p>
      </div>
    </QuestionSection>
  );
}

const FACE = 'absolute inset-0 grid place-items-center rounded-full backface-hidden';
const BLUE = 'bg-accent-tint text-accent';
const PINK = 'bg-accent-2-tint text-accent-2';

interface CoinProps {
  front: ReactNode;
  back: ReactNode;
  /** Pink in front and blue behind; otherwise the other way round. */
  pinkFirst: boolean;
  flipped: boolean;
  delayMs: number;
}

/** A decorative coin in a line of text, sized with it. */
function Coin({ front, back, pinkFirst, flipped, delayMs }: CoinProps) {
  return (
    <span
      aria-hidden="true"
      className="mx-[0.18em] inline-block size-[1.32em] align-[-0.3em] perspective-normal"
    >
      <span
        className={cn(
          'relative block size-full transition-transform duration-900 transform-3d',
          flipped && 'rotate-y-180',
        )}
        style={{ transitionDelay: `${delayMs}ms` }}
      >
        <span className={cn(FACE, pinkFirst ? PINK : BLUE)}>
          <Icon className="size-[62%]">{front}</Icon>
        </span>
        <span className={cn(FACE, 'rotate-y-180', pinkFirst ? BLUE : PINK)}>
          <Icon className="size-[62%]">{back}</Icon>
        </span>
      </span>
    </span>
  );
}

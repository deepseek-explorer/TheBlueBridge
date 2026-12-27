import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';

import { SITE_NAME } from '../../../app/site';
import { cn } from '../../../lib/cn';
import { prefersReducedMotion } from '../../../lib/motion';
import { useInView } from '../../../lib/useInView';
import { MEDIA, useMediaQuery } from '../../../lib/useMediaQuery';
import {
  CABLE,
  hangersAbove,
  playSequence,
  scatter,
  settle,
  WORDS,
  type Hanger,
} from './bridgeSequence';
import { QuestionSection } from './QuestionSection';

/** Jumbled letters; then the bridge stands; then the letters are on it and the words show. */
type Phase = 'jumbled' | 'bridge' | 'done';

export function WhoItIsFor() {
  const stageRef = useRef<HTMLDivElement>(null);
  const spanRef = useRef<HTMLDivElement>(null);
  const lettersRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLUListElement>(null);
  const rightRef = useRef<HTMLUListElement>(null);
  const { phase, hangers } = useBridge({ stageRef, spanRef, lettersRef, leftRef, rightRef });
  const flowing = useInView(spanRef);

  return (
    <QuestionSection
      id="who"
      question="Who is the community for?"
      intro="Different stages of the journey. Equal value in the community."
      tone="surface"
    >
      <div
        ref={stageRef}
        className="grid wide:grid-cols-[minmax(0,1fr)_clamp(27.5rem,48.6vw,35rem)_minmax(0,1fr)] lg:min-h-[clamp(20.5rem,var(--spacing-band)-18.25rem,27rem)]"
      >
        <Audience
          title="Established professionals"
          brings={['Experience', 'Industry knowledge', 'Networks']}
          accent="border-t-accent-soft"
          listRef={leftRef}
          shown={phase === 'done'}
        />
        <div ref={spanRef} className="relative grid h-51.5 place-items-center wide:h-auto">
          <Cable hangers={hangers} raised={phase !== 'jumbled'} />
          {/* The deck: down between the stacked cards on phones, across between them later. */}
          <span
            aria-hidden="true"
            className={cn(
              'absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-bridge-down transition-[clip-path] duration-1300',
              'wide:inset-x-0 wide:top-[calc(50%+1.75rem)] wide:bottom-auto wide:h-0.75 wide:w-auto wide:translate-x-0 wide:bg-bridge',
              phase === 'jumbled'
                ? '[clip-path:inset(50%_0)] wide:[clip-path:inset(0_50%)]'
                : '[clip-path:inset(0)]',
            )}
          />
          <Letters lettersRef={lettersRef} />
          <Arrows flowing={flowing} />
        </div>
        <Audience
          title="Emerging and aspiring professionals"
          brings={['Fresh thinking', 'Curiosity', 'Ambition']}
          accent="border-t-accent-2-soft"
          listRef={rightRef}
          shown={phase === 'done'}
        />
      </div>
    </QuestionSection>
  );
}

interface BridgeRefs {
  stageRef: RefObject<HTMLElement | null>;
  spanRef: RefObject<HTMLElement | null>;
  lettersRef: RefObject<HTMLElement | null>;
  leftRef: RefObject<HTMLElement | null>;
  rightRef: RefObject<HTMLElement | null>;
}

/**
 * Plays the sequence once, the first time enough of the stage is on screen. Every size it needs
 * is measured, so a change of width while it plays ends it in the finished state; before that,
 * the letters are laid out again. With reduced motion it is finished from the start.
 */
function useBridge({ stageRef, spanRef, lettersRef, leftRef, rightRef }: BridgeRefs) {
  const [phase, setPhase] = useState<Phase>(() => (prefersReducedMotion() ? 'done' : 'jumbled'));
  const [hangers, setHangers] = useState<Hanger[]>([]);
  const sideBySide = useMediaQuery(MEDIA.wide);
  const seen = useInView(stageRef, { threshold: sideBySide ? 0.6 : 0.35, once: true });
  const skipped = useRef(phase === 'done');
  /** The sequence, once it has started. */
  const playing = useRef<AbortController | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const span = spanRef.current;
    const areas = [leftRef.current, rightRef.current].filter((el) => el !== null);
    if (!stage || !span) return;
    const tiles = tilesIn(lettersRef.current);
    let width = stage.clientWidth;

    const layOut = () => {
      setHangers(hangersAbove(tiles, span));
      if (!skipped.current && !playing.current) scatter(tiles, areas);
    };
    layOut();
    // Text sizes change once the web fonts are in.
    void document.fonts.ready.then(layOut);

    // Width only: phones change the window's height as their toolbars come and go.
    const observer = new ResizeObserver(() => {
      if (stage.clientWidth === width) return;
      width = stage.clientWidth;
      if (playing.current) {
        playing.current.abort();
        settle(tiles);
        setPhase('done');
      }
      layOut();
    });
    observer.observe(stage);
    return () => {
      observer.disconnect();
    };
  }, [stageRef, spanRef, lettersRef, leftRef, rightRef]);

  useEffect(() => {
    const span = spanRef.current;
    const areas = [leftRef.current, rightRef.current].filter((el) => el !== null);
    if (!seen || skipped.current || playing.current || !span) return;
    const tiles = tilesIn(lettersRef.current);
    const controller = new AbortController();
    playing.current = controller;
    const raise = () => {
      setPhase('bridge');
    };
    playSequence(
      { tiles, areas, span, sideBySide: window.matchMedia(MEDIA.wide).matches },
      raise,
      controller.signal,
    )
      .catch(() => {
        // Stopped by a resize, or the browser can't animate: show it finished.
        settle(tiles);
      })
      .finally(() => {
        setPhase('done');
      });
  }, [seen, spanRef, lettersRef, leftRef, rightRef]);

  return { phase, hangers };
}

function tilesIn(letters: HTMLElement | null): HTMLElement[] {
  return letters ? [...letters.querySelectorAll<HTMLElement>('[data-letter]')] : [];
}

interface AudienceProps {
  title: string;
  brings: readonly string[];
  accent: string;
  listRef: RefObject<HTMLUListElement | null>;
  shown: boolean;
}

/** One of the two cards: who, and what they bring (which appears last). */
function Audience({ title, brings, accent, listRef, shown }: AudienceProps) {
  return (
    <div
      className={cn(
        'border border-t-3 border-border bg-bg p-6.5 text-center wide:grid wide:min-h-65.5 wide:content-center wide:px-4.5 lg:px-3',
        accent,
      )}
    >
      <h3 className="text-card-title font-medium wide:grid wide:min-h-[2.4em] wide:place-content-center xl:text-panel-title">
        {title}
      </h3>
      <ul
        ref={listRef}
        className="mt-4 grid min-h-26.5 place-content-center gap-1.25 text-text-muted lg:min-h-34 lg:gap-2.5 lg:text-lede"
      >
        {brings.map((item, i) => (
          <li
            key={item}
            style={{ transitionDelay: `${i * 120}ms` }}
            className={cn(
              'transition-[opacity,translate] duration-700 ease-out',
              !shown && 'translate-y-2 opacity-0',
            )}
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** THE BLUE BRIDGE in tiles, blue and pink in turn: three lines on phones, one later. */
function Letters({ lettersRef }: { lettersRef: RefObject<HTMLDivElement | null> }) {
  let count = 0;
  const words = WORDS.map((word) => ({
    word,
    tiles: Array.from(word, (letter) => ({ letter, index: count++ })),
  }));
  return (
    <div
      ref={lettersRef}
      role="img"
      aria-label={SITE_NAME}
      className="z-3 grid justify-items-center gap-1.75 wide:flex wide:gap-3.25 lg:gap-4"
    >
      {words.map(({ word, tiles }) => (
        <span key={word} className="flex gap-1 wide:gap-0.75 lg:gap-1">
          {tiles.map(({ letter, index }) => (
            <span
              key={index}
              data-letter
              className={cn(
                'grid h-9.25 w-7 place-items-center font-display text-h3 leading-none font-medium min-[23.75rem]:w-7.75 wide:h-11.5 wide:w-[clamp(1.625rem,2.95vw,2.1875rem)] lg:text-panel-title lg:leading-none',
                index % 2 === 0 ? 'bg-accent-tint text-primary' : 'bg-accent-2-tint text-accent-2',
              )}
            >
              {letter}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

/** The cable and its hangers, over the letters (side by side only). Grows from the middle. */
function Cable({ hangers, raised }: { hangers: readonly Hanger[]; raised: boolean }) {
  const gradientId = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${CABLE.width} ${CABLE.height}`}
      preserveAspectRatio="none"
      className={cn(
        'absolute top-[calc(50%-6.875rem)] left-0 hidden h-21.75 w-full overflow-visible transition-[clip-path] duration-1300 wide:block lg:top-[calc(50%-9.9375rem)] lg:h-34',
        raised ? '[clip-path:inset(-4%_0)]' : '[clip-path:inset(-4%_50%)]',
      )}
    >
      <linearGradient id={gradientId}>
        <stop className="[stop-color:var(--color-accent-soft)]" />
        <stop offset="1" className="[stop-color:var(--color-accent-2-soft)]" />
      </linearGradient>
      <path
        d={CABLE.path}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      {hangers.map(({ x, top }, i) => (
        <line
          key={i}
          x1={x}
          x2={x}
          y1={top}
          y2={CABLE.height + 1}
          vectorEffect="non-scaling-stroke"
          className="stroke-text/30"
        />
      ))}
    </svg>
  );
}

/** Each arrow: its line, and its head. */
const ARROWS = {
  across: {
    viewBox: '0 0 120 54',
    blue: ['M4 14H110', 'M104 7l8 7-8 7'],
    pink: ['M116 40H10', 'M16 33l-8 7 8 7'],
    className: 'top-[calc(50%+3.25rem)] left-[calc(50%-5rem)] hidden h-18 w-40 wide:block',
  },
  down: {
    viewBox: '0 0 350 170',
    blue: ['M42 4V158', 'M35 152l7 8 7-8'],
    pink: ['M308 166V12', 'M301 18l7-8 7 8'],
    className: 'inset-x-0 inset-y-4.5 h-[calc(100%-2.25rem)] w-full wide:hidden',
  },
} as const;

/** Both ways: blue one way, pink the other. The dashes stop off screen. */
function Arrows({ flowing }: { flowing: boolean }) {
  return Object.values(ARROWS).map(({ viewBox, blue, pink, className }) => (
    <svg
      key={viewBox}
      aria-hidden="true"
      viewBox={viewBox}
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('pointer-events-none absolute overflow-visible', className)}
    >
      {[
        { lines: blue, stroke: 'stroke-accent-soft' },
        { lines: pink, stroke: 'stroke-accent-2-soft' },
      ].map(({ lines: [line, head], stroke }) => (
        <g key={line} className={stroke}>
          <path d={line} opacity="0.3" />
          <path
            d={line}
            strokeDasharray="7 12"
            className={cn('animate-flow', !flowing && '[animation-play-state:paused]')}
          />
          <path d={head} />
        </g>
      ))}
    </svg>
  ));
}

import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import { AUTH_PATHS } from '../../../features/auth/paths';
import { cn } from '../../../lib/cn';
import { useAutoStep } from '../../../lib/useAutoStep';
import { useInView } from '../../../lib/useInView';
import { sweepButtonClasses } from '../../ui/sweepButtonClasses';
import { QuestionSection } from './QuestionSection';
import { SECTION_IDS } from './sectionIds';

const STEPS = [
  { title: 'A connection to Jodhpur', body: 'Birth, family, education or work.' },
  { title: 'A referral code', body: 'Ask a member you know.' },
  { title: 'Your application', body: 'Tell us about yourself.' },
  { title: 'A personal review', body: 'An admin reads every application.' },
] as const;
const LAST_STEP = STEPS.length - 1;
const STEP_MS = 3400;

/**
 * An example that can never work: real codes are never given an L or a 1
 * (server/src/lib/referralCode.ts).
 */
const EXAMPLE_CODE = 'EXAMPLE123';

/** Visitors only. Walks through the steps once; choosing one shows it and stops the walk. */
export function HowToJoin() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { threshold: 0.4 });
  const [chosen, setChosen] = useState(false);
  const [step, setStep] = useAutoStep(LAST_STEP, STEP_MS, inView && !chosen);

  return (
    <QuestionSection
      id={SECTION_IDS.join}
      question="How do I become a member?"
      intro="Every member is invited by a member."
      tone="default"
    >
      <div ref={ref} className="grid gap-5.5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-14">
        <ol className="grid grid-rows-[1fr_1fr_1fr_auto] md:py-3">
          {STEPS.map(({ title, body }, i) => (
            <li key={title} className="relative pb-1.5 pl-11.5">
              {i < LAST_STEP && (
                <span
                  aria-hidden="true"
                  className="absolute top-7.5 -bottom-1 left-3.5 w-0.5 bg-border"
                >
                  <span
                    className={cn(
                      'block size-full origin-top bg-bridge-down transition-transform duration-700 ease-out',
                      i >= step && 'scale-y-0',
                    )}
                  />
                </span>
              )}
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-0 left-0 z-1 grid size-7.5 place-items-center rounded-full border text-meta font-medium transition-colors duration-350',
                  i === step
                    ? 'border-primary bg-primary text-on-primary'
                    : i < step
                      ? 'border-accent-soft bg-accent-tint text-accent'
                      : 'border-border-strong/40 bg-bg text-text-muted',
                )}
              >
                {i + 1}
              </span>
              <button
                type="button"
                aria-current={i === step ? 'step' : undefined}
                onClick={() => {
                  setChosen(true);
                  setStep(i);
                }}
                className="block min-h-11 w-full pt-0.5 pb-3.5 text-left"
              >
                <span
                  className={cn(
                    'block font-display text-h3 font-medium transition-colors duration-300 lg:text-panel-title',
                    i === step ? 'text-primary' : 'text-text-muted',
                  )}
                >
                  {title}
                </span>
                <span className="block text-base text-text-muted">{body}</span>
              </button>
            </li>
          ))}
        </ol>

        {/* A picture of each step; the steps themselves say what happens. */}
        <div
          aria-hidden="true"
          className="grid min-h-65.5 content-center border border-border bg-surface px-6.5 py-7 select-none md:min-h-85 md:px-10 md:py-9.5 lg:min-h-[clamp(18.75rem,var(--spacing-band)-20rem,26rem)]"
        >
          <Panel shown={step === 0} title="What connects you to Jodhpur?">
            <Connections shown={step === 0} />
          </Panel>
          <Panel shown={step === 1} title="Enter your referral code">
            <Code shown={step === 1} />
          </Panel>
          <Panel shown={step === 2} title="Tell us about yourself">
            <Application shown={step === 2} />
          </Panel>
          <Panel shown={step === 3}>
            <Welcome shown={step === 3} />
          </Panel>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link to={AUTH_PATHS.signUp} className={sweepButtonClasses('blue', 'solid')}>
          Create your account
        </Link>
        <p className="text-sm text-text-muted">You need a referral code to apply.</p>
      </div>
    </QuestionSection>
  );
}

interface PanelProps {
  shown: boolean;
  title?: string;
  children: ReactNode;
}

/** All four share one grid cell, so the box is as tall as the tallest and never changes. */
function Panel({ shown, title, children }: PanelProps) {
  return (
    <div
      className={cn(
        'col-start-1 row-start-1 self-center transition-[opacity,translate,visibility] duration-450 ease-out',
        shown ? 'delay-180' : 'invisible translate-y-2.5 opacity-0',
      )}
    >
      {title && (
        <p className="mb-4 font-display text-card-title font-medium text-primary">{title}</p>
      )}
      {children}
    </div>
  );
}

const CONNECTIONS = [
  'I was born there',
  'Family roots',
  'I studied there',
  'I work there',
] as const;
const CHOSEN_CONNECTION = 'Family roots';

function Connections({ shown }: { shown: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2.25">
      {CONNECTIONS.map((label) => (
        <span
          key={label}
          className={cn(
            'border px-3 py-2.5 text-sm transition-colors duration-400',
            shown && label === CHOSEN_CONNECTION
              ? 'border-accent-soft bg-accent-tint text-primary delay-950'
              : 'border-border',
          )}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

function Code({ shown }: { shown: boolean }) {
  return (
    <>
      <div className="grid grid-cols-10 gap-0.75 min-[23.75rem]:gap-1.25">
        {Array.from(EXAMPLE_CODE).map((character, i) => (
          <span
            key={i}
            className="grid aspect-[1/1.35] place-items-center border-b-2 border-border-strong/40 font-display text-base font-medium text-primary md:text-h3"
          >
            <span
              style={shown ? { transitionDelay: `${500 + i * 100}ms` } : undefined}
              className={cn('transition-opacity', !shown && 'opacity-0')}
            >
              {character}
            </span>
          </span>
        ))}
      </div>
      <p className="mt-4 text-sm text-text-muted">Any member can share theirs with you.</p>
    </>
  );
}

const ANSWERS = [
  ['Occupation', 'Product designer'],
  ['Current city', 'Bengaluru, India'],
  ['Applying as', 'Member'],
] as const;

function Application({ shown }: { shown: boolean }) {
  return (
    <div className="grid gap-3.75">
      {ANSWERS.map(([label, answer], i) => (
        <div key={label} className="text-meta text-text-muted">
          {label}
          <span
            style={shown ? { transitionDelay: `${i * 500}ms` } : undefined}
            className={cn(
              'block border-b border-border-strong/40 pt-0.5 pb-1.75 text-base text-text transition-[clip-path] duration-700',
              shown ? '[clip-path:inset(0)]' : '[clip-path:inset(0_100%_0_0)]',
            )}
          >
            {answer}
          </span>
        </div>
      ))}
    </div>
  );
}

function Welcome({ shown }: { shown: boolean }) {
  return (
    <div className="flex items-center gap-4">
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent-tint text-accent">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-7"
        >
          <path
            pathLength="1"
            strokeDasharray="1"
            d="m5 12.5 4.5 4.5L19 7.5"
            className={cn(
              'transition-[stroke-dashoffset] duration-600',
              shown ? 'delay-700 [stroke-dashoffset:0]' : '[stroke-dashoffset:1]',
            )}
          />
        </svg>
      </span>
      <div>
        <p className="font-display text-card-title font-medium text-primary">You’re in. Welcome.</p>
        <p className="text-text-muted">An admin has approved your application.</p>
      </div>
    </div>
  );
}

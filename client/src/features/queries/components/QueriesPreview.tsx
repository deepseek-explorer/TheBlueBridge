import { useEffect, useState, type ReactNode } from 'react';

import { Avatar } from '../../../components/ui/Avatar';
import { buttonClasses } from '../../../components/ui/buttonClasses';
import { CategoryDot } from '../../../components/ui/CategoryDot';
import { PreviewFrame } from '../../../components/ui/PreviewFrame';
import { SegmentedTabs } from '../../../components/ui/SegmentedTabs';
import { cn } from '../../../lib/cn';
import { CARD } from '../../blogs/components/shared/cardClasses';
import { GlobeIcon, LockIcon } from '../../blogs/components/shared/Icons';
import { useCategories } from '../../categories/useCategories';
import { RoleLabel } from '../../members/components/RoleLabel';
import type { QueryVisibility } from '../model/types';
import { StatusBadge } from './QueryBadges';

/** Where an example is in its story. */
export type QueryStage =
  'blank' | 'typing' | 'typed' | 'unanswered' | 'replying' | 'answered' | 'thanked' | 'leaving';

/**
 * Made up, and labelled "Example": queries are for signed-in members, so a real one is never
 * shown here. No names, only roles. The categories are ones the site has.
 */
const EXAMPLES = [
  {
    category: 'Finance',
    visibility: 'public',
    question: 'How do I price my first freelance project?',
    answer: 'Start with your hours, then add what the result is worth to them.',
    thanks: 'That helps. Thank you!',
  },
  {
    category: 'Entrepreneurship',
    visibility: 'private',
    question: 'How do I negotiate a senior role?',
    answer: 'Lead with the results you have delivered, then name your range.',
    thanks: 'I will try this. Thank you!',
  },
] as const;

type Example = (typeof EXAMPLES)[number];

const TABS = [
  { id: 'public', label: 'Public' },
  { id: 'private', label: 'Private' },
] as const;

const TYPE_MS = 48;

const LAYER = 'col-start-1 row-start-1 min-w-0 transition-opacity duration-500';

interface QueriesPreviewProps {
  stage: QueryStage;
  /** Counts the examples shown so far; they take turns. */
  round: number;
}

/** Queries in small, on Home: a query is asked, answered and followed up. */
export function QueriesPreview({ stage, round }: QueriesPreviewProps) {
  const example = EXAMPLES[round % EXAMPLES.length] ?? EXAMPLES[0];
  const asking = stage === 'blank' || stage === 'typing' || stage === 'typed';
  return (
    <PreviewFrame>
      {/* The two pages lie on each other and fade over. */}
      <div className="grid h-full">
        <div className={cn(LAYER, 'flex flex-col', !asking && 'opacity-0')}>
          <AskForm example={example} stage={stage} />
        </div>
        <div className={cn(LAYER, (asking || stage === 'leaving') && 'opacity-0')}>
          <Topic example={example} stage={stage} />
        </div>
      </div>
    </PreviewFrame>
  );
}

function Heading({ children, category }: { children: ReactNode; category: string }) {
  const categories = useCategories();
  const color =
    categories.status === 'ready'
      ? categories.categories.find((c) => c.name === category)?.color
      : undefined;
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="flex min-w-0 items-center gap-2.5 font-display text-panel-title font-semibold text-primary">
        {color && <CategoryDot color={color} />}
        <span className="truncate">{children}</span>
      </p>
      <span className="shrink-0 rounded-full border border-border-strong bg-surface px-2.5 py-0.5 text-sm font-medium text-text">
        Example
      </span>
    </div>
  );
}

const OPTIONS = {
  public: { label: 'Public', Icon: GlobeIcon, text: 'Every signed-in member can read it.' },
  private: { label: 'Private', Icon: LockIcon, text: 'Only you, ambassadors and admins.' },
} as const satisfies Record<QueryVisibility, unknown>;

/** The Ask a query form (AskQueryDialog), with only what the story needs. */
function AskForm({ example, stage }: { example: Example; stage: QueryStage }) {
  return (
    <>
      <Heading category={example.category}>Ask in {example.category}</Heading>
      <p className="mt-3 text-sm text-text-muted">Who can see it?</p>
      <div className="mt-1.5 grid grid-cols-2 gap-2">
        {Object.entries(OPTIONS).map(([value, { label, Icon, text }]) => (
          <div
            key={value}
            className={cn(
              'grid grid-cols-[auto_1fr] gap-x-3 border p-3 sm:p-4',
              value === example.visibility
                ? 'border-primary bg-primary text-on-primary'
                : 'border-border bg-surface',
            )}
          >
            <Icon className="mt-0.5 size-5" />
            <span className="font-medium">{label}</span>
            <span className="col-span-2 mt-1 text-sm opacity-80 sm:col-span-1 sm:col-start-2">
              {text}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-text-muted">Your query</p>
      <div className="mt-1.5 min-h-20 flex-1 border border-border-strong bg-surface px-3.5 py-2.5 text-text">
        {stage === 'typing' ? (
          <Typing text={example.question} />
        ) : (
          stage !== 'blank' && example.question
        )}
      </div>
      <div className="mt-3 flex justify-end">
        <span className={buttonClasses()}>Post query</span>
      </div>
    </>
  );
}

/** Writes the text a letter at a time, from when it mounts. */
function Typing({ text }: { text: string }) {
  const [length, setLength] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setLength((n) => n + 1);
    }, TYPE_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  return (
    <>
      {text.slice(0, length)}
      <span className="ml-px inline-block h-[1.1em] w-px bg-text align-text-bottom" />
    </>
  );
}

/** The topic's page, with the query in it. */
function Topic({ example, stage }: { example: Example; stage: QueryStage }) {
  const isPrivate = example.visibility === 'private';
  const answered = stage === 'answered' || stage === 'thanked' || stage === 'leaving';
  const thanked = stage === 'thanked' || stage === 'leaving';
  return (
    <>
      <Heading category={example.category}>{example.category} Queries</Heading>
      <div className="mt-2.5">
        <SegmentedTabs
          tabs={TABS}
          value={example.visibility}
          onChange={() => undefined}
          label="Public and private queries"
          idPrefix="example"
        />
      </div>
      <div className={cn(CARD, 'mt-2.5 sm:p-4')}>
        <div className="flex items-start justify-between gap-3">
          <Person who="member" size="md" />
          <StatusBadge status={answered ? 'answered' : 'unanswered'} />
        </div>
        <p className="mt-2 font-display text-h3 leading-snug font-semibold text-primary">
          {example.question}
        </p>
        {isPrivate && (
          <p className="mt-1.5 flex gap-2 text-sm text-text-muted">
            <LockIcon className="mt-0.5 text-text" />
            Only you, the topic’s ambassadors and admins can see this.
          </p>
        )}
        {/* The dots and the reply share a place, which is kept from the start. */}
        <div className="mt-2.5 grid">
          <Entry shown={stage === 'replying'} line="border-accent-soft">
            <Person who="ambassador" size="sm" />
            <TypingDots />
          </Entry>
          <Entry shown={answered} line="border-accent-soft">
            <Person who="ambassador" size="sm" />
            <p className="mt-1">{example.answer}</p>
          </Entry>
        </div>
        <div className="mt-2.5 grid">
          <Entry shown={thanked} line="border-accent-2-soft">
            <Person who="member" size="sm" />
            <p className="mt-1">{example.thanks}</p>
          </Entry>
        </div>
      </div>
    </>
  );
}

function Entry({ shown, line, children }: { shown: boolean; line: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'col-start-1 row-start-1 border-l-2 pl-3.5',
        line,
        shown ? 'transition-[opacity,translate] duration-500 ease-out' : 'translate-y-2 opacity-0',
      )}
    >
      {children}
    </div>
  );
}

function TypingDots() {
  return (
    <span className="mt-1 flex h-6 items-center gap-1.5">
      {[0, 200, 400].map((delay) => (
        <span
          key={delay}
          style={{ animationDelay: `${delay}ms` }}
          className="size-2 animate-shimmer rounded-full bg-accent"
        />
      ))}
    </span>
  );
}

const NAMES = { member: 'Member', ambassador: 'Ambassador' } as const;

function Person({ who, size }: { who: keyof typeof NAMES; size: 'sm' | 'md' }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar user={{ id: who, name: NAMES[who] }} size={size} />
      <RoleLabel role={who} />
    </div>
  );
}

import { useRef, type ReactNode } from 'react';

import { BlogsPreview } from '../../../features/blogs/components/BlogsPreview';
import { BLOGS_PATH } from '../../../features/blogs/lib/paths';
import {
  QueriesPreview,
  type QueryStage,
} from '../../../features/queries/components/QueriesPreview';
import { QUERIES_PATH } from '../../../features/queries/lib/paths';
import { useBeat } from '../../../lib/useBeat';
import { useInView } from '../../../lib/useInView';
import { MEDIA, useMediaQuery } from '../../../lib/useMediaQuery';
import type { Tone } from '../../layout/Section';
import { BridgeLink } from '../../ui/BridgeLink';
import { QuestionSection } from './QuestionSection';
import { SECTION_IDS } from './sectionIds';

interface Beat {
  ms: number;
  stage: QueryStage;
  /** Blogs changes its filter as this beat starts: only ever while Queries stands still. */
  blogs?: true;
}

/** One example query, start to finish (about 13 s). Both previews keep this one time. */
const BEATS: readonly Beat[] = [
  { ms: 600, stage: 'blank' },
  { ms: 2700, stage: 'typing' },
  { ms: 900, stage: 'typed', blogs: true },
  { ms: 1500, stage: 'unanswered' },
  { ms: 1500, stage: 'replying' },
  { ms: 1000, stage: 'answered' },
  { ms: 1400, stage: 'answered', blogs: true },
  { ms: 2400, stage: 'thanked' },
  { ms: 900, stage: 'thanked', blogs: true },
  { ms: 500, stage: 'leaving' },
];
const DURATIONS = BEATS.map(({ ms }) => ms);
const BLOG_TURNS = BEATS.filter(({ blogs }) => blogs).length;

/** Blogs and Queries, each as a small moving picture of its page and a link to it. */
export function WhatHappensInside({ tone }: { tone: Tone }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { threshold: 0.15 });
  const still = useMediaQuery(MEDIA.reducedMotion);
  const beat = useBeat(DURATIONS, inView && !still);

  const round = Math.floor(beat / BEATS.length);
  const inRound = beat % BEATS.length;
  const turn = round * BLOG_TURNS + BEATS.slice(0, inRound + 1).filter(({ blogs }) => blogs).length;

  return (
    <QuestionSection id={SECTION_IDS.inside} question="What happens inside?" tone={tone}>
      <div ref={ref} className="grid gap-12 wide:grid-cols-2 wide:gap-8">
        <Place
          title="Blogs"
          body="Members share insights from their work, start discussions and learn from one another."
          preview={<BlogsPreview turn={turn} />}
          link={<BridgeLink to={BLOGS_PATH}>Read blogs</BridgeLink>}
        />
        <Place
          title="Queries"
          body="Bring a question, publicly or privately, and get guidance from ambassadors who know the field."
          preview={
            <QueriesPreview
              round={round}
              stage={still ? 'thanked' : (BEATS[inRound]?.stage ?? 'blank')}
            />
          }
          link={<BridgeLink to={QUERIES_PATH}>Ask a query</BridgeLink>}
        />
      </div>
    </QuestionSection>
  );
}

interface PlaceProps {
  title: string;
  body: string;
  preview: ReactNode;
  link: ReactNode;
}

function Place({ title, body, preview, link }: PlaceProps) {
  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="text-panel-title font-medium text-primary">{title}</h3>
      <p className="mt-1 mb-3.5 text-lede-sm text-text-muted">{body}</p>
      {/* At the bottom, so the two line up when one text runs longer. */}
      <div className="mt-auto">{preview}</div>
      <p className="mt-1.5">{link}</p>
    </div>
  );
}

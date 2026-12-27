import { useId, useRef, type ReactNode } from 'react';

import { useHashTarget } from '../../../lib/useHashTarget';
import { Container } from '../../layout/Container';
import { Section, type Tone } from '../../layout/Section';
import { SectionHeading } from '../../ui/SectionHeading';

interface QuestionSectionProps {
  /** The section's #hash: links to it bring it into view, clear of the header. */
  id: string;
  question: string;
  /** One line under the question. */
  intro?: string;
  tone: Tone;
  children: ReactNode;
}

/**
 * A home page section: the question it answers as its heading, then the answer. From `lg` all are equally tall (`--spacing-band`), with their content centred.
 */
export function QuestionSection({ id, question, intro, tone, children }: QuestionSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useHashTarget(id, ref);

  return (
    <Section tone={tone} spacing="none" aria-labelledby={titleId}>
      {/* The hash target takes focus, so the next Tab continues from here. */}
      <div
        ref={ref}
        id={id}
        tabIndex={-1}
        className="py-18 md:py-23 lg:flex lg:min-h-band lg:flex-col lg:justify-center lg:py-8"
      >
        <Container>
          <SectionHeading id={titleId} intro={intro}>
            {question}
          </SectionHeading>
          <div className="mt-band-gap">{children}</div>
        </Container>
      </div>
    </Section>
  );
}

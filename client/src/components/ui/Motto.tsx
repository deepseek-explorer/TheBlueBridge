import { Fragment } from 'react';

import { MOTTO } from '../../app/site';
import { cn } from '../../lib/cn';

/** "Connection, Community, Confluence" in soft italics, joined by short lines (the footer). */
export function Motto({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        'flex items-center justify-center gap-2.25 font-display text-motto text-text-muted italic md:gap-4 md:text-card-title',
        className,
      )}
    >
      {MOTTO.map((word, i) => (
        <Fragment key={word}>
          {i > 0 && (
            <span aria-hidden="true" className="h-0.5 w-4.5 bg-bridge opacity-70 md:w-8.5" />
          )}
          <span>{word}</span>
        </Fragment>
      ))}
    </p>
  );
}

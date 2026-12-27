import type { ComponentPropsWithoutRef } from 'react';
import { Link } from 'react-router';

import { cn } from '../../lib/cn';

/** A text link standing on the blue-to-pink line. */
export function BridgeLink({
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<typeof Link>) {
  return (
    <Link
      className={cn(
        'group inline-flex min-h-11 items-center text-excerpt font-medium text-primary',
        className,
      )}
      {...props}
    >
      <span className="relative py-1 group-hover:text-accent after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-bridge">
        {children}
      </span>
    </Link>
  );
}

import type { ReactNode } from 'react';

/**
 * A page of the site shown small, as a picture: its real components, cut off at a fixed height
 * (so nothing around it moves as it changes). `inert` and hidden from assistive tech: nothing
 * in it can be clicked or focused. Say what it shows, and link to the page, beside it.
 */
export function PreviewFrame({ children }: { children: ReactNode }) {
  return (
    <div
      inert
      aria-hidden="true"
      className="h-112 overflow-hidden border border-border bg-bg p-3.5 select-none min-[23.75rem]:h-100 lg:h-[clamp(18.75rem,var(--spacing-band)-20rem,28rem)]"
    >
      <div className="h-full preview-scale">{children}</div>
    </div>
  );
}

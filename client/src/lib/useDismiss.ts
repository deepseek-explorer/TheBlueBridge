import { useEffect, type RefObject } from 'react';

import { useLatest } from './useQuery';

/**
 * Closes something that opens in place (a menu; not a modal) on Escape, on a click or tap
 * outside `wrapperRef`, and when focus moves outside it. Escape also puts focus back on
 * `buttonRef`.
 */
export function useDismiss(
  open: boolean,
  close: () => void,
  wrapperRef: RefObject<HTMLElement | null>,
  buttonRef: RefObject<HTMLElement | null>,
): void {
  const closeRef = useLatest(close);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) closeRef.current();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      closeRef.current();
      buttonRef.current?.focus();
    };
    // Focus moved to something outside (Tab past the end). A click on plain text inside has
    // no related target and keeps it open.
    const wrapper = wrapperRef.current;
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && !wrapper?.contains(next)) closeRef.current();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    wrapper?.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      wrapper?.removeEventListener('focusout', onFocusOut);
    };
  }, [open, closeRef, wrapperRef, buttonRef]);
}

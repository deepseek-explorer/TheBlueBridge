import { useEffect, useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { useAuth } from '../authContext';

const SLOW_AFTER_MS = 5_000;

/**
 * Shown beside a loading account: nothing at first, then a way out for when the server is slow
 * or not answering.
 */
export function SlowAccountHelp() {
  const { startOver } = useAuth();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSlow(true);
    }, SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  return (
    <div role="status" className="flex flex-col items-center gap-4">
      {slow && (
        <>
          <p className="text-sm text-text-muted">This is taking longer than usual.</p>
          <Button variant="outline" onClick={() => void startOver()}>
            Sign in again
          </Button>
        </>
      )}
    </div>
  );
}

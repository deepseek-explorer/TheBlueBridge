import { useAuth } from './authContext';
import { hasStoredSession } from './authStorage';

/**
 * True for someone signed out. While auth loads it goes by whether this browser holds a session,
 * so what is only for visitors ("Join", how to become a member) never flashes up for a member,
 * and visitors see it at once.
 */
export function useIsVisitor(): boolean {
  const { state } = useAuth();
  return state.status === 'signedOut' || (state.status === 'loading' && !hasStoredSession());
}

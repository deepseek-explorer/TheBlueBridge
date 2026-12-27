import { useId, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';

import { Avatar } from '../../../components/ui/Avatar';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { sweepButtonClasses } from '../../../components/ui/sweepButtonClasses';
import { useQuery } from '../../../lib/useQuery';
import { useAuth } from '../../auth/authContext';
import { AUTH_PATHS, signInPathFor } from '../../auth/paths';
import { fetchMembersNamed } from '../api';
import { MemberProfilePanel } from '../components/MemberProfilePanel';
import type { MapMember, MemberSummary } from '../types';

interface MapMemberDialogsProps {
  /** Who was chosen on the map; something is open while this is set. */
  member: MapMember | null;
  onClose: () => void;
}

/**
 * What choosing someone on the map opens: her profile for approved members, as in the
 * directory; for everyone else a small card with what the map already shows.
 */
export function MapMemberDialogs({ member, onClose }: MapMemberDialogsProps) {
  const { state } = useAuth();
  if (state.status === 'signedIn' && state.me.status === 'approved') {
    return <FoundProfile viewerId={state.me.id} member={member} onClose={onClose} />;
  }
  return (
    <MemberCardDialog member={member} onClose={onClose}>
      <NextStep />
    </MemberCardDialog>
  );
}

const FIRST_NAME = /^\S+/;

function FoundProfile({ viewerId, member, onClose }: MapMemberDialogsProps & { viewerId: string }) {
  const name = member?.name ?? '';
  const found = useQuery(`members/named/${name}`, (signal) =>
    name ? fetchMembersNamed(name, signal) : Promise.resolve([]),
  );
  /** Chosen among members who share the name. */
  const [picked, setPicked] = useState<MemberSummary | null>(null);
  const matches = member && found.data;
  const only = matches?.length === 1 ? matches[0] : undefined;
  const profile = member ? (picked ?? only ?? null) : null;

  const close = () => {
    setPicked(null);
    onClose();
  };

  return (
    <>
      {/* Only when the name alone doesn't lead to one profile. While it loads, her ring on the
          map pulses. */}
      <MemberCardDialog
        member={profile || found.status === 'loading' ? null : member}
        onClose={close}
      >
        {found.status === 'error' ? (
          <>
            <p role="alert" className="text-text-muted">
              Her profile couldn’t be opened. Check your connection and try again.
            </p>
            <Button variant="outline" onClick={found.retry} className="mt-5">
              Try again
            </Button>
          </>
        ) : matches && matches.length > 1 ? (
          <>
            <p className="text-text-muted">
              {matches.length} members share this name. Whose profile would you like to see?
            </p>
            <ul className="mt-4 flex flex-col gap-2 text-left">
              {matches.map((match) => (
                <li key={match.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setPicked(match);
                    }}
                    className="flex w-full items-center gap-4 border border-border bg-surface px-4 py-3 text-left transition-colors hover:border-border-strong"
                  >
                    <Avatar user={match} size="lg" />
                    <span className="min-w-0">
                      <span className="block font-medium wrap-break-word">{match.name}</span>
                      <span className="block text-sm wrap-break-word text-text-muted">
                        {match.occupation}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-text-muted">
            {FIRST_NAME.exec(name)?.[0]}’s profile isn’t available any more.
          </p>
        )}
      </MemberCardDialog>
      <MemberProfilePanel viewerId={viewerId} member={profile} onClose={close} />
    </>
  );
}

/** What this viewer can do to see full profiles. */
function NextStep() {
  const { state } = useAuth();
  const { pathname, search } = useLocation();
  if (state.status === 'loading') return null;
  if (state.status === 'signedIn') {
    return state.me.status === 'pending' ? (
      <>
        <p className="text-text-muted">
          You can view her profile once an admin approves your account.
        </p>
        <Link to={AUTH_PATHS.account} className={`mt-5 ${sweepButtonClasses('blue', 'solid')}`}>
          Check your status
        </Link>
      </>
    ) : (
      <p className="text-text-muted">Your account isn’t active, so you can’t view her profile.</p>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <Link to={signInPathFor(pathname + search)} className={sweepButtonClasses('blue', 'solid')}>
        Sign in to view her profile
      </Link>
      <Link
        to={AUTH_PATHS.signUp}
        className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-accent-2-soft underline-offset-4 hover:decoration-text"
      >
        Create your account
      </Link>
    </div>
  );
}

/** A small card with her photo and name, and what comes next. */
function MemberCardDialog({
  member,
  onClose,
  children,
}: MapMemberDialogsProps & { children: ReactNode }) {
  const titleId = useId();
  return (
    <Dialog open={member !== null} onClose={onClose} labelledBy={titleId}>
      {member && (
        <div className="relative overflow-y-auto px-gutter py-10 text-center">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-2 right-2 grid size-11 place-items-center text-text-muted transition-colors hover:text-text"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none">
              <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
          <Avatar
            user={{ id: member.key, name: member.name, avatarUrl: member.photoUrl }}
            size="2xl"
            className="mx-auto"
          />
          <h2 id={titleId} className="mt-4 mb-4 text-panel-title font-medium wrap-break-word">
            {member.name}
          </h2>
          {children}
        </div>
      )}
    </Dialog>
  );
}

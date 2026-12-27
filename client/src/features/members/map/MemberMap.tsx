import { useId, useRef, useState } from 'react';

import { Container } from '../../../components/layout/Container';
import { Section } from '../../../components/layout/Section';
import { SectionHeading } from '../../../components/ui/SectionHeading';
import { sweepButtonClasses } from '../../../components/ui/sweepButtonClasses';
import { cn } from '../../../lib/cn';
import { useQuery } from '../../../lib/useQuery';
import { fetchMapMembers } from '../api';
import type { MapMember } from '../types';
import { MapMemberDialogs } from './MapMemberDialogs';
import { MapSurface, type MapSurfaceHandle } from './MapSurface';

const NOBODY: MapMember[] = [];
const TOOL = sweepButtonClasses('blue', 'paper', 'small');

/**
 * The Community page's opening: every approved member, joined by lines in the bridge's colours, on
 * a map without end. Public, so it knows only names, photos and random keys. `data-nosnippet`
 * keeps the names out of search results' previews.
 */
export function MemberMap() {
  const titleId = useId();
  const query = useQuery('members/map', fetchMapMembers);
  const members = query.data ?? NOBODY;
  const [selected, setSelected] = useState<MapMember | null>(null);
  const mapRef = useRef<MapSurfaceHandle>(null);

  return (
    <Section
      spacing="none"
      aria-labelledby={titleId}
      data-nosnippet=""
      className="flex flex-col lg:h-map"
    >
      <Container className="flex flex-col gap-5 pt-10 pb-6 sm:flex-row sm:items-end sm:justify-between lg:pt-9">
        <SectionHeading as="h1" id={titleId}>
          Meet the community
        </SectionHeading>
        {members.length > 0 && (
          <button
            type="button"
            onClick={() => mapRef.current?.recentre()}
            className={cn(TOOL, 'self-start sm:self-auto')}
          >
            Recentre
          </button>
        )}
      </Container>

      <MapSurface
        ref={mapRef}
        members={members}
        selectedKey={selected?.key ?? null}
        onSelect={setSelected}
        className="h-map-phone border-y border-border bg-map lg:h-auto lg:min-h-0 lg:flex-1"
      >
        {query.status === 'loading' ? (
          <Message>
            <p role="status" className="animate-shimmer">
              Loading members…
            </p>
          </Message>
        ) : query.status === 'error' ? (
          <Message>
            <p role="alert">The map didn’t load. Check your connection and try again.</p>
            <button type="button" onClick={query.retry} className={TOOL}>
              Try again
            </button>
          </Message>
        ) : (
          members.length === 0 && (
            <Message>
              <p>No members yet.</p>
            </Message>
          )
        )}
      </MapSurface>

      {members.length > 0 && (
        <ul aria-label="Members on the map" className="sr-only">
          {members.map(({ key, name }) => (
            <li key={key}>{name}</li>
          ))}
        </ul>
      )}

      <MapMemberDialogs
        member={selected}
        onClose={() => {
          setSelected(null);
        }}
      />
    </Section>
  );
}

/** Over the empty map: loading, failed or nobody yet. */
function Message({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-4 px-gutter text-center text-text-muted *:pointer-events-auto">
      {children}
    </div>
  );
}

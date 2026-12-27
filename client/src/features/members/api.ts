import { apiRequest, apiUrl, retryTransient } from '../../lib/api';
import type { Page } from '../../lib/usePagedList';
import type { Role } from '../auth/types';
import { getAccessToken } from '../auth/session';
import type { MapMember, MemberProfile, MemberSummary } from './types';

export const DIRECTORY_PAGE_SIZE = 20;

/** Directory search. Mirrors DIRECTORY_SEARCH_LIMITS in server/src/features/members. */
export const DIRECTORY_SEARCH_RULES = { queryMin: 2, queryMax: 100, debounceMs: 300 } as const;

export interface DirectoryFilters {
  /** Name or occupation; sent only from `queryMin` characters. */
  q: string;
  /** Any of these roles; empty means everyone. */
  roles: readonly Role[];
}

/** How many match in each role, across all pages. */
export type DirectoryCounts = Record<Role, number>;

export async function fetchDirectoryPage(
  filters: DirectoryFilters,
  cursor: string | null,
  limit: number,
  signal: AbortSignal,
): Promise<Page<MemberSummary, DirectoryCounts>> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor !== null) params.set('cursor', cursor);
  if (filters.q) params.set('q', filters.q);
  if (filters.roles.length > 0) params.set('roles', filters.roles.join(','));
  const data = (await apiRequest(`/members?${params}`, {
    token: await getAccessToken(),
    signal,
  })) as { members: MemberSummary[]; nextCursor: string | null; counts: DirectoryCounts };
  return { items: data.members, nextCursor: data.nextCursor, meta: data.counts };
}

/** How many approved people the community has. Public. */
export async function fetchCommunitySize(signal: AbortSignal): Promise<number> {
  const data = (await apiRequest('/members/count', { signal })) as { count: number };
  return data.count;
}

/** Everyone on the member map. Public: names, photos and random keys only. */
export async function fetchMapMembers(signal: AbortSignal): Promise<MapMember[]> {
  const data = (await retryTransient(
    () => apiRequest('/members/map', { signal }),
    [1000, 3000],
    signal,
  )) as { members: MapMember[] };
  return data.members.map((member) => ({
    ...member,
    photoUrl: member.photoUrl && apiUrl(member.photoUrl),
  }));
}

/**
 * The members with exactly this name, from the directory (approved viewers only). The map says
 * nothing that identifies a profile, so this is how one is found from it: usually one person,
 * more when members share a name.
 */
export async function fetchMembersNamed(
  name: string,
  signal: AbortSignal,
): Promise<MemberSummary[]> {
  const { queryMin, queryMax } = DIRECTORY_SEARCH_RULES;
  const q = name.length >= queryMin ? name.slice(0, queryMax) : '';
  const found: MemberSummary[] = [];
  let cursor: string | null = null;
  do {
    const page: Page<MemberSummary, DirectoryCounts> = await fetchDirectoryPage(
      { q, roles: [] },
      cursor,
      50,
      signal,
    );
    found.push(...page.items.filter((member) => member.name === name));
    cursor = page.nextCursor;
  } while (cursor !== null);
  return found;
}

/** A member's full profile (approved viewers only). Cached by the caller (useQuery). */
export async function fetchProfile(memberId: string, signal: AbortSignal): Promise<MemberProfile> {
  const data = (await apiRequest(`/members/${encodeURIComponent(memberId)}`, {
    token: await getAccessToken(),
    signal,
  })) as { member: MemberProfile };
  return data.member;
}

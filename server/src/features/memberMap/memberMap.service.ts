import type { Db } from '../../db/schema.ts';
import { toAvatarThumbnail } from '../../lib/avatarImage.ts';
import type { AvatarStorage } from '../../lib/avatarStorage.ts';
import type { PublicKeyer } from '../../lib/publicKeys.ts';
import { selectMapMembers } from './memberMap.repository.ts';

/**
 * One person on the public map. Everyone on the internet can read this: never add an id, a
 * role, contact details, a place, an occupation or anything about referrals.
 */
export interface MapMemberDto {
  /** Stable and random-looking; not the user id, and nothing leads from it to the id. */
  key: string;
  name: string;
  /** A path on the API's own origin; null without a photo. Never the stored file's URL,
      which contains the user id. */
  photoUrl: string | null;
}

export interface MemberMap {
  members(): Promise<MapMemberDto[]>;
  /** The small photo behind a `photoUrl`; null when it is on nobody's place on the map. */
  photo(token: string): Promise<Buffer | null>;
}

interface Snapshot {
  members: MapMemberDto[];
  /** Photo token → stored key, for approved people only. */
  photoKeys: Map<string, string>;
}

export const MAP_PHOTOS_PATH = '/members/map/photos';

/** How long one reading of the database serves everyone. Bounds how late a change shows. */
const SNAPSHOT_MS = 60_000;

/**
 * The public member map. Holds one recent snapshot and the small photos of the people in it, in
 * memory, so a busy page costs one query a minute and each photo is fetched and shrunk once.
 */
export function createMemberMap(deps: {
  db: Db;
  avatars: AvatarStorage;
  publicKey: PublicKeyer;
}): MemberMap {
  const { db, avatars, publicKey } = deps;
  let current: { readAt: number; snapshot: Promise<Snapshot> } | null = null;
  const thumbnails = new Map<string, Promise<Buffer>>();

  async function read(): Promise<Snapshot> {
    const photoKeys = new Map<string, string>();
    const members = (await selectMapMembers(db)).map((row): MapMemberDto => {
      let photoUrl: string | null = null;
      if (row.avatar_key !== null && avatars.enabled) {
        const token = publicKey('photo', row.avatar_key);
        photoKeys.set(token, row.avatar_key);
        photoUrl = `/api${MAP_PHOTOS_PATH}/${token}`;
      }
      return { key: publicKey('member', row.user_id), name: row.name, photoUrl };
    });
    // By key, so the order says nothing about who joined when or who does what.
    members.sort((a, b) => (a.key < b.key ? -1 : 1));
    for (const token of thumbnails.keys()) if (!photoKeys.has(token)) thumbnails.delete(token);
    return { members, photoKeys };
  }

  function snapshot(): Promise<Snapshot> {
    if (current && Date.now() - current.readAt < SNAPSHOT_MS) return current.snapshot;
    const reading = { readAt: Date.now(), snapshot: read() };
    current = reading;
    // A failed reading is not kept: the next request tries again.
    reading.snapshot.catch(() => {
      if (current === reading) current = null;
    });
    return reading.snapshot;
  }

  return {
    members: async () => (await snapshot()).members,
    async photo(token) {
      const key = (await snapshot()).photoKeys.get(token);
      if (key === undefined) return null;
      let thumbnail = thumbnails.get(token);
      if (!thumbnail) {
        thumbnail = avatars.get(key).then(toAvatarThumbnail);
        thumbnails.set(token, thumbnail);
        thumbnail.catch(() => thumbnails.delete(token));
      }
      return thumbnail;
    },
  };
}

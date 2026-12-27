import type { Db } from '../../db/schema.ts';

/** What the public map needs of approved people, and nothing else (users_directory_idx). */
export function selectMapMembers(db: Db) {
  return db
    .selectFrom('users')
    .select(['user_id', 'name', 'avatar_key'])
    .where('status', '=', 'approved')
    .execute();
}

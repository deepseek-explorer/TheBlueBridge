import { Router } from 'express';

import type { ClientIpHeader } from '../../config/env.ts';
import type { Db } from '../../db/schema.ts';
import type { AvatarStorage } from '../../lib/avatarStorage.ts';
import type { PublicKeyer } from '../../lib/publicKeys.ts';
import { mapPhotoRateLimit, memberMapRateLimit } from '../../middleware/rateLimits.ts';
import { getMapPhotoHandler, listMapMembersHandler } from './memberMap.handlers.ts';
import { createMemberMap, MAP_PHOTOS_PATH } from './memberMap.service.ts';

/**
 * The Community page's member map, open to everyone, signed in or not. Mounted before the
 * general rate limit: a wide map loads many photos, which must not use up the visitor's budget
 * for the rest of the site. Each route has its own limit instead.
 */
export function memberMapRoutes(deps: {
  db: Db;
  avatars: AvatarStorage;
  publicKey: PublicKeyer;
  clientIpHeader: ClientIpHeader | null;
}): Router {
  const map = createMemberMap(deps);
  const router = Router();
  router.get('/members/map', memberMapRateLimit(deps.clientIpHeader), listMapMembersHandler(map));
  router.get(
    `${MAP_PHOTOS_PATH}/:token`,
    mapPhotoRateLimit(deps.clientIpHeader),
    getMapPhotoHandler(map),
  );
  return router;
}

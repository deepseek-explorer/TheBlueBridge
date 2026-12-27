import type { RequestHandler } from 'express';

import { AppError } from '../../lib/errors.ts';
import type { MemberMap } from './memberMap.service.ts';

const NOINDEX = 'noindex, nofollow, noimageindex';

/** Public: every approved person's name, photo address and random key. */
export function listMapMembersHandler(map: MemberMap): RequestHandler {
  return async (_req, res) => {
    const members = await map.members();
    res.set({ 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': NOINDEX });
    res.json({ members });
  };
}

/** Public: one small photo from the map. */
export function getMapPhotoHandler(map: MemberMap): RequestHandler<{ token: string }> {
  return async (req, res) => {
    const photo = await map.photo(req.params.token);
    if (!photo) throw new AppError('NOT_FOUND', 'This photo isn’t on the map.');
    res.set({
      // A new photo gets a new address, so this only bounds how long a removed one lingers.
      'Cache-Control': 'public, max-age=3600',
      // The site is on another origin; helmet's default would stop its <img> from loading this.
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'X-Robots-Tag': NOINDEX,
    });
    res.type('webp').send(photo);
  };
}

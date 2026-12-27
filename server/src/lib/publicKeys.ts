import { createHmac, hkdfSync } from 'node:crypto';

/** Turns a private value (an id, a storage key) into an opaque name that is safe to publish. */
export type PublicKeyer = (kind: string, value: string) => string;

/**
 * Names that stay the same between visits and restarts, yet say nothing about what they stand
 * for: an HMAC with a key derived (HKDF) from a secret the server already holds, so no new
 * setting is needed. Without that secret nobody can go from a name to an id, or check a guess.
 * `purpose` separates uses; changing the secret changes every name.
 */
export function createPublicKeyer(secret: string, purpose: string): PublicKeyer {
  const key = Buffer.from(hkdfSync('sha256', secret, '', purpose, 32));
  return (kind, value) =>
    createHmac('sha256', key)
      .update(`${kind}:${value}`)
      .digest()
      .subarray(0, 16)
      .toString('base64url');
}

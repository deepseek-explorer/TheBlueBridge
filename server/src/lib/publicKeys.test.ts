import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createPublicKeyer } from './publicKeys.ts';

const ID = '3f2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b';

describe('createPublicKeyer', () => {
  it('gives the same short, URL-safe name every time', () => {
    const name = createPublicKeyer('a-secret', 'map')('member', ID);
    assert.match(name, /^[\w-]{22}$/);
    assert.equal(createPublicKeyer('a-secret', 'map')('member', ID), name);
  });

  it('changes with the secret, the purpose, the kind and the value', () => {
    const names = [
      createPublicKeyer('a-secret', 'map')('member', ID),
      createPublicKeyer('b-secret', 'map')('member', ID),
      createPublicKeyer('a-secret', 'other')('member', ID),
      createPublicKeyer('a-secret', 'map')('photo', ID),
      createPublicKeyer('a-secret', 'map')('member', ID.replace('3', '4')),
    ];
    assert.equal(new Set(names).size, names.length);
  });
});

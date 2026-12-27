import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';

import sharp from 'sharp';

import { DISABLED_AVATAR_STORAGE } from '../../src/lib/avatarStorage.ts';
import { createTestDatabase, skipWithoutDatabase, type TestDatabase } from '../support/database.ts';
import { createFakeAvatarStorage, type FakeAvatarStorage } from '../support/fakeAvatarStorage.ts';
import { insertUser, type TestUser } from '../support/fixtures.ts';
import { startTestApp, type TestApp } from '../support/testApp.ts';

interface MapBody {
  members: Record<string, unknown>[];
}

/** The public member map: who is on it, exactly what it says of them, and how long it is kept. */
describe('member map', { skip: skipWithoutDatabase }, () => {
  let t: TestDatabase;
  let app: TestApp;
  let storage: FakeAvatarStorage;

  before(async () => {
    t = await createTestDatabase();
  });
  after(async () => {
    await t.drop();
  });
  beforeEach(async () => {
    await t.reset();
    storage = createFakeAvatarStorage();
    app = await startTestApp({ db: t.db, avatars: storage });
  });
  afterEach(async () => {
    mock.timers.reset();
    await app.close();
  });

  const read = async () => {
    const res = await app.get<MapBody>('/members/map');
    assert.equal(res.status, 200);
    return res;
  };
  const names = async () => (await read()).body.members.map((m) => m.name).sort();

  async function givePhoto(user: TestUser): Promise<string> {
    const key = `avatars/${user.id}/${crypto.randomUUID()}.webp`;
    storage.objects.set(
      key,
      await sharp({ create: { width: 512, height: 512, channels: 3, background: '#335599' } })
        .webp()
        .toBuffer(),
    );
    await t.db
      .updateTable('users')
      .set({ avatar_key: key })
      .where('user_id', '=', user.id)
      .execute();
    return key;
  }
  /** A photo address from the map, fetched as the browser would. */
  const fetchPhoto = (path: unknown) => fetch(new URL(String(path), app.base));

  it('shows approved people only, whatever their role', async () => {
    await insertUser(t.db, { role: 'admin', name: 'Admin' });
    await insertUser(t.db, { role: 'ambassador', categories: ['Tech'], name: 'Ambassador' });
    await insertUser(t.db, { name: 'Member' });
    for (const status of ['pending', 'rejected', 'suspended'] as const) {
      await insertUser(t.db, { status, name: status });
    }
    assert.deepEqual(await names(), ['Admin', 'Ambassador', 'Member']);
  });

  it('says a name, a photo address and a random key, and nothing else', async () => {
    const referrer = await insertUser(t.db, { role: 'admin', name: 'Admin' });
    const member = await insertUser(t.db, { name: 'Member', referredBy: referrer });
    const photoKey = await givePhoto(member);
    const { body } = await read();

    assert.deepEqual(Object.keys(body), ['members']);
    for (const entry of body.members) {
      assert.deepEqual(Object.keys(entry).sort(), ['key', 'name', 'photoUrl']);
      assert.match(String(entry.key), /^[\w-]{22}$/);
    }
    const text = JSON.stringify(body);
    for (const user of [referrer, member]) {
      for (const secret of [user.id, user.email, user.code, user.referralCodeId]) {
        assert.ok(!text.includes(secret));
      }
    }
    for (const secret of [photoKey, storage.urlOf(photoKey) ?? '', '9876543210', 'Engineer']) {
      assert.ok(!text.includes(secret));
    }
  });

  it('keeps the same keys after a restart', async () => {
    await insertUser(t.db, { name: 'Member' });
    const first = (await read()).body;
    await app.close();
    app = await startTestApp({ db: t.db, avatars: storage });
    assert.deepEqual((await read()).body, first);
  });

  it('is cached briefly, kept out of search engines and limited per visitor', async () => {
    const { headers } = await read();
    assert.equal(headers.get('cache-control'), 'public, max-age=60');
    assert.match(headers.get('x-robots-tag') ?? '', /noindex/);
    assert.match(headers.get('ratelimit-policy') ?? '', /q=60; w=60/);
  });

  it('shows approvals, edits and removals once the minute is up', async () => {
    mock.timers.enable({ apis: ['Date'], now: Date.now() });
    const stays = await insertUser(t.db, { name: 'Before' });
    const goes = await insertUser(t.db, { name: 'Goes' });
    const waits = await insertUser(t.db, { status: 'pending', name: 'Waits' });
    const photoKey = await givePhoto(goes);
    const { members } = (await read()).body;
    const photo = members.find((m) => m.name === 'Goes')?.photoUrl;
    assert.equal((await fetchPhoto(photo)).status, 200);

    const set = (user: TestUser, values: { name?: string; status?: 'approved' | 'suspended' }) =>
      t.db.updateTable('users').set(values).where('user_id', '=', user.id).execute();
    await set(stays, { name: 'After' });
    await set(goes, { status: 'suspended' });
    await set(waits, { status: 'approved' });

    mock.timers.tick(59_000);
    assert.deepEqual(await names(), ['Before', 'Goes']);
    mock.timers.tick(2_000);
    assert.deepEqual(await names(), ['After', 'Waits']);
    // Her photo goes with her, although the file is still stored.
    assert.ok(storage.objects.has(photoKey));
    assert.equal((await fetchPhoto(photo)).status, 404);
  });

  it('serves a small photo that the site, on another origin, may show', async () => {
    const photoKey = await givePhoto(await insertUser(t.db, { name: 'Member' }));
    const path = (await read()).body.members[0]?.photoUrl;
    const res = await fetchPhoto(path);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'image/webp');
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin');
    assert.match(res.headers.get('x-robots-tag') ?? '', /noindex/);
    const { width, height } = await sharp(await res.arrayBuffer()).metadata();
    assert.deepEqual([width, height], [160, 160]);

    // Shrunk once, then served from memory.
    storage.objects.delete(photoKey);
    assert.equal((await fetchPhoto(path)).status, 200);
  });

  it('answers 404 for an address that is nobody’s photo', async () => {
    const member = await insertUser(t.db, { name: 'Member' });
    await givePhoto(member);
    for (const token of ['nope', member.id, 'A'.repeat(22)]) {
      assert.equal((await app.get(`/members/map/photos/${token}`)).status, 404);
    }
  });

  it('gives no photo addresses while photos are switched off', async () => {
    await givePhoto(await insertUser(t.db, { name: 'Member' }));
    await app.close();
    app = await startTestApp({ db: t.db, avatars: DISABLED_AVATAR_STORAGE });
    assert.equal((await read()).body.members[0]?.photoUrl, null);
  });

  it('loads photos without using up the visitor’s budget for the rest of the site', async () => {
    const res = await app.get('/members/map/photos/nope');
    assert.match(res.headers.get('ratelimit-policy') ?? '', /q=900/);
    const other = await app.get('/members/count');
    assert.match(other.headers.get('ratelimit') ?? '', /r=299/);
  });
});

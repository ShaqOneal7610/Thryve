import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openAccount } from '@/lib/open-account';
import { createSafeStore } from '@/lib/safe-store';

const KEY = 'account';
const saved = { choice: 'account', syncOn: true };

function store(raw: string | null) {
  const data = new Map<string, string>(raw === null ? [] : [[KEY, raw]]);
  const safe = createSafeStore(
    {
      getItem: async (key) => data.get(key) ?? null,
      setItem: async (key, value) => void data.set(key, value),
    },
    { checks: { [KEY]: (value) => typeof value === 'object' && value !== null } }
  );
  return { data, safe, load: () => safe.loadSaved<typeof saved>(KEY) };
}

test('a readable sign-in opens as before', async () => {
  const { load } = store(JSON.stringify(saved));
  assert.deepEqual(await openAccount(load, async () => 'session'), {
    saved,
    session: 'session',
    asGuest: false,
  });
});

test('nothing saved is not a failure', async () => {
  assert.deepEqual(await openAccount(store(null).load, async () => null), {
    saved: null,
    session: null,
    asGuest: false,
  });
});

test('a session that throws opens as a guest and leaves the saved account alone', async () => {
  const { data, load } = store(JSON.stringify(saved));
  const opened = await openAccount(load, () => Promise.reject(new Error('keystore')));
  assert.deepEqual(opened, { saved: null, session: null, asGuest: true });
  assert.equal(data.get(KEY), JSON.stringify(saved));
});

test('an unreadable account opens as a guest, and later saves never replace it', async () => {
  const { data, safe, load } = store('{broken');
  const opened = await openAccount(load, async () => null);
  assert.equal(opened.asGuest, true);
  await safe.saveJson(KEY, { choice: 'guest', syncOn: false });
  assert.equal(data.get(KEY), '{broken');
  assert.equal(data.get(`${KEY}:backup`), '{broken');
});

test('a session that never answers does not hold the app up', async () => {
  const { load } = store(JSON.stringify(saved));
  const opened = await openAccount(load, () => new Promise<string>(() => {}), 20);
  assert.deepEqual(opened, { saved, session: null, asGuest: false });
});

test('once the person chooses again, it saves, and the unreadable text is still kept', async () => {
  const { data, safe, load } = store('{broken');
  await openAccount(load, async () => null);
  // What `chosen` in context/auth.tsx does before saving.
  await safe.loadSaved(KEY);
  assert.equal(await safe.startFresh(KEY), true);
  await safe.saveJson(KEY, saved);
  assert.equal(data.get(KEY), JSON.stringify(saved));
  assert.equal(data.get(`${KEY}:backup`), '{broken');
});

/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { isActivityShape, isHabitsShape } from '@/data/saved-habits';

import { createSafeStore, fillDefaults, isPlainObject } from './safe-store.ts';

const KEY = 'habits';
const NOTES = 'reminder-sent';

/** A phone's storage: what's in `data` survives a restart (a new store on the same phone). */
function phone(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const broken = { read: false, write: false };
  const storage = {
    getItem: async (key: string) => {
      if (broken.read) throw new Error('read');
      return data.get(key) ?? null;
    },
    setItem: async (key: string, value: string) => {
      // Later writes finish sooner, so order only holds if the store keeps it.
      await new Promise((done) => setTimeout(done, Math.max(0, 8 - value.length)));
      if (broken.write) throw new Error('full');
      data.set(key, value);
    },
  };
  const start = () => createSafeStore(storage, { checks: { [KEY]: isPlainObject } });
  return { data, broken, start };
}

describe('loading', () => {
  test('a fresh install is empty, not failed, and can save', async () => {
    const { data, start } = phone();
    const store = start();
    assert.deepEqual(await store.loadSaved(KEY), { status: 'empty' });
    await store.saveJson(KEY, { a: 1 });
    assert.equal(data.get(KEY), '{"a":1}');
    assert.equal(store.failedKeys().size, 0);
  });

  test('an update opens existing data and can save over it', async () => {
    const { data, start } = phone({ [KEY]: '{"a":1}' });
    const store = start();
    assert.deepEqual(await store.loadSaved(KEY), { status: 'ok', value: { a: 1 } });
    await store.saveJson(KEY, { a: 2 });
    assert.equal(data.get(KEY), '{"a":2}');
    assert.deepEqual([...data.keys()], [KEY]);
  });

  for (const raw of ['{"a":', 'null', '3', '"text"', '[]']) {
    test(`${raw} is unreadable: kept, copied and never saved over`, async () => {
      const { data, start } = phone({ [KEY]: raw });
      const store = start();
      assert.deepEqual(await store.loadSaved(KEY), { status: 'failed', reason: 'unreadable' });
      assert.equal(await store.loadJson(KEY), null);
      await store.saveJson(KEY, { a: 2 });
      assert.equal(data.get(KEY), raw);
      assert.equal(data.get(`${KEY}:backup`), raw);
      assert.equal(data.size, 2);
    });
  }

  test('a storage error blocks saving until a load works', async () => {
    const { data, broken, start } = phone({ [KEY]: '{"a":1}' });
    const store = start();
    broken.read = true;
    assert.deepEqual(await store.loadSaved(KEY), { status: 'failed', reason: 'storage' });
    assert.equal(store.failedKeys().get(KEY), 'storage');
    await store.saveJson(KEY, { a: 2 });
    assert.equal(data.get(KEY), '{"a":1}');

    broken.read = false;
    assert.deepEqual(await store.loadSaved(KEY), { status: 'ok', value: { a: 1 } });
    await store.saveJson(KEY, { a: 2 });
    assert.equal(data.get(KEY), '{"a":2}');
  });

  test('a restart after a failed load finds the same data and makes no second copy', async () => {
    const { data, start } = phone({ [KEY]: '{bad' });
    await start().loadSaved(KEY);
    const store = start();
    assert.equal((await store.loadSaved(KEY)).status, 'failed');
    await store.saveJson(KEY, {});
    assert.equal(data.get(KEY), '{bad');
    assert.equal(data.size, 2);
  });

  test('an earlier, different copy is never replaced', async () => {
    const { data, start } = phone({ [KEY]: '{new', [`${KEY}:backup`]: '{old' });
    await start().loadSaved(KEY);
    assert.equal(data.get(`${KEY}:backup`), '{old');
    assert.equal(data.get(`${KEY}:backup:2`), '{new');
  });

  test('a list is fine for a key without a check, and a broken one recovers by itself', async () => {
    const { data, start } = phone({ [NOTES]: '[1]' });
    const store = start();
    assert.deepEqual(await store.loadJson(NOTES), [1]);
    data.set(NOTES, '[1');
    assert.equal(await store.loadJson(NOTES), null);
    await store.saveJson(NOTES, [2]);
    assert.equal(data.get(NOTES), '[2]');
    assert.equal(data.get(`${NOTES}:backup`), '[1');
  });
});

describe('saving', () => {
  test('quick saves land in order', async () => {
    const { data, start } = phone();
    const store = start();
    await Promise.all([store.saveJson(KEY, {}), store.saveJson(KEY, { last: true })]);
    assert.equal(data.get(KEY), '{"last":true}');
  });

  test('a save made while a load is failing is held back', async () => {
    const { data, start } = phone({ [KEY]: '{bad' });
    const store = start();
    await Promise.all([store.loadSaved(KEY), store.saveJson(KEY, {})]);
    assert.equal(data.get(KEY), '{bad');
  });

  test('a failed save does not throw, and the next one works', async () => {
    const { data, broken, start } = phone();
    const store = start();
    broken.write = true;
    await store.saveJson(KEY, { a: 1 });
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    await store.saveJson(KEY, loop);
    broken.write = false;
    await store.saveJson(KEY, { a: 2 });
    assert.equal(data.get(KEY), '{"a":2}');
  });
});

describe('startFresh', () => {
  test('keeps the copy, then allows saving, also after a restart', async () => {
    const { data, start } = phone({ [KEY]: '{bad' });
    const store = start();
    await store.loadSaved(KEY);
    assert.equal(await store.startFresh(KEY), true);
    assert.equal(data.get(`${KEY}:backup`), '{bad');
    assert.equal(store.failedKeys().size, 0);
    assert.deepEqual(await start().loadSaved(KEY), { status: 'empty' });
    await store.saveJson(KEY, { a: 1 });
    assert.deepEqual(await start().loadSaved(KEY), { status: 'ok', value: { a: 1 } });
    assert.equal(data.get(`${KEY}:backup`), '{bad');
  });

  test('refuses while no copy can be written, and changes nothing', async () => {
    const { data, broken, start } = phone({ [KEY]: '{bad' });
    const store = start();
    broken.write = true;
    assert.equal((await store.loadSaved(KEY)).status, 'failed');
    assert.equal(await store.startFresh(KEY), false);
    broken.write = false;
    await store.saveJson(KEY, {});
    assert.deepEqual([...data], [[KEY, '{bad']]);
  });

  test('refuses while storage cannot be read, or when the data is readable after all', async () => {
    const { data, broken, start } = phone({ [KEY]: '{"a":1}' });
    const store = start();
    broken.read = true;
    await store.loadSaved(KEY);
    assert.equal(await store.startFresh(KEY), false);
    broken.read = false;
    assert.equal(await store.startFresh(KEY), false);
    assert.deepEqual([...data], [[KEY, '{"a":1}']]);
    assert.equal((await store.loadSaved(KEY)).status, 'ok');
  });

  test('never clears a key that did not fail', async () => {
    const { data, start } = phone({ [KEY]: '{"a":1}' });
    const store = start();
    await store.loadSaved(KEY);
    await store.startFresh(KEY);
    assert.equal(data.get(KEY), '{"a":1}');
  });
});

test('subscribers hear about failures and recoveries, and nothing else', async () => {
  const { data, start } = phone({ [KEY]: '{bad' });
  const store = start();
  let calls = 0;
  const stop = store.subscribe(() => (calls += 1));
  await store.loadSaved(KEY);
  const failed = store.failedKeys();
  await store.loadSaved(KEY);
  assert.equal(store.failedKeys(), failed);
  assert.equal(calls, 1);
  data.set(KEY, '{}');
  await store.loadSaved(KEY);
  assert.equal(calls, 2);
  stop();
});

test('fillDefaults fills missing and null fields, and keeps the rest', () => {
  const saved = { list: null, bedtime: 5, future: 'x' } as unknown as { bedtime: number };
  assert.deepEqual(fillDefaults({ list: [1], bedtime: null as number | null, on: true }, saved), {
    list: [1],
    bedtime: 5,
    on: true,
    future: 'x',
  });
});

test('the habits and activity checks work as the store uses them', async () => {
  const data = new Map([
    ['h', '{"manualLog":{"2026-12-01":"walk"}}'],
    ['a', '{"2026-12-01":[{"kind":"walk"}]}'],
  ]);
  const store = createSafeStore(
    { getItem: async (key) => data.get(key) ?? null, setItem: async (key, value) => void data.set(key, value) },
    { checks: { h: isHabitsShape, a: isActivityShape } }
  );
  assert.equal((await store.loadSaved('h')).status, 'failed');
  assert.equal((await store.loadSaved('a')).status, 'ok');
});

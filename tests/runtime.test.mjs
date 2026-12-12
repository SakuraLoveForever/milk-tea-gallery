import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { defaultFilters, selectEntries, indexImages, selectPhotos } from '../dist/data.mjs';
import { validateRatings, validateManifest, readJSON } from '../dist/js/resources.mjs';
import { createMotion } from '../dist/js/motion.mjs';

const read = path => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const ratings = read('../dist/data.json');
const manifest = read('../dist/images.json');

test('real runtime resources satisfy the consumed data contracts', () => {
  assert.equal(validateRatings(ratings), ratings);
  assert.equal(validateManifest(manifest), manifest);
});

test('each filter state is independent and starts with the original stable ordering', () => {
  const first = defaultFilters();
  first.query = '葡萄';
  assert.equal(defaultFilters().query, '');
  assert.deepEqual(selectEntries(ratings.entries, defaultFilters()), selectEntries(ratings.entries));
});

test('image index excludes all unverified photos without changing source data', () => {
  const source = {
    entries: [{ entryId: 'a', images: [{ verified: true, localPath: 'a' }, { verified: false }, {}], missingReason: 'original reason' }]
  };
  const before = structuredClone(source);
  const entries = indexImages(source);
  assert.deepEqual(entries.get('a').images, [{ verified: true, localPath: 'a' }]);
  assert.deepEqual(source, before);
});

test('loading and failure never claim that images have not been collected', () => {
  for (const status of ['idle', 'loading', 'error']) {
    const view = selectPhotos({ status, entries: new Map() }, 'a');
    assert.equal(view.images.length, 0);
    assert.equal(view.missingReason, '');
    assert.ok(!view.message.includes('待补充'));
    assert.match(view.message, status === 'error' ? /加载失败/ : /加载中/);
  }
});

test('ready resources expose genuine image counts and original missing reasons', () => {
  const resource = { status: 'ready', entries: indexImages(manifest) };
  let total = 0;
  for (const original of manifest.entries) {
    const view = selectPhotos(resource, original.entryId);
    const images = original.images.filter(photo => photo.verified === true);
    assert.deepEqual(view.images, images);
    total += view.images.length;
    if (!images.length) {
      assert.equal(view.message, '商品图片待补充');
      assert.equal(view.missingReason, original.missingReason);
    }
  }
  assert.equal(total, 117);
  assert.match(selectPhotos(resource, 'not-in-manifest').missingReason, /尚未收录/);
});

test('invalid ratings shapes fail before rendering rather than breaking the interface', () => {
  const invalid = [null, {}, { entries: [], brands: 'invalid' }];
  for (const mutate of [
    copy => { copy.brands[0].count = '17'; },
    copy => { copy.entries[0].score = null; },
    copy => { copy.entries[0].brandId = 'unknown'; },
    copy => { copy.entries.push(copy.entries[0]); },
    copy => { copy.entries[0].name = {}; }
  ]) {
    const copy = structuredClone(ratings);
    mutate(copy);
    invalid.push(copy);
  }
  for (const data of invalid) assert.throws(() => validateRatings(data), /Invalid ratings/);
});

test('invalid manifests are rejected before a view consumes them', () => {
  for (const value of [null, {}, { entries: null }, { entries: [{ entryId: 'a', images: null }] }]) {
    assert.throws(() => validateManifest(value), /Invalid image manifest/);
  }
  for (const mutate of [
    copy => { copy.entries[0].images[0].width = 0; },
    copy => { copy.entries[0].images[0].sourceKind = 'invented'; },
    copy => { copy.entries.push(copy.entries[0]); }
  ]) {
    const copy = structuredClone(manifest);
    mutate(copy);
    assert.throws(() => validateManifest(copy), /Invalid image manifest/);
  }
  assert.doesNotThrow(() => validateManifest({ entries: [{ entryId: 'fixture', images: [] }] }));
});

test('resource reads report transport, JSON and data-shape failures to the caller', async () => {
  await assert.rejects(readJSON('./data.json', validateRatings, async () => ({ ok: false, status: 503 })), /HTTP 503/);
  await assert.rejects(readJSON('./data.json', validateRatings, async () => {
    throw new Error('offline');
  }), /offline/);
  await assert.rejects(readJSON('./data.json', validateRatings, async () => ({
    ok: true, json: async () => { throw new SyntaxError('bad JSON'); }
  })), /bad JSON/);
  await assert.rejects(readJSON('./data.json', validateRatings, async () => ({
    ok: true, json: async () => ({ entries: [] })
  })), /Invalid ratings/);
  assert.equal(await readJSON('./data.json', validateRatings, async url => {
    assert.equal(url, './data.json');
    return { ok: true, json: async () => ratings };
  }), ratings);
});

test('animation cancellation settles its owner and clears groups, including dynamic reduced motion', async () => {
  const oldMatchMedia = globalThis.matchMedia;
  const oldMotion = globalThis.Motion;
  const reduced = { matches: false, addEventListener(_event, listener) { this.change = listener; } };
  let cancelled = 0;
  globalThis.matchMedia = query => query.includes('reduced-motion') ? reduced : { matches: true };
  globalThis.Motion = {
    animate() {
      return { finished: new Promise(() => {}), cancel() { cancelled++; } };
    }
  };
  try {
    const motion = createMotion();
    const group = new Set();
    const node = {};
    const first = motion.animate(node, {}, {}, group);
    assert.equal(group.size, 1);
    motion.cancelElement(node);
    await first.finished;
    assert.equal(group.size, 0);
    assert.equal(cancelled, 1);
    const second = motion.animate(node, {}, {}, group);
    let notified = false;
    motion.onReduce(() => { notified = true; });
    reduced.matches = true;
    reduced.change();
    await second.finished;
    assert.equal(group.size, 0);
    assert.equal(cancelled, 2);
    assert.ok(notified);
    assert.equal(motion.animate(node, {}), null);
    assert.ok(motion.reduced);
  } finally {
    if (oldMatchMedia === undefined) delete globalThis.matchMedia;
    else globalThis.matchMedia = oldMatchMedia;
    if (oldMotion === undefined) delete globalThis.Motion;
    else globalThis.Motion = oldMotion;
  }
});

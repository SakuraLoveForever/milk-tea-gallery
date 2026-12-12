import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = realpathSync(resolve(root, 'dist'));
const readJSON = path => JSON.parse(readFileSync(resolve(root, path), 'utf8').replace(/^\uFEFF/, ''));
const data = readJSON('dist/data.json');
const manifest = readJSON('dist/images.json');
const sourcePhotos = new Map();

for (const filename of readdirSync(resolve(root, 'sources')).filter(name => /^images-.*\.json$/.test(name))) {
  const source = readJSON(`sources/${filename}`);
  for (const entry of source.entries ?? []) {
    for (const photo of entry.images) sourcePhotos.set(`${entry.entryId}/${photo.localPath}`, photo);
  }
  for (const addition of source.additions ?? []) {
    sourcePhotos.set(`${addition.entryId}/${addition.image.localPath}`, addition.image);
  }
}

test('production image manifest covers the exact real rating IDs and records current gaps', () => {
  assert.equal(manifest.entries.length, 50);
  assert.deepEqual(manifest.entries.map(entry => entry.entryId), data.entries.map(entry => entry.id));
  const counts = manifest.entries.map(entry => entry.images.length);
  assert.equal(counts.reduce((sum, count) => sum + count, 0), 136);
  assert.deepEqual([0, 1, 2, 3].map(count => counts.filter(value => value === count).length), [3, 2, 1, 44]);
  for (const entry of manifest.entries) {
    assert.equal(typeof entry.missingReason, 'string');
    if (entry.images.length < 3) assert.ok(entry.missingReason.trim(), entry.entryId);
    if (entry.name !== undefined) assert.equal(entry.name, data.entries.find(rating => rating.id === entry.entryId).name);
  }
});

test('every shipped photo has matching accepted evidence, attribution, local bytes and no same-drink duplicates', () => {
  const shippedKeys = [];
  for (const entry of manifest.entries) {
    const hashes = new Set();
    const rating = data.entries.find(rating => rating.id === entry.entryId);
    for (const photo of entry.images) {
      const key = `${entry.entryId}/${photo.localPath}`;
      shippedKeys.push(key);
      assert.equal(photo.verified, true, key);
      if (photo.entryId !== undefined) assert.equal(photo.entryId, entry.entryId);
      assert.ok([rating.name, `${rating.brand} ${rating.name}`].includes(photo.matchedProduct), key);
      for (const field of ['sourceTitle', 'alt']) assert.ok(typeof photo[field] === 'string' && photo[field].trim(), `${key}: ${field}`);
      assert.ok(['official', 'official-partner', 'media', 'user'].includes(photo.sourceKind), key);
      for (const field of ['sourcePage', 'originalUrl']) assert.ok(['http:', 'https:'].includes(new URL(photo[field]).protocol), `${key}: ${field}`);
      for (const field of ['width', 'height']) assert.ok(Number.isInteger(photo[field]) && photo[field] > 0, `${key}: ${field}`);
      assert.match(photo.localPath, /^assets\/drinks\//);
      assert.ok(!photo.localPath.includes('\\') && !photo.localPath.split('/').includes('..'), key);
      const path = realpathSync(resolve(dist, photo.localPath));
      const relativePath = relative(dist, path);
      assert.ok(relativePath && !isAbsolute(relativePath) && relativePath !== '..' && !relativePath.startsWith(`..${sep}`), key);
      assert.ok(statSync(path).isFile() && statSync(path).size > 0, key);
      const hash = createHash('sha256').update(readFileSync(path)).digest('hex');
      assert.ok(!hashes.has(hash), `${entry.entryId}: duplicate image bytes`);
      hashes.add(hash);

      const source = sourcePhotos.get(key);
      assert.ok(source, `No accepted source evidence for ${key}`);
      // Reviewed production alt/title and missingReason may be more precise than research notes.
      for (const field of ['sourcePage', 'originalUrl', 'sourceKind', 'matchedProduct', 'verified', 'width', 'height']) {
        assert.equal(photo[field], source[field], `${key}: ${field}`);
      }
    }
  }
  assert.equal(new Set(shippedKeys).size, shippedKeys.length);
  assert.deepEqual(shippedKeys.toSorted(), [...sourcePhotos.keys()].toSorted());
});

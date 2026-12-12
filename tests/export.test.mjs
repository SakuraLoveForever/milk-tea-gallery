import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const script = fileURLToPath(new URL('../scripts/export-ratings.mjs', import.meta.url));
const source = fileURLToPath(new URL('../sources/tencent-ratings-2026-12-03.json', import.meta.url));
const shipped = JSON.parse(readFileSync(new URL('../dist/data.json', import.meta.url)));

test('export defaults to stdout and never overwrites a snapshot or existing output', () => {
  const directory = mkdtempSync(join(tmpdir(), 'tea-ratings-'));
  const before = readFileSync(source);
  const input = join(directory, 'source-copy.json');
  writeFileSync(input, before);
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: directory, encoding: 'utf8' });
  try {
    const stdout = run(input);
    assert.equal(stdout.status, 0, stdout.stderr);
    assert.deepEqual(JSON.parse(stdout.stdout), shipped);
    assert.deepEqual(readFileSync(source), before);

    const output = join(directory, 'review-candidate.json');
    const exported = run(input, output);
    assert.equal(exported.status, 0, exported.stderr);
    assert.deepEqual(JSON.parse(readFileSync(output)), shipped);
    writeFileSync(output, 'existing review');
    assert.equal(run(input, output).status, 1);
    assert.equal(readFileSync(output, 'utf8'), 'existing review');
    assert.equal(run(input, input).status, 1);
    assert.deepEqual(readFileSync(input), before);
    assert.deepEqual(readFileSync(source), before);
    assert.equal(run().status, 1);
  } finally {
    rmSync(directory, { recursive: true });
  }
});

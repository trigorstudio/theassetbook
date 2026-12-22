import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { bumpVersion } from './bump-version.mjs';

test('bumps only the minor component of the site version', t => {
  const dir = mkdtempSync(join(tmpdir(), 'assetbook-version-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, 'version.json');
  writeFileSync(file, '{"version":"1.9"}');
  assert.equal(bumpVersion(file), '1.10');
  assert.equal(bumpVersion(file), '1.11');
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { version: '1.11' });
});

test('rejects malformed versions without rewriting the file', t => {
  const dir = mkdtempSync(join(tmpdir(), 'assetbook-version-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, 'version.json');
  const original = '{"version":"1.2.3"}';
  writeFileSync(file, original);
  assert.throws(() => bumpVersion(file), /Expected a major.minor site version/);
  assert.equal(readFileSync(file, 'utf8'), original);
});

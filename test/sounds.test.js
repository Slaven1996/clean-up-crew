import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SOUNDS } from '../src/sounds.js';
import { TOOLS } from '../src/config/tools.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const files = readdirSync(new URL('../src/sounds/', import.meta.url)).sort();

test('every sound has a file and every file is used', () => {
  assert.deepEqual(files, Object.keys(SOUNDS).map((name) => `${name}.mp3`).sort());
});

test('every tool has a sound', () => {
  for (const { id } of TOOLS) assert.ok(Object.values(SOUNDS).some((sound) => sound.tool === id), id);
});

test('every sound file is credited, with a link to its source', () => {
  const credits = read('../SOUND_CREDITS.md').split('\n## ');
  for (const file of files) {
    const entry = credits.find((section) => section.startsWith(`\`${file}\``));
    assert.ok(entry, `${file} is missing from SOUND_CREDITS.md`);
    assert.match(entry, /Source:\*\* <https:\/\//);
    assert.match(entry, /License:\*\* .*CC0/);
  }
});

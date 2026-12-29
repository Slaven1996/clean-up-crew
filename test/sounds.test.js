import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SOUNDS } from '../src/sounds.js';
import { PAID_EVENTS } from '../src/config/rewards.js';
import { TOOLS } from '../src/config/tools.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const files = readdirSync(new URL('../src/sounds/', import.meta.url)).sort();

test('every sound has a file and every file is used', () => {
  assert.deepEqual(files, Object.keys(SOUNDS).map((name) => `${name}.mp3`).sort());
});

test('every tool has a sound', () => {
  for (const { id } of TOOLS) assert.ok(Object.values(SOUNDS).some((sound) => sound.tool === id), id);
});

test('every sound and pop-up waits for an event that exists', () => {
  const events = read('../src/game/events.js');
  const used = [...PAID_EVENTS, ...Object.values(SOUNDS).flatMap(({ on }) => on ?? [])];
  for (const name of used) assert.match(events, new RegExp(`^//   ${name} `, 'm'));
});

test('every loop says how long it is', () => {
  for (const [name, { on, seconds }] of Object.entries(SOUNDS)) assert.ok(on || seconds > 0, name);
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

// Catches typos in the settings and the places, such as a stain that needs an upgrade the
// shop doesn't sell. Prices, payments and the like can be anything above zero.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAY } from '../src/config/pay.js';
import { RANKS } from '../src/config/ranks.js';
import { STAIN_TYPES } from '../src/config/stains.js';
import { STARS } from '../src/config/stars.js';
import { BAG, STATS, TOOLS } from '../src/config/tools.js';
import { UPGRADES } from '../src/config/upgrades.js';
import { payFor } from '../src/game/cleaning.js';
import { JOB_TYPES } from '../src/jobs/index.js';
import { PLACES } from '../src/places/index.js';
import { PAINTERS } from '../src/stainPainters/index.js';
import { BIN_MODELS, LITTER_MODELS } from '../src/trashModels.js';

const items = [...TOOLS, BAG];

function assertUnique(list, what) {
  const ids = list.map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length, `two ${what} share an id: ${ids}`);
}

test('no two things share an id', () => {
  for (const [what, list] of Object.entries({ items, UPGRADES, STARS, JOB_TYPES, PLACES })) assertUnique(list, what);
});

test('every kind of stain has a tool, a look, a payment and an upgrade that exists', () => {
  for (const [kind, { name, tool, surface, needs }] of Object.entries(STAIN_TYPES)) {
    assert.ok(name, kind);
    assert.ok(TOOLS.some(({ id }) => id === tool), `${kind}: no tool ${tool}`);
    assert.ok(['wall', 'ground'].includes(surface), `${kind}: ${surface}`);
    assert.ok(PAINTERS[kind], `${kind} has no look`);
    assert.ok(payFor(kind) > 0, kind);
    if (needs) {
      const upgrade = UPGRADES.find(({ id }) => id === needs);
      assert.equal(upgrade?.item, tool, `${kind} needs ${needs}, which must improve the ${tool}`);
    }
  }
  assert.ok(PAY.trash > 0);
});

test('every upgrade has prices and changes a number that its item has', () => {
  for (const { id, item: itemId, changes, steps } of UPGRADES) {
    const item = items.find((candidate) => candidate.id === itemId);
    assert.ok(item, `${id} improves ${itemId}, which does not exist`);
    assert.ok(steps.length > 0, id);
    for (const { price, value } of steps) {
      assert.ok(price > 0, id);
      if (changes) assert.ok(typeof item[changes] === 'number' && value > 0, `${id} changes ${changes}`);
    }
    if (changes) assert.ok(STATS[changes], `${id}: the shop can't write ${changes}. Add it to STATS in tools.js`);
  }
});

test('ranks start at nothing and go up', () => {
  assert.equal(RANKS[0].earned, 0);
  RANKS.slice(1).forEach((rank, i) => assert.ok(rank.earned > RANKS[i].earned, rank.name));
});

test('every place only uses stains, litter and bins that exist', () => {
  for (const { id, stains, litter, bins, dropOffs, extraSpots = {} } of PLACES) {
    const { wall = [], ground = [], litter: litterSpots = [] } = extraSpots;
    for (const { kind, facing } of stains) {
      assert.ok(STAIN_TYPES[kind], `${id}: ${kind}`);
      assert.equal(STAIN_TYPES[kind].surface, facing[1] ? 'ground' : 'wall', `${id}: ${kind} on the wrong surface`);
    }
    for (const { at, size } of [...stains, ...wall, ...ground]) {
      assert.ok(at.length === 3 && at.every(Number.isFinite) && size > 0, `${id}: ${at}`);
    }
    for (const { facing } of wall) assert.equal(facing[1], 0, `${id}: a wall spot on the ground`);
    for (const { facing } of ground) assert.equal(facing[1], 1, `${id}: a ground spot on a wall`);
    for (const [kind, ...where] of litter) {
      assert.ok(LITTER_MODELS[kind] && where.length === 3 && where.every(Number.isFinite), `${id}: ${kind} ${where}`);
    }
    for (const where of litterSpots) assert.ok(where.length === 3 && where.every(Number.isFinite), `${id}: ${where}`);
    for (const { kind } of bins) assert.ok(BIN_MODELS[kind], `${id}: ${kind}`);
    assert.ok(Array.isArray(dropOffs), id);
    if (litter.length) assert.ok(bins.length, `${id} has litter but no bin`);
  }
});

test('the stars of earlier places are enough to open each place', () => {
  let available = 0;
  for (const place of PLACES) {
    assert.ok(place.starsToOpen <= available, `${place.id} can never open`);
    const kinds = place.stains.map(({ kind }) => STAIN_TYPES[kind]);
    const total = {
      ordinary: kinds.filter(({ needs }) => !needs).length,
      tough: kinds.filter(({ needs }) => needs).length,
      trash: place.litter.length,
    };
    available += STARS.filter(({ earned }) => earned({ total, left: { ordinary: 0, tough: 0, trash: 0 } })).length;
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RANDOM_JOB } from '../src/config/jobs.js';
import { LATER_MESSAGES, NEXT_RANK_EVERY, RANKS } from '../src/config/ranks.js';
import { STAIN_TYPES } from '../src/config/stains.js';
import { UPGRADES } from '../src/config/upgrades.js';
import { isTough } from '../src/game/cleaning.js';
import { Events } from '../src/game/events.js';
import { Progress } from '../src/game/progress.js';
import { rankFor } from '../src/game/ranks.js';
import { starsAt } from '../src/game/stars.js';
import { random, stainsAt } from '../src/jobs/random.js';
import { randomMess } from '../src/jobs/randomMess.js';
import { PLACES } from '../src/places/index.js';
import { createRandom } from '../src/random.js';

const kinds = Object.keys(STAIN_TYPES);
const createProgress = () => new Progress(new Events(), null);
const spotsOf = ({ stains, extraSpots: { wall = [], ground = [] } = {} }) => [...stains, ...wall, ...ground];
const key = ({ at }) => at.join();

test('random jobs open with the last star of a place', () => {
  for (const place of PLACES) {
    const progress = createProgress();
    for (const star of starsAt(place)) {
      assert.equal(random.isOpen(place, progress), false);
      progress.awardStar(place, star);
    }
    assert.ok(random.isOpen(place, progress), place.id);
  }
});

test('a random mess puts each stain on its own spot, on a surface it belongs on', () => {
  for (const place of PLACES) for (let seed = 0; seed < 20; seed++) {
    const spots = new Map(spotsOf(place).map((spot) => [key(spot), spot]));
    const { stains, litter } = randomMess(place, { kinds, stains: 10, toughShare: 0.5, trash: 7 }, createRandom(seed));
    assert.equal(stains.length, Math.min(10, spots.size));
    assert.equal(new Set(stains.map(key)).size, stains.length);
    for (const stain of stains) {
      assert.equal(STAIN_TYPES[stain.kind].surface, stain.facing[1] ? 'ground' : 'wall');
      assert.equal(stain.size, spots.get(key(stain)).size);
    }
    assert.equal(new Set(litter.map(([, x, z]) => `${x},${z}`)).size, litter.length);
  }
});

test('a mess uses only the kinds it is given, and never more than fits', () => {
  const place = PLACES[0];
  const only = (kind, settings) => randomMess(place, { kinds: [kind], stains: 1000, toughShare: 0, trash: 1000, ...settings });
  for (const kind of kinds) {
    const surface = STAIN_TYPES[kind].surface;
    const { stains } = only(kind);
    assert.ok(stains.every((stain) => stain.kind === kind));
    assert.equal(stains.length, spotsOf(place).filter(({ facing }) => (facing[1] ? 'ground' : 'wall') === surface).length);
  }
  assert.equal(only(kinds[0]).litter.length, place.litter.length + (place.extraSpots?.litter ?? []).length);
  assert.deepEqual(only(kinds[0], { stains: 0, trash: 0 }), { stains: [], litter: [] });
});

test('a random job never has a stain that the player cannot clean yet', () => {
  const progress = createProgress();
  const upgrade = UPGRADES.find(({ id }) => kinds.some((kind) => STAIN_TYPES[kind].needs === id));
  const toughKinds = () => {
    const found = new Set();
    for (let i = 0; i < 100; i++) {
      for (const { kind } of random.createMess(PLACES[0], progress).stains) if (isTough(kind)) found.add(kind);
    }
    return [...found];
  };
  assert.deepEqual(toughKinds(), []);
  progress.earn(upgrade.steps[0].price);
  progress.buy(upgrade);
  const allowed = RANDOM_JOB.toughShare > 0 ? kinds.filter((kind) => STAIN_TYPES[kind].needs === upgrade.id) : [];
  assert.deepEqual(toughKinds().sort(), allowed.sort());
});

test('random jobs grow with the rank, up to a limit', () => {
  assert.equal(stainsAt(1), Math.min(RANDOM_JOB.stains, RANDOM_JOB.mostStains));
  for (let level = 1; level < 100; level++) assert.ok(stainsAt(level + 1) >= stainsAt(level));
  assert.ok(stainsAt(100) <= RANDOM_JOB.mostStains);
  assert.ok(RANDOM_JOB.stains > 0 && RANDOM_JOB.toughShare >= 0 && RANDOM_JOB.toughShare <= 1);
});

test('every rank comes with a message from a client', () => {
  for (const { from, text } of [...RANKS.map(({ message }) => message), ...LATER_MESSAGES]) assert.ok(from && text);
  const last = RANKS.at(-1).earned;
  for (let extra = 1; extra <= LATER_MESSAGES.length + 1; extra++) {
    const { message, since, next } = rankFor(last + NEXT_RANK_EVERY * extra);
    assert.equal(message, LATER_MESSAGES[(extra - 1) % LATER_MESSAGES.length]);
    assert.equal(next - since, NEXT_RANK_EVERY);
  }
});

test('no two stain spots of a place overlap, because a random job can use both', () => {
  for (const place of PLACES) {
    const spots = spotsOf(place);
    spots.forEach((a, i) => {
      for (const b of spots.slice(i + 1)) {
        if (key({ at: a.facing }) !== key({ at: b.facing })) continue;
        const across = a.facing.findIndex(Boolean);
        const reach = (a.size + b.size) * 0.45; // the outer edge of a stain picture is empty
        const apart = a.at.some((value, axis) => Math.abs(value - b.at[axis]) >= (axis === across ? 0.1 : reach));
        assert.ok(apart, `${place.id}: the spots at ${a.at} and ${b.at} overlap`);
      }
    });
  }
});

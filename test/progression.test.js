// The numbers here come from src/config/, so changing a price or a payment breaks nothing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAY } from '../src/config/pay.js';
import { NEXT_RANK_EVERY, RANKS } from '../src/config/ranks.js';
import { STAIN_TYPES } from '../src/config/stains.js';
import { BAG, TOOLS } from '../src/config/tools.js';
import { UPGRADES } from '../src/config/upgrades.js';
import { bestToolFor, cleaningSpeed, createKit, isTough, missingUpgrade, payFor } from '../src/game/cleaning.js';
import { Events } from '../src/game/events.js';
import { Job } from '../src/game/job.js';
import { Progress } from '../src/game/progress.js';
import { rankFor } from '../src/game/ranks.js';

const kinds = Object.keys(STAIN_TYPES);
const ordinary = kinds.find((kind) => !isTough(kind));
const tough = kinds.find(isTough);
const upgradeFor = (kind) => UPGRADES.find(({ id }) => id === STAIN_TYPES[kind].needs);
const place = { id: 'somewhere' };

function createStorage(text = null) {
  return { text, getItem() { return this.text; }, setItem(key, value) { this.text = value; } };
}

function createProgress(storage = createStorage()) {
  const events = new Events();
  const heard = [];
  for (const name of ['stain-cleaned', 'trash-binned', 'money-changed', 'upgrade-bought', 'star-earned', 'job-finished']) {
    events.on(name, () => heard.push(name));
  }
  return { events, heard, storage, progress: new Progress(events, storage) };
}

function createJob(stains, litter, givesStars = true) {
  const parts = createProgress();
  const mess = { stains: stains.map((kind) => ({ kind })), litter };
  return { ...parts, job: new Job({ ...parts, place, type: { givesStars }, mess }) };
}

test('every tool cleans an ordinary stain, and the one made for it is fastest', () => {
  const { progress } = createProgress();
  const best = bestToolFor(ordinary);
  for (const tool of TOOLS) {
    const speed = cleaningSpeed(tool, ordinary, progress);
    assert.ok(speed > 0);
    if (tool !== best) assert.ok(speed < cleaningSpeed(best, ordinary, progress));
  }
});

test('a tough stain resists until its upgrade is bought, and then only gives way to its tool', () => {
  const { progress } = createProgress();
  const upgrade = upgradeFor(tough);
  assert.equal(missingUpgrade(tough, progress), upgrade);
  for (const tool of TOOLS) assert.equal(cleaningSpeed(tool, tough, progress), 0);
  progress.earn(upgrade.steps[0].price);
  assert.ok(progress.buy(upgrade));
  assert.equal(missingUpgrade(tough, progress), null);
  for (const tool of TOOLS) {
    assert.equal(cleaningSpeed(tool, tough, progress) > 0, tool === bestToolFor(tough));
  }
});

test('buying takes the price once, and is refused without enough money or steps', () => {
  const { progress, heard } = createProgress();
  const upgrade = UPGRADES.find(({ item, changes }) => item === BAG.id && changes);
  assert.equal(progress.buy(upgrade), false);
  assert.deepEqual(heard, []);
  for (const { price, value } of upgrade.steps) {
    progress.earn(price);
    assert.ok(progress.buy(upgrade));
    assert.equal(progress.money, 0);
    assert.equal(createKit(progress).bag[upgrade.changes], value);
  }
  progress.earn(100000);
  assert.equal(progress.buy(upgrade), false);
  assert.equal(progress.earned, 100000 + upgrade.steps.reduce((sum, { price }) => sum + price, 0));
});

test('each thing pays as soon as it is gone, and stars come with the last of their group', () => {
  const { job, progress, heard } = createJob([ordinary, tough], [['can', 0, 0, 0]]);
  job.stainCleaned(ordinary);
  assert.equal(progress.money, payFor(ordinary));
  assert.deepEqual(progress.starsIn(place.id), ['spotless']);
  job.trashBinned('can');
  assert.equal(progress.money, payFor(ordinary) + PAY.trash);
  assert.equal(job.finished, false);
  job.stainCleaned(tough);
  assert.ok(job.finished);
  assert.equal(progress.totalStars, 3);
  assert.equal(heard.filter((name) => name === 'job-finished').length, 1);
});

test('there is no star for a group that a place does not have', () => {
  const { job, progress } = createJob([ordinary], []);
  job.stainCleaned(ordinary);
  assert.deepEqual(progress.starsIn(place.id), ['spotless']);
});

test('doing a job again pays again, but does not add stars', () => {
  const { job, progress, events } = createJob([ordinary], []);
  job.stainCleaned(ordinary);
  const again = new Job({ ...job, progress, events });
  again.stainCleaned(ordinary);
  assert.equal(progress.money, payFor(ordinary) * 2);
  assert.equal(progress.totalStars, 1);
});

test('some jobs give no stars', () => {
  const { job, progress } = createJob([ordinary], [], false);
  job.stainCleaned(ordinary);
  assert.equal(progress.totalStars, 0);
});

test('progress is still there on the next visit', () => {
  const { progress, storage } = createProgress();
  const upgrade = upgradeFor(tough);
  progress.earn(upgrade.steps[0].price + 7);
  progress.buy(upgrade);
  progress.awardStar(place, { id: 'spotless' });
  progress.visit(place);
  const { progress: later } = createProgress(storage);
  assert.equal(later.money, 7);
  assert.equal(later.earned, upgrade.steps[0].price + 7);
  assert.equal(later.level(upgrade.id), 1);
  assert.equal(later.totalStars, 1);
  assert.equal(later.place, place.id);
});

test('damaged or missing saved data starts fresh instead of breaking the game', () => {
  const damaged = ['{', 'null', '7', '[]', '{"money":"lots","stars":{"x":5},"upgrades":[],"place":3}', '{"money":-5,"stars":null}'];
  for (const text of damaged) {
    const { progress } = createProgress(createStorage(text));
    assert.equal(progress.money, 0, text);
    assert.equal(progress.totalStars, 0, text);
    assert.equal(progress.place, null, text);
  }
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const { progress } = createProgress(blocked);
  progress.earn(5);
  assert.equal(progress.money, 5);
});

test('saved upgrades and stars that no longer exist are dropped', () => {
  const upgrade = UPGRADES[0];
  const text = JSON.stringify({ upgrades: { [upgrade.id]: 99, gone: 1 }, stars: { somewhere: ['spotless', 'gone'] } });
  const { progress } = createProgress(createStorage(text));
  assert.equal(progress.level(upgrade.id), upgrade.steps.length);
  assert.equal(progress.level('gone'), 0);
  assert.equal(progress.totalStars, 1);
});

test('the company climbs through every rank and never runs out of them', () => {
  RANKS.forEach(({ earned, name }, i) => {
    assert.equal(rankFor(earned).name, name);
    assert.equal(rankFor(earned).level, i + 1);
    if (i) assert.equal(rankFor(earned - 1).next, earned);
  });
  const last = RANKS.at(-1);
  const later = rankFor(last.earned + NEXT_RANK_EVERY * 2);
  assert.equal(later.level, RANKS.length + 2);
  assert.equal(later.name, `${last.name} 3`);
  assert.equal(later.next, last.earned + NEXT_RANK_EVERY * 3);
});

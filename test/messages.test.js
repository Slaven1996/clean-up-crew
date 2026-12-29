// These use made-up places, so changing the real ones breaks nothing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STAIN_TYPES } from '../src/config/stains.js';
import { STARS } from '../src/config/stars.js';
import { isTough } from '../src/game/cleaning.js';
import { Events } from '../src/game/events.js';
import { Job } from '../src/game/job.js';
import { Progress } from '../src/game/progress.js';
import { starsAt, starsMissing } from '../src/game/stars.js';
import { overlayFor } from '../src/messages.js';

const kinds = Object.keys(STAIN_TYPES);
const ordinary = { kind: kinds.find((kind) => !isTough(kind)) };
const tough = { kind: kinds.find(isTough) };
const can = ['can', 0, 0, 0];

function createGame(starsToOpen) {
  const events = new Events();
  const progress = new Progress(events, null);
  const places = [
    { id: 'a', name: 'First place', about: 'Dirty.', starsToOpen: 0, stains: [ordinary, ordinary], litter: [can] },
    { id: 'b', name: 'Second place', about: 'Dirtier.', starsToOpen, stains: [ordinary], litter: [] },
  ];
  const job = new Job({ place: places[0], type: { givesStars: true }, mess: places[0], progress, events });
  return { places, progress, job };
}

test('a place only offers the stars that its mess can give', () => {
  const ids = (stains, litter) => starsAt({ stains, litter }).map(({ id }) => id);
  assert.deepEqual(ids([ordinary], []), ['spotless']);
  assert.deepEqual(ids([ordinary, tough], [can]), STARS.map(({ id }) => id));
});

test('a place needs fewer stars as they are earned, and never less than none', () => {
  const { places: [first, second], progress } = createGame(2);
  assert.equal(starsMissing(first, progress), 0);
  assert.equal(starsMissing(second, progress), 2);
  for (const star of STARS) progress.awardStar(first, star);
  assert.equal(starsMissing(second, progress), 0);
});

test('the screen follows the job from start to pause to end', () => {
  const game = createGame(2);
  assert.equal(overlayFor(game).button, 'Start cleaning');
  assert.match(overlayFor(game).text, /2 stains and 1 piece of trash/);

  game.job.stainCleaned(ordinary.kind);
  assert.equal(overlayFor(game).title, 'Paused');
  assert.match(overlayFor(game).text, /1 stain and 1 piece of trash\. 2 more stars will open Second place\./);

  game.job.stainCleaned(ordinary.kind);
  assert.match(overlayFor(game).text, /still has 1 piece of trash\. 1 more star will open Second place\./);

  game.job.trashBinned('can');
  assert.equal(overlayFor(game).title, 'First place is clean');
  assert.match(overlayFor(game).text, /Second place is open/);
});

test('nothing is suggested once every place is open and has stars', () => {
  const game = createGame(0);
  game.progress.awardStar(game.places[1], STARS[0]);
  game.job.stainCleaned(ordinary.kind);
  assert.match(overlayFor(game).text, /trash\.$/);
});

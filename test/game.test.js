import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Carry, CARRY_LIMIT } from '../src/carry.js';
import { moveWithCollisions } from '../src/collision.js';
import { CLEAN_ENOUGH, StainMask } from '../src/stainMask.js';
import { bestToolFor, cleaningSpeed, STAIN_NAMES, TOOLS } from '../src/tools.js';

const box = { minX: 1, maxX: 3, minZ: -1, maxZ: 1 };

test('a wall stops the player but lets them slide along it', () => {
  assert.deepEqual(moveWithCollisions({ x: 0.5, z: 0 }, 0.4, 0.2, 0.35, [box]), { x: 0.5, z: 0.2 });
});

test('open ground does not slow the player', () => {
  assert.deepEqual(moveWithCollisions({ x: -5, z: 0 }, 1, 1, 0.35, [box]), { x: -4, z: 1 });
});

test('scrubbing only cleans under the brush', () => {
  const mask = new StainMask(8, new Float32Array(64).fill(255));
  assert.equal(mask.progress, 0);
  mask.scrub(0, 0, 0.3, 1);
  assert.equal(mask.remaining[0], 0);
  assert.equal(mask.remaining[63], 1);
});

test('empty parts of a stain do not count toward progress', () => {
  const coverage = new Float32Array(64);
  coverage[0] = 255;
  const mask = new StainMask(8, coverage);
  mask.scrub(0, 0, 0.3, 1);
  assert.ok(mask.progress >= CLEAN_ENOUGH);
  mask.reset();
  assert.equal(mask.progress, 0);
});

test('each kind of stain has one best tool, and every tool still works on it', () => {
  for (const kind of Object.keys(STAIN_NAMES)) {
    const best = bestToolFor(kind);
    for (const tool of TOOLS) {
      const speed = cleaningSpeed(tool, kind);
      assert.ok(speed > 0);
      if (tool !== best) assert.ok(speed < cleaningSpeed(best, kind));
    }
  }
});

test('trash only counts once it is in a bin', () => {
  const carry = new Carry(2);
  assert.ok(carry.pickUp('can'));
  assert.equal(carry.left, 2);
  assert.deepEqual(carry.dropAll(), ['can']);
  assert.equal(carry.left, 2); // still in the air
  carry.land();
  assert.equal(carry.left, 1);
  assert.deepEqual(carry.held, []);
});

test('full hands cannot pick up more until they are emptied', () => {
  const carry = new Carry(CARRY_LIMIT + 1);
  for (let i = 0; i < CARRY_LIMIT; i++) assert.ok(carry.pickUp(i));
  assert.equal(carry.pickUp('extra'), false);
  carry.dropAll();
  assert.ok(carry.pickUp('extra'));
});

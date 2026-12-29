import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Carry } from '../src/carry.js';
import { moveWithCollisions } from '../src/collision.js';
import { CLEAN_ENOUGH, StainMask } from '../src/stainMask.js';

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

test('full hands cannot pick up more until they are emptied', () => {
  const carry = new Carry(2);
  assert.ok(carry.pickUp('can'));
  assert.ok(carry.pickUp('cup'));
  assert.equal(carry.pickUp('extra'), false);
  assert.deepEqual(carry.dropAll(), ['can', 'cup']);
  assert.ok(carry.pickUp('extra'));
});

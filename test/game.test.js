import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveWithCollisions } from '../src/collision.js';
import { Jump } from '../src/jump.js';
import { CLEAN_ENOUGH, StainMask } from '../src/stainMask.js';
import { bestToolFor, cleaningSpeed, STAIN_NAMES, TOOLS } from '../src/tools.js';

const box = { minX: 1, maxX: 3, minZ: -1, maxZ: 1 };

test('a wall stops the player but lets them slide along it', () => {
  assert.deepEqual(moveWithCollisions({ x: 0.5, z: 0 }, 0.4, 0.2, 0.35, [box]), { x: 0.5, z: 0.2 });
});

test('open ground does not slow the player', () => {
  assert.deepEqual(moveWithCollisions({ x: -5, z: 0 }, 1, 1, 0.35, [box]), { x: -4, z: 1 });
});

test('a jump is equally high at any frame rate and ends on the ground', () => {
  for (const fps of [20, 60, 144]) {
    const jump = new Jump();
    jump.update(1 / fps, true);
    let peak = jump.height;
    let frames = 1;
    for (; jump.airborne && frames < 1000; frames++) {
      jump.update(1 / fps, false);
      peak = Math.max(peak, jump.height);
    }
    assert.ok(Math.abs(peak - 1.1) < 0.03, `${peak} m at ${fps} FPS`);
    assert.ok(Math.abs(frames / fps - 0.66) < 0.06, `${frames / fps} s at ${fps} FPS`);
    assert.equal(jump.height, 0);
  }
});

test('the player cannot jump again in mid-air', () => {
  const jump = new Jump();
  jump.update(0.1, true);
  const { speed } = jump;
  jump.update(0.1, true);
  assert.ok(jump.speed < speed);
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

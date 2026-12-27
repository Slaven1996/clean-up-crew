import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Jump } from '../src/abilities/jump.js';

const SPACE = new Set(['Space']);
const NOTHING = new Set();

test('a jump is equally high at any frame rate and ends on the ground', () => {
  for (const fps of [20, 60, 144]) {
    const jump = new Jump();
    jump.update(1 / fps, SPACE);
    let peak = jump.height;
    let frames = 1;
    for (; jump.airborne && frames < 1000; frames++) {
      jump.update(1 / fps, NOTHING);
      peak = Math.max(peak, jump.height);
    }
    assert.ok(Math.abs(peak - 1.1) < 0.03, `${peak} m at ${fps} FPS`);
    assert.ok(Math.abs(frames / fps - 0.66) < 0.06, `${frames / fps} s at ${fps} FPS`);
    assert.equal(jump.height, 0);
  }
});

test('the player cannot jump again in mid-air', () => {
  const jump = new Jump();
  jump.update(0.1, SPACE);
  const { speed } = jump;
  jump.update(0.1, SPACE);
  assert.ok(jump.speed < speed);
});

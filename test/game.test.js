import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveWithCollisions } from '../src/collision.js';
import { createSkylineGeometry } from '../src/skyline.js';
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

test('the skyline stays outside the wall, within view and cheap to draw', () => {
  const { position } = createSkylineGeometry().attributes;
  assert.ok(position.count / 3 < 12000);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    assert.ok(Number.isFinite(x + y + z));
    assert.ok(Math.hypot(x, y, z) < 340); // the camera sees 400 metres
    if (y > 0) assert.ok(Math.abs(x) > 20.25 || Math.abs(z) > 18.25);
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLACES } from '../src/places/index.js';
import { coastAt, createSkylineGeometry } from '../src/skyline.js';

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

test("the coast of a place doesn't cut a building in half", () => {
  const { position } = createSkylineGeometry().attributes;
  for (const { id, surroundings } of PLACES) {
    const coast = surroundings?.coast;
    if (coast === undefined) continue;
    for (let i = 0; i < position.count; i += 3) {
      const corners = [i, i + 1, i + 2];
      if (corners.every((j) => position.getY(j) < 0)) continue; // the ground
      const inSea = corners.filter((j) => position.getZ(j) < coastAt(position.getX(j), coast)).length;
      assert.ok(inSea === 0 || inSea === 3, `${id}: ${position.getX(i)}, ${position.getZ(i)}`);
    }
  }
});

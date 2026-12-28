import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSkylineGeometry } from '../src/skyline.js';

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

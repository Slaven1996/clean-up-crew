import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { FlyBy } from '../src/effects/sky.js';

test('birds and airplanes fly past, stay away for a while, then come back', () => {
  const bird = { visible: true, position: new Vector3(), rotation: {}, material: {} };
  const flight = new FlyBy(bird, {
    speed: 10, length: 100, height: 17, aside: 5, wait: [8, 8], random: () => 0.25,
  });
  const center = new Vector3();
  const seen = [];
  for (let second = 1; second <= 40; second++) {
    flight.update(1, center);
    seen.push(bird.visible);
    if (bird.visible) assert.ok(bird.position.length() < 60 && bird.position.y === 17);
  }
  // Visible for 9 updates, gone for 8, and again.
  assert.deepEqual(seen, Array.from({ length: 40 }, (_, i) => i % 17 < 9));
});

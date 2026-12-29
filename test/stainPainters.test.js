// Stains differ by their random seed, so a mistake in a look may show up in only a few of them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRandom } from '../src/random.js';
import { PAINTERS } from '../src/stainPainters/index.js';

const STEPS = 48;

test('every look paints something to clean, whatever the seed', () => {
  for (const [kind, { create }] of Object.entries(PAINTERS)) {
    for (let seed = 0; seed < 40; seed++) {
      const random = createRandom(seed);
      const paint = create(random, () => 0.5);
      let visible = 0;
      for (let i = 0; i < STEPS * STEPS; i++) {
        const [thickness, color] = paint(((i % STEPS) + 0.5) / STEPS, (Math.floor(i / STEPS) + 0.5) / STEPS);
        assert.ok(Number.isFinite(thickness) && color.length === 3 && color.every(Number.isFinite), `${kind}, seed ${seed}`);
        if (thickness > 0.1) visible++;
      }
      assert.ok(visible > STEPS * STEPS * 0.05, `${kind}, seed ${seed}: hardly anything to see`);
    }
  }
});

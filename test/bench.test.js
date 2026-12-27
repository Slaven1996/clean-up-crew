import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combine, percentile, summarize } from '../bench/stats.js';

test('percentiles pick the value that covers that share of frames', () => {
  const values = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.equal(percentile(values, 0.5), 50);
  assert.equal(percentile(values, 0.99), 99);
  assert.equal(percentile([], 0.5), null);
});

test('frames over the budget are counted from the time between frames', () => {
  const result = summarize(
    { cpu: [1, 1, 1], gpu: [], starts: [0, 5, 15], calls: [3, 4, 3], triangles: [9, 9, 9], loadMs: 1 }, 8);
  assert.equal(result.latePercent, 50);
  assert.equal(result.drawCalls, 4);
  assert.equal(result.gpuMedian, null);
  assert.ok(Math.abs(result.fps - 2000 / 15) < 1e-9);
});

test('runs combine to the median of each number', () => {
  assert.deepEqual(combine([{ a: 1, b: null }, { a: 9, b: null }, { a: 2, b: null }]), { a: 2, b: null });
});

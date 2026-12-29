import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { formatMoney } from '../src/money.js';
import { PopUps } from '../src/popUps.js';

const here = new Vector3(1, 2, 3);
const there = new Vector3(4, 5, 6);

test('each place that pays gets its own pop-up, which goes away', () => {
  const popUps = new PopUps(1);
  popUps.add(10, here);
  popUps.update(0.6);
  popUps.add(25, there);
  assert.deepEqual(popUps.items.map(({ pay }) => pay), [10, 25]);
  popUps.update(0.6);
  assert.deepEqual(popUps.items.map(({ pay }) => pay), [25]);
});

test('trash that lands in the same bin adds up in one pop-up', () => {
  const popUps = new PopUps(1);
  popUps.add(2, here);
  popUps.update(0.9);
  popUps.add(2, here);
  popUps.update(0.9);
  assert.deepEqual(popUps.items.map(({ pay }) => pay), [4]);
});

test('something that pays nothing gets no pop-up', () => {
  const popUps = new PopUps(1);
  popUps.add(0, here);
  assert.equal(popUps.items.length, 0);
});

test('money is written in dollars', () => {
  assert.equal(formatMoney(1250), '$1,250');
});

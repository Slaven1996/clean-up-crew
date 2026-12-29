import assert from 'node:assert/strict';
import { test } from 'node:test';
import { footprint, FURNITURE, GOODS, hallFootprints, Model } from '../src/market.js';
import { PICTURES } from '../src/marketTextures.js';
import { marketSquare } from '../src/places/marketSquare.js';
import { createRandom } from '../src/random.js';

const { furniture, hall, houses, stains, litter, bins, extraSpots, spawn } = marketSquare;

test('everything on the square can be built from what its list says', () => {
  for (const item of furniture) {
    assert.ok(FURNITURE[item.kind], `no furniture is called ${item.kind}`);
    if (item.goods) assert.ok(GOODS[item.goods], `no stall sells ${item.goods}`);
    const model = new Model(createRandom(1));
    FURNITURE[item.kind].build(model, item);
    assert.ok(model.props.list.length > 0, item.kind);
  }
  for (const { sign } of houses) if (sign) assert.ok(PICTURES[sign], `no sign says ${sign}`);
});

test('nothing on the square covers a stain, litter, a bin or the start', () => {
  const boxes = [
    ...furniture.map((item) => ({ name: item.kind, ...footprint(item) })),
    ...hallFootprints(hall).map((box) => ({ name: 'column', ...box })),
  ];
  const assertClear = (what, x, z, radius) => {
    for (const box of boxes) {
      const gap = Math.hypot(Math.max(0, Math.abs(x - box.x) - box.w / 2), Math.max(0, Math.abs(z - box.z) - box.d / 2));
      assert.ok(gap >= radius, `the ${box.name} at ${box.x}, ${box.z} is on ${what} at ${x}, ${z}`);
    }
  };
  // The outer edge of a stain picture is empty.
  const ground = [...stains.filter(({ facing }) => facing[1]), ...extraSpots.ground];
  for (const { at: [x, , z], size } of ground) assertClear('the stain', x, z, size * 0.45);
  for (const [x, z] of [...litter.map(([, ...where]) => where), ...extraSpots.litter]) assertClear('the litter', x, z, 0.3);
  for (const { x, z } of bins) assertClear('the bin', x, z, 0.33);
  assertClear('the start', spawn.x, spawn.z, 0.5);
});

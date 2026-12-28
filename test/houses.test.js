import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { HOUSES, houseFaces, reliefAreas } from '../src/houses.js';
import { STAINS } from '../src/stains.js';

const faces = HOUSES.flatMap(houseFaces);
const wallStains = STAINS.filter(({ facing }) => facing[1] === 0);

test('every stain on a wall lies flat, clear of doors, windows and trim', () => {
  for (const { at, facing, size } of wallStains) {
    const point = new Vector3(...at);
    const face = faces.find(({ origin, normal, right, width }) => {
      const offset = point.clone().sub(origin);
      const u = offset.dot(right);
      return normal.dot(new Vector3(...facing)) > 0.99 && Math.abs(offset.dot(normal)) < 0.01 && u > 0 && u < width;
    });
    if (!face) continue; // on something other than a house
    const u = point.sub(face.origin).dot(face.right);
    const half = size * 0.45; // the outer edge of a stain picture is empty
    for (const area of reliefAreas(face)) {
      const apart = u + half <= area.u0 || u - half >= area.u1 || at[1] + half <= area.y0 || at[1] - half >= area.y1;
      assert.ok(apart, `the stain at ${at} overlaps ${JSON.stringify(area)}`);
    }
  }
});

test('doors and windows fit inside their wall without touching', () => {
  for (const { width, openings } of faces) {
    openings.forEach((a, i) => {
      assert.ok(a.u0 > 0.3 && a.u1 < width - 0.3);
      for (const b of openings.slice(i + 1)) {
        assert.ok(a.u1 < b.u0 || b.u1 < a.u0 || a.y1 < b.y0 || b.y1 < a.y0);
      }
    });
  }
});

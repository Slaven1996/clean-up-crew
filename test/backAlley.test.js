import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { alleyObstacles, buildingFaces } from '../src/alley.js';
import { backAlley } from '../src/places/backAlley.js';
import { BIN_MODELS } from '../src/trashModels.js';

const { layout, stains, litter, bins, extraSpots, spawn } = backAlley;
const faces = layout.buildings.flatMap(buildingFaces);
const blocks = [
  ...alleyObstacles(layout),
  ...bins.map(({ kind, x, z }) => {
    const [w, , d] = BIN_MODELS[kind].size;
    return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
  }),
];
const walls = [...stains.filter(({ facing }) => !facing[1]), ...extraSpots.wall];
const grounds = [...stains.filter(({ facing }) => facing[1]), ...extraSpots.ground];
const litterSpots = [...litter.map(([, x, z]) => [x, z]), ...extraSpots.litter];
const edge = ({ size }) => size * 0.45; // the outer edge of a stain picture is empty

function distance(x, z, { minX, maxX, minZ, maxZ }) {
  return Math.hypot(Math.max(minX - x, 0, x - maxX), Math.max(minZ - z, 0, z - maxZ));
}

test('every wall spot lies on a building, clear of doors, windows and the plinth', () => {
  for (const spot of walls) {
    const { at, facing } = spot;
    const half = edge(spot);
    const face = faces.find(({ normal, origin, right, width }) => {
      const offset = new Vector3(...at).sub(origin);
      const u = offset.dot(right);
      return normal.dot(new Vector3(...facing)) > 0.99 && Math.abs(offset.dot(normal)) < 0.01 && u >= half && u <= width - half;
    });
    assert.ok(face, `${at} is not on a wall`);
    const u = new Vector3(...at).sub(face.origin).dot(face.right);
    assert.ok(at[1] - half > 0.3, `${at} reaches the plinth`);
    for (const { kind, u0, u1, y0, y1 } of face.openings) {
      const apart = u + half < u0 - 0.1 || u - half > u1 + 0.1 || at[1] + half < y0 - 0.1 || at[1] - half > y1 + 0.2;
      assert.ok(apart, `${at} overlaps a ${kind}`);
    }
  }
});

test('nothing stands on or in front of a spot, on a piece of litter or on the player', () => {
  for (const spot of grounds) {
    for (const block of blocks) assert.ok(distance(spot.at[0], spot.at[2], block) > edge(spot), `${spot.at} is under something`);
  }
  for (const spot of walls) {
    // A metre in front of the middle of the stain, and of both its ends.
    const [x, , z] = spot.at;
    const [nx, , nz] = spot.facing;
    for (const side of [-1, 0, 1]) {
      const along = side * edge(spot);
      for (const block of blocks) {
        assert.ok(distance(x + nx * 0.5 + nz * along, z + nz * 0.5 + nx * along, block) > 0.05, `something hides ${spot.at}`);
      }
    }
  }
  for (const [x, z] of litterSpots) {
    for (const block of blocks) assert.ok(distance(x, z, block) > 0.25, `litter at ${x}, ${z} touches something`);
  }
  for (const block of blocks) assert.ok(distance(spawn.x, spawn.z, block) > 0.35);
});

test('spots do not overlap, because a random job can use any of them together', () => {
  const apart = (list, what) => list.forEach((a, i) => {
    for (const b of list.slice(i + 1)) {
      const gap = new Vector3(...a.at).distanceTo(new Vector3(...b.at));
      const sameWay = a.facing.every((value, axis) => value === b.facing[axis]);
      assert.ok(!sameWay || gap > edge(a) + edge(b), `${what} ${a.at} and ${b.at} overlap`);
    }
  });
  apart(walls, 'wall spots');
  apart(grounds, 'ground spots');
  litterSpots.forEach(([x, z], i) => {
    for (const [otherX, otherZ] of litterSpots.slice(i + 1)) {
      assert.ok(Math.hypot(x - otherX, z - otherZ) > 0.6, `litter at ${x}, ${z} overlaps`);
    }
  });
});

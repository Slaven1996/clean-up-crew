// Finds messes that players could not see or reach, because something stands in the way.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { subwayStation } from '../src/places/subwayStation.js';
import { HALF_LENGTH, HALL_FROM, PLATFORM_EDGE, stationObstacles, stationWalls } from '../src/station.js';
import { BIN_MODELS } from '../src/trashModels.js';

const { station, stains, extraSpots, litter, bins, spawn } = subwayStation;
const spots = [...stains, ...extraSpots.wall, ...extraSpots.ground];
const litterSpots = [...litter.map(([, x, z]) => [x, z]), ...extraSpots.litter];
const obstacles = [
  ...stationObstacles(station),
  ...bins.map(({ kind, x, z }) => {
    const [w, h, d] = BIN_MODELS[kind].size;
    return { x, z, w, h, d };
  }),
];
const visible = (size) => size * 0.45; // the outer edge of a stain picture is empty

test('every stain on a wall lies on that wall', () => {
  for (const { at, facing, size } of spots.filter(({ facing }) => !facing[1])) {
    const [line, along] = facing[0] ? [at[0], at[2]] : [at[2], at[0]];
    const half = visible(size);
    assert.ok(stationWalls(station).some((wall) => wall.facing.join() === facing.join() && wall.line === line
      && along - half >= wall.from && along + half <= wall.to), `no wall behind ${at}`);
    assert.ok(at[1] - half >= 0 && at[1] + half <= 4, `too high or too low: ${at}`);
  }
});

test('every stain on the floor lies on the platform or in the hall', () => {
  for (const { at: [x, y, z], size } of spots.filter(({ facing }) => facing[1])) {
    const half = visible(size);
    assert.ok(y === 0 && Math.abs(x) + half <= HALF_LENGTH && Math.abs(z) + half <= PLATFORM_EDGE, `${[x, y, z]}`);
  }
});

test('nothing stands on or against a stain', () => {
  for (const { at, facing, size } of spots) {
    // How far the stain reaches along x, y and z.
    const reach = facing.map((towards) => (towards ? 0.05 : visible(size)));
    for (const { x, z, w, h, d } of obstacles) {
      const apart = Math.abs(at[0] - x) >= reach[0] + w / 2 || Math.abs(at[2] - z) >= reach[2] + d / 2 || at[1] - reach[1] >= h;
      assert.ok(apart, `the stain at ${at} touches the obstacle at ${x}, ${z}`);
    }
  }
});

test('no two stains overlap', () => {
  spots.forEach((a, i) => {
    for (const b of spots.slice(i + 1)) {
      if (a.facing.join() !== b.facing.join()) continue;
      const apart = a.at.some((value, axis) => {
        const gap = a.facing[axis] ? 0.01 : visible(a.size) + visible(b.size);
        return Math.abs(value - b.at[axis]) >= gap;
      });
      assert.ok(apart, `${a.at} overlaps ${b.at}`);
    }
  });
});

test('litter lies on open floor, with no two pieces in one spot', () => {
  litterSpots.forEach(([x, z], i) => {
    assert.ok(Math.abs(x) < HALF_LENGTH - 0.3 && Math.abs(z) < PLATFORM_EDGE - 0.3, `${[x, z]} is off the floor`);
    for (const box of obstacles) {
      const clear = Math.abs(x - box.x) > box.w / 2 + 0.25 || Math.abs(z - box.z) > box.d / 2 + 0.25;
      assert.ok(clear, `the litter at ${[x, z]} is in the obstacle at ${box.x}, ${box.z}`);
    }
    for (const [otherX, otherZ] of litterSpots.slice(i + 1)) {
      assert.ok(Math.hypot(x - otherX, z - otherZ) > 0.6, `two pieces of litter at ${[x, z]}`);
    }
  });
});

test('the player starts in the ticket hall and fits through a gate', () => {
  assert.ok(spawn.x > HALL_FROM && spawn.x < HALF_LENGTH);
  const gates = [...station.gates].sort((a, b) => a - b);
  const widest = Math.max(...gates.slice(1).map((z, i) => z - gates[i] - 0.3));
  assert.ok(widest > 0.7 + 0.2, 'the gates are too close together');
});

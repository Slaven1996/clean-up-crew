import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { moveWithCollisions } from '../src/collision.js';
import { handToEye, Spray } from '../src/spray.js';
import { CLEAN_ENOUGH, StainMask } from '../src/stainMask.js';
import { bestToolFor, cleaningSpeed, STAIN_NAMES, TOOLS } from '../src/tools.js';

const box = { minX: 1, maxX: 3, minZ: -1, maxZ: 1 };

test('a wall stops the player but lets them slide along it', () => {
  assert.deepEqual(moveWithCollisions({ x: 0.5, z: 0 }, 0.4, 0.2, 0.35, [box]), { x: 0.5, z: 0.2 });
});

test('open ground does not slow the player', () => {
  assert.deepEqual(moveWithCollisions({ x: -5, z: 0 }, 1, 1, 0.35, [box]), { x: -4, z: 1 });
});

test('scrubbing only cleans under the brush', () => {
  const mask = new StainMask(8, new Float32Array(64).fill(255));
  assert.equal(mask.progress, 0);
  mask.scrub(0, 0, 0.3, 1);
  assert.equal(mask.remaining[0], 0);
  assert.equal(mask.remaining[63], 1);
});

test('empty parts of a stain do not count toward progress', () => {
  const coverage = new Float32Array(64);
  coverage[0] = 255;
  const mask = new StainMask(8, coverage);
  mask.scrub(0, 0, 0.3, 1);
  assert.ok(mask.progress >= CLEAN_ENOUGH);
  mask.reset();
  assert.equal(mask.progress, 0);
});

test('each kind of stain has one best tool, and every tool still works on it', () => {
  for (const kind of Object.keys(STAIN_NAMES)) {
    const best = bestToolFor(kind);
    for (const tool of TOOLS) {
      const speed = cleaningSpeed(tool, kind);
      assert.ok(speed > 0);
      if (tool !== best) assert.ok(speed < cleaningSpeed(best, kind));
    }
  }
});

test('the spray starts at the pixel where the nozzle is drawn', () => {
  const hands = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 10);
  const eyes = new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 120);
  const nozzle = new THREE.Vector3(0.2, -0.25, -1.4);
  const pixel = nozzle.clone().project(hands);
  const start = handToEye(nozzle.clone(), hands, eyes).applyMatrix4(eyes.projectionMatrix);
  assert.ok(Math.abs(start.x - pixel.x) < 1e-6);
  assert.ok(Math.abs(start.y - pixel.y) < 1e-6);
});

test('the spray is drawn only while there is water to show', () => {
  const spray = new Spray(new THREE.Scene());
  const camera = new THREE.PerspectiveCamera();
  const hit = { face: { normal: new THREE.Vector3(0, 0, 1) }, object: new THREE.Object3D() };
  const aim = { camera, nozzle: new THREE.Vector3(0.2, -0.2, -1.4), target: new THREE.Vector3(0, 0, -5), radius: 0.4 };
  const run = (frames, options) => {
    for (let i = 0; i < frames; i++) {
      if (options) spray.aim(1 / 120, options);
      spray.update(1 / 120);
    }
  };

  run(1);
  assert.ok(!spray.jet.visible && !spray.splash.visible);
  run(60, { ...aim, hit: undefined });
  assert.ok(spray.jet.visible && !spray.splash.visible, 'no splash in thin air');
  run(60, { ...aim, hit });
  assert.ok(spray.jet.visible && spray.splash.visible);
  run(120);
  assert.ok(!spray.jet.visible && !spray.splash.visible);
});

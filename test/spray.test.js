import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { handToEye, Spray } from '../src/effects/spray.js';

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

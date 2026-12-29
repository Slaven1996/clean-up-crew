import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';

// The player listens for keys on the browser window, which Node doesn't have.
const page = new EventTarget();
globalThis.addEventListener = page.addEventListener.bind(page);
const { Player } = await import('../src/player.js');

const SPAWN = { x: 0, z: 0, lookAt: [1, 1.7, 0] };

const press = (type, code) => page.dispatchEvent(Object.assign(new Event(type), { code }));

function createPlayer() {
  const element = Object.assign(new EventTarget(), { ownerDocument: new EventTarget(), style: {} });
  const player = new Player(new THREE.PerspectiveCamera(), element);
  player.respawn(SPAWN);
  return player;
}

function play(player, seconds) {
  for (let i = 0; i < seconds * 60; i++) player.update(1 / 60);
}

test('holding C lowers the view, and letting go raises it again', () => {
  const player = createPlayer();
  const standing = player.camera.position.y;
  press('keydown', 'KeyC');
  player.update(1 / 60);
  assert.ok(player.camera.position.y > standing - 0.3, 'the view should not jump down at once');
  play(player, 1);
  assert.ok(player.camera.position.y < standing - 0.7);
  press('keyup', 'KeyC');
  play(player, 1);
  assert.ok(Math.abs(player.camera.position.y - standing) < 0.01);
});

test('crouching is slower than walking, even with Shift held', () => {
  const player = createPlayer();
  press('keydown', 'KeyW');
  play(player, 1);
  const walking = player.velocity.length();
  press('keydown', 'ShiftLeft');
  press('keydown', 'KeyC');
  play(player, 1);
  assert.ok(player.velocity.length() > 0.5);
  assert.ok(player.velocity.length() < walking * 0.6);
});

test('restarting the level stands the player up', () => {
  const player = createPlayer();
  const standing = player.camera.position.y;
  press('keydown', 'KeyC');
  play(player, 1);
  player.respawn(SPAWN);
  assert.equal(player.camera.position.y, standing);
});

test('jumping while crouched adds the jump to the crouched height', () => {
  const player = createPlayer();
  press('keydown', 'KeyC');
  play(player, 1);
  const crouched = player.camera.position.y;
  press('keydown', 'Space');
  let peak = crouched;
  for (let i = 0; i < 30; i++) {
    player.update(1 / 60);
    peak = Math.max(peak, player.camera.position.y);
  }
  assert.ok(Math.abs(peak - crouched - 1.1) < 0.03, `${peak - crouched} m`);
});

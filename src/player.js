import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { moveWithCollisions } from './collision.js';
import { Jump } from './jump.js';
import { SPAWN } from './world.js';

const EYE_HEIGHT = 1.7;
const CROUCH_EYE_HEIGHT = 0.95;
const RADIUS = 0.35;
const CROUCH_SPEED = 2.2;
const WALK_SPEED = 4.5;
const RUN_SPEED = 7.5;

export class Player {
  constructor(camera, element, boxes) {
    this.camera = camera;
    this.boxes = boxes;
    this.controls = new PointerLockControls(camera, element);
    this.keys = new Set();
    this.velocity = new THREE.Vector3();
    this.jump = new Jump();

    addEventListener('keydown', (event) => this.keys.add(event.code));
    addEventListener('keyup', (event) => this.keys.delete(event.code));
    // A key released while the window is in the background never sends keyup.
    addEventListener('blur', () => this.keys.clear());
    this.respawn();
  }

  respawn() {
    this.eyeHeight = EYE_HEIGHT;
    this.camera.position.set(SPAWN.x, this.eyeHeight, SPAWN.z);
    this.camera.lookAt(...SPAWN.lookAt);
    this.velocity.set(0, 0, 0);
    this.jump.reset();
  }

  get walking() {
    return !this.jump.airborne && this.velocity.length() > 0.5;
  }

  update(dt) {
    const axis = (plus, minus) =>
      Number(plus.some((key) => this.keys.has(key))) - Number(minus.some((key) => this.keys.has(key)));
    const ahead = axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']);
    const side = axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']);

    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
    const forward = new THREE.Vector3().crossVectors(this.camera.up, right);
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    // Not Ctrl: with W held to walk forward, Ctrl+W would close the browser tab.
    const crouching = this.keys.has('KeyC');
    const speed = crouching ? CROUCH_SPEED : running ? RUN_SPEED : WALK_SPEED;
    const wanted = forward.multiplyScalar(ahead).addScaledVector(right, side).normalize()
      .multiplyScalar(speed);
    this.velocity.lerp(wanted, 1 - Math.exp(-14 * dt));

    this.eyeHeight = THREE.MathUtils.damp(
      this.eyeHeight, crouching ? CROUCH_EYE_HEIGHT : EYE_HEIGHT, 12, dt);

    const { x, z } = moveWithCollisions(
      this.camera.position, this.velocity.x * dt, this.velocity.z * dt, RADIUS, this.boxes);
    this.jump.update(dt, this.keys.has('Space'));
    this.camera.position.set(x, this.eyeHeight + this.jump.height, z);
  }
}

import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { ABILITIES } from './abilities/index.js';
import { moveWithCollisions } from './collision.js';

const EYE_HEIGHT = 1.7;
const RADIUS = 0.35;
const WALK_SPEED = 4.5;
const RUN_SPEED = 7.5;

export class Player {
  constructor(camera, element) {
    this.camera = camera;
    this.boxes = []; // what the player bumps into
    this.controls = new PointerLockControls(camera, element);
    this.keys = new Set();
    this.velocity = new THREE.Vector3();
    this.abilities = ABILITIES.map((Ability) => new Ability());

    addEventListener('keydown', (event) => this.keys.add(event.code));
    addEventListener('keyup', (event) => this.keys.delete(event.code));
    // A key released while the window is in the background never sends keyup.
    addEventListener('blur', () => this.keys.clear());
  }

  // `spawn` is a place's, as described in src/places/index.js.
  respawn({ x, z, lookAt }) {
    this.camera.position.set(x, EYE_HEIGHT, z);
    this.camera.lookAt(...lookAt);
    this.velocity.set(0, 0, 0);
    for (const ability of this.abilities) ability.reset();
  }

  get walking() {
    return !this.abilities.some((ability) => ability.airborne) && this.velocity.length() > 0.5;
  }

  update(dt) {
    let eyeHeight = EYE_HEIGHT;
    let maxSpeed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? RUN_SPEED : WALK_SPEED;
    for (const ability of this.abilities) {
      ability.update(dt, this.keys);
      eyeHeight += ability.height;
      maxSpeed = Math.min(maxSpeed, ability.maxSpeed);
    }

    const axis = (plus, minus) =>
      Number(plus.some((key) => this.keys.has(key))) - Number(minus.some((key) => this.keys.has(key)));
    const ahead = axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']);
    const side = axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']);

    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 0);
    const forward = new THREE.Vector3().crossVectors(this.camera.up, right);
    const wanted = forward.multiplyScalar(ahead).addScaledVector(right, side).normalize()
      .multiplyScalar(maxSpeed);
    this.velocity.lerp(wanted, 1 - Math.exp(-14 * dt));

    const { x, z } = moveWithCollisions(
      this.camera.position, this.velocity.x * dt, this.velocity.z * dt, RADIUS, this.boxes);
    this.camera.position.set(x, eyeHeight, z);
  }
}

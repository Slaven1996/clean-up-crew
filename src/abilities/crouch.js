import { MathUtils } from 'three';

const CROUCH_HEIGHT = -0.75;
const CROUCH_SPEED = 2.2;

export class Crouch {
  static control = { key: 'Hold C', action: 'Crouch' };

  airborne = false;

  constructor() {
    this.reset();
  }

  reset() {
    this.height = 0;
    this.maxSpeed = Infinity;
  }

  update(dt, keys) {
    // Not Ctrl: with W held to walk forward, Ctrl+W would close the browser tab.
    const crouching = keys.has('KeyC');
    this.height = MathUtils.damp(this.height, crouching ? CROUCH_HEIGHT : 0, 12, dt);
    this.maxSpeed = crouching ? CROUCH_SPEED : Infinity;
  }
}

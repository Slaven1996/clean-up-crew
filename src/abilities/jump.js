const JUMP_HEIGHT = 1.1;
const GRAVITY = 20; // stronger than real gravity, so a jump does not feel floaty
const TAKEOFF_SPEED = Math.sqrt(2 * GRAVITY * JUMP_HEIGHT);

export class Jump {
  static control = { key: 'Space', action: 'Jump' };

  maxSpeed = Infinity;

  constructor() {
    this.reset();
  }

  reset() {
    this.height = 0;
    this.speed = 0;
    this.airborne = false;
  }

  // Holding the key jumps again on landing.
  update(dt, keys) {
    if (keys.has('Space') && !this.airborne) {
      this.airborne = true;
      this.speed = TAKEOFF_SPEED;
    }
    if (!this.airborne) return;
    // The exact path of a fall, so a jump is equally high at any frame rate.
    this.height += this.speed * dt - (GRAVITY * dt * dt) / 2;
    this.speed -= GRAVITY * dt;
    if (this.height <= 0) this.reset();
  }
}

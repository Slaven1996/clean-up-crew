// The rules for trash, kept apart from the drawing so that they are easy to test.
export const CARRY_LIMIT = 5;

export class Carry {
  constructor(total) {
    this.total = total;
    this.reset();
  }

  reset() {
    this.held = []; // in the player's hands
    this.left = this.total; // not in a bin yet, including what is held
  }

  get full() {
    return this.held.length >= CARRY_LIMIT;
  }

  pickUp(item) {
    if (this.full) return false;
    this.held.push(item);
    return true;
  }

  // Empties the player's hands. Each item counts once it lands, through `land`.
  dropAll() {
    return this.held.splice(0);
  }

  land() {
    this.left--;
  }
}

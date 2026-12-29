// The trash in the player's hands, kept apart from the drawing so that it is easy to test.
export class Carry {
  constructor(limit) {
    this.limit = limit;
    this.held = [];
  }

  get full() {
    return this.held.length >= this.limit;
  }

  pickUp(item) {
    if (this.full) return false;
    this.held.push(item);
    return true;
  }

  // Empties the player's hands and returns what was in them.
  dropAll() {
    return this.held.splice(0);
  }
}

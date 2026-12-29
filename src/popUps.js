// Keeps track of the "+$10" pop-ups: where they are, what they say and how old they are.
// src/effects/rewards.js draws them.
export class PopUps {
  // `seconds` is how long each one stays.
  constructor(seconds) {
    this.seconds = seconds;
    this.items = [];
  }

  // Pieces of trash land in the same bin right after each other. They add up in one pop-up,
  // because separate ones would cover each other.
  add(pay, at) {
    if (!pay) return;
    const same = this.items.find((item) => item.at.equals(at));
    if (same) {
      same.pay += pay;
      same.age = 0;
    } else {
      this.items.push({ pay, at: at.clone(), age: 0 });
    }
  }

  update(dt) {
    for (const item of this.items) item.age += dt;
    this.items = this.items.filter(({ age }) => age < this.seconds);
  }

  clear() {
    this.items = [];
  }
}

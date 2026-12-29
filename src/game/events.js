// Tells the rest of the game what happened, so that a sound, a pop-up or a screen can react
// without the code that caused it knowing about them.
//
//   stain-cleaned   { kind, pay, at }      `at` is a point in the world
//   trash-binned    { kind, pay, at }
//   money-changed   { money }
//   upgrade-bought  { upgrade, level }
//   star-earned     { place, star }
//   job-started     { job }
//   job-finished    { job }                nothing is left to clean
export class Events {
  listeners = new Map();

  // Returns a function that stops listening.
  on(name, listener) {
    if (!this.listeners.has(name)) this.listeners.set(name, new Set());
    this.listeners.get(name).add(listener);
    return () => this.listeners.get(name).delete(listener);
  }

  emit(name, detail) {
    for (const listener of this.listeners.get(name) ?? []) listener(detail);
  }
}

// How the game shows that something paid. How much it pays is in pay.js and stains.js, and
// the sounds are in src/sounds.js.

// What gets a pop-up. Any event in src/game/events.js that has `pay` and `at` works.
export const PAID_EVENTS = ['stain-cleaned', 'trash-binned'];

export const POP_UP = {
  seconds: 1.6, // how long it stays
  rise: 70, // how far it floats up in that time, in pixels
};

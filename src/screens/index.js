import { createCompany } from './company.js';
import { createMap } from './map.js';

// Screens the player can open while the game is paused, such as a shop. To add one, create
// a file for it in this folder and list it here. The pause screen shows a button for each.
//
// An entry is a function that is called once, with { game, play }, and returns an object
// with these members. `game` is described in src/game/game.js.
//   label      the text on its button
//   element    what it shows
//   refresh()  called whenever the screen is about to show
// Call `play()` after a click that should close the screens and go on playing, such as one
// that starts a job. Import the screen's own .css file from its .js file.
import { createShop } from './shop.js';

export const SCREENS = [
  createShop,
  createMap,
  createCompany,
];

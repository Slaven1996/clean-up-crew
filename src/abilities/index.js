// What the player can do besides walking and running. To add an ability, create a file
// for it in this folder and list it here. The player and the start screen use the list,
// so they don't need to change.
//
// An ability has these members. `keys` is the set of keys being held.
//   static control   the key and action to show on the start screen
//   reset()          called when the level starts
//   update(dt, keys) called every frame
//   height           how far the view is above its normal height, in metres
//   maxSpeed         the fastest the player can move now, in metres per second
//   airborne         whether the player's feet are off the ground
import { Crouch } from './crouch.js';
import { Jump } from './jump.js';

export const ABILITIES = [
  Crouch,
  Jump,
];

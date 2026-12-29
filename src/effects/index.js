// What the player sees and hears that doesn't change the game, such as birds and dust.
// To add an effect, create a file for it in this folder and list it here. The game loop
// uses the list, so it doesn't need to change.
//
// An entry is a function that is called once, with these, and returns an object with the
// method below:
//   scene     what the effect adds itself to. It stays when the player goes somewhere else.
//   outdoors  the same, but hidden in places without a sky
//   renderer, camera, handheld
//   events    tells what happens in the game, such as a stain that is clean. The list is in
//             src/game/events.js.
//   progress  the player's money, upgrades and stars
//
//   update(dt, state)  called every frame, also while the game is paused
//
// `state` says what the player is doing:
//   playing  false while the start, pause or end screen shows
//   tool     the tool being used right now, or null
//   hit      what the player aims at, as three.js reports it. Undefined if out of reach
import { createAudio } from './audio.js';
import { createParticles } from './particles.js';
import { createRankUp } from './rankUp.js';
import { createRewards } from './rewards.js';
import { createSky } from './sky.js';
import { createSpray } from './spray.js';

export const EFFECTS = [
  createAudio,
  createParticles,
  createRankUp,
  createRewards,
  createSky,
  createSpray,
];

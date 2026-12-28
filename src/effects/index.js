// What the player sees and hears that doesn't change the game, such as birds and dust.
// To add an effect, create a file for it in this folder and list it here. The game loop
// uses the list, so it doesn't need to change.
//
// An entry is a function that is called once, with { scene, renderer, camera, handheld },
// and returns an object with this method:
//   update(dt, state)  called every frame, also while the game is paused
//
// `state` says what the player is doing:
//   playing  false while the start, pause or end screen shows
//   tool     the tool being used right now, or null
//   hit      what the player aims at, as three.js reports it. Undefined if out of reach
import { createAudio } from './audio.js';
import { createParticles } from './particles.js';
import { createSky } from './sky.js';
import { createSpray } from './spray.js';

export const EFFECTS = [
  createAudio,
  createParticles,
  createSky,
  createSpray,
];

// How each kind of stain in src/config/stains.js looks. To add one, create a file for it in
// this folder and list it here.
//
// A painter has these members:
//   create(random, sample)  returns a function that gives [thickness, color] at a point. u
//                           runs right and v runs up, both from 0 to 1. `sample` is noise.
//   light    where the light comes from: [0, 1] on a wall, [-0.7, -0.7] on the ground
//   relief   how strongly bumps catch the light
//   gloss    adds bright glints to wet edges (optional)
//   wet      mirrors the sky while playing (optional)
//   details(random, stamp)  puts small solid things on top, such as leaves (optional)
import dirt from './dirt.js';
import graffiti from './graffiti.js';
import grease from './grease.js';
import grime from './grime.js';
import mud from './mud.js';
import rust from './rust.js';
import spill from './spill.js';
import syrup from './syrup.js';

export const PAINTERS = {
  dirt,
  graffiti,
  grease,
  grime,
  mud,
  rust,
  spill,
  syrup,
};

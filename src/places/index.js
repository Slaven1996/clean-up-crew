// The places to clean, in the order they open. To add one, create a file for it in this
// folder and list it here.
//
// A place has these members. Units are metres, y is up and the ground is at y = 0.
//   id           saved with the player's progress, so don't change it later
//   name, about  what the player reads
//   starsToOpen  how many stars, from all places together, open it
//   spawn        { x, z, lookAt: [x, y, z] }: where the player starts
//   stains       { kind, at, facing, size }: a point on a surface, the direction that
//                surface faces (see facing.js) and the stain's width
//   litter       [kind, x, z, turn], with a kind from LITTER_MODELS in trashModels.js
//   bins         { kind, x, z, turn }, with a kind from BIN_MODELS
//   dropOffs     { x, z, w, d, sign: { x, z, turn } }: spots painted around large bins
//   build({ scene, boxes, solids })
//                adds the scenery to `scene`. Pushes what the player bumps into to `boxes`
//                as { minX, maxX, minZ, maxZ }, and what the tools can hit to `solids`.
//   surroundings changes to the light, the sky and the city around it, all in world.js, such
//                as `coast` for a place by the sea (optional)
//   extraSpots   { wall, ground, litter }: more spots for random jobs, which also use the
//                spots above (optional). Stain spots are { at, facing, size } and litter
//                spots are [x, z, turn].
import { backAlley } from './backAlley.js';
import { harbor } from './harbor.js';
import { homeStreet } from './homeStreet.js';
import { marketSquare } from './marketSquare.js';
import { subwayStation } from './subwayStation.js';

export const PLACES = [
  homeStreet,
  backAlley,
  marketSquare,
  subwayStation,
  harbor,
];

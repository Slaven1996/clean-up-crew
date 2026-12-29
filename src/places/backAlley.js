// The second place: an alley behind five tall buildings, with a yard on the north side and
// a passage on the south side.
//
//   z = -13        ┌──── yard ────┐
//                  │              │
//   z = -3  ───────┘              └──────
//   gate                                  wall
//   z = 3   ───┐      ┌──────────────────
//              │      │
//   z = 11     └──────┘ passage
//        x = -20  -12  -8    2     12    20
import { addAlley } from '../alley.js';
import { EAST, NORTH, SOUTH, UP, WEST } from './facing.js';

// Positions are in the world, also along walls: the x of something on a north or south wall,
// and the z of something on an east or west wall. The stains use the same positions, and
// test/backAlley.test.js checks that nothing covers them.
//   openings  [kind, side, position], with a kind from OPENINGS in alley.js
//   windows   [side, ...positions], the same on every floor above the ground
const BUILDINGS = [
  {
    id: 'north-west', minX: -20, maxX: 2, minZ: -13, maxZ: -3, h: 9.8, wall: 'brick', tint: '#efd9ce',
    openings: [['door', SOUTH, -18.4], ['barred', SOUTH, -12.7], ['door', SOUTH, -7], ['barred', EAST, -8.1]],
    windows: [[SOUTH, -18.4, -15.6, -12.7, -11.1, -8.9, -5.2, -2.6, -0.2], [EAST, -10.6, -5.4]],
  },
  {
    id: 'yard', minX: 2, maxX: 12, minZ: -19, maxZ: -13, h: 9.8, wall: 'plaster', tint: '#e2d5b8',
    openings: [['dock', SOUTH, 5], ['barred', SOUTH, 8.1]],
    windows: [[SOUTH, 3.6, 5.9, 8.2, 10.5]],
  },
  {
    id: 'north-east', minX: 12, maxX: 20, minZ: -13, maxZ: -3, h: 6.9, wall: 'brick', tint: '#f7e0bd',
    openings: [['door', SOUTH, 13.2], ['barred', SOUTH, 18.6]],
    windows: [[SOUTH, 13.4, 16, 18.6], [WEST, -10.4, -7.8, -5.2]],
  },
  {
    id: 'south-west', minX: -20, maxX: -12, minZ: 3, maxZ: 13, h: 6.9, wall: 'plaster', tint: '#cbd6d2',
    openings: [['door', NORTH, -15.4]],
    windows: [[NORTH, -18, -15.4, -13.2], [EAST, 5, 8]],
  },
  {
    id: 'south-east', minX: -8, maxX: 20, minZ: 3, maxZ: 13, h: 9.8, wall: 'brick', tint: '#b8aaa2',
    openings: [['door', NORTH, -6.6], ['barred', NORTH, -1.4], ['shutter', NORTH, 5], ['door', NORTH, 11.6], ['door', WEST, 8.4]],
    windows: [[NORTH, -6.4, -3.8, -1.4, 1.4, 4, 6.4, 9, 11.6, 14.4, 17.4], [WEST, 5.4, 8.4]],
  },
];

const LAYOUT = {
  width: 40,
  minZ: -13,
  maxZ: 11,
  road: { minZ: -3, maxZ: 3 },
  buildings: BUILDINGS,
  // [kind, building, side, position], with a kind from FIXTURES in alley.js
  fixtures: [
    ['fire-escape', 'north-west', SOUTH, -10],
    ['fire-escape', 'south-east', NORTH, 10.3],
    ['pipe', 'north-west', SOUTH, -1.9],
    ['pipe', 'north-west', SOUTH, -14],
    ['pipe', 'north-east', WEST, -11],
    ['pipe', 'south-west', NORTH, -12.4],
    ['pipe', 'south-east', NORTH, 7.1],
    ['pipe', 'south-east', NORTH, 12.8],
  ],
  // Across the alley. Those with laundry have clothes on them.
  lines: [
    { x: -5.6, y: 6, minZ: -3, maxZ: 3, laundry: true },
    { x: -1.3, y: 6.3, minZ: -3, maxZ: 3, laundry: true },
    { x: 15.2, y: 6.2, minZ: -3, maxZ: 3, laundry: true },
    { x: -16.8, y: 6.3, minZ: -3, maxZ: 3 },
    { x: 0.9, y: 8.4, minZ: -3, maxZ: 3 },
  ],
  // [kind, x, z], with a kind from PROPS in alley.js
  props: [
    ['crate', -12.9, -2.45], ['small-crate', -12, -2.6],
    ['pallets', -1.5, 2.5], ['drum', -0.55, 2.65],
    ['air-conditioner', 8.1, -12.7],
    ['small-crate', 19.3, -2.55],
    ['drum', -8.35, 10.35],
  ],
  walls: [
    { x: 20.25, z: 0, length: 6.5, turned: true },
    { x: -10, z: 11.25, length: 4.5 },
  ],
  gates: [{ x: -20.1, z: 0, length: 6, turned: true }],
  // [picture, x, z, width, depth, turn], with a picture from DECALS in streetTextures.js
  decals: [
    ['manhole', -8.6, 0.1, 0.8, 0.8], ['manhole', 10.9, 0.2, 0.8, 0.8, 1],
    ['drain', -15, 0, 0.8, 0.4], ['drain', 3.1, 0, 0.8, 0.4], ['drain', 7.4, -9.2, 0.8, 0.4],
    ['patch', 0.9, 1, 2.2, 1.8], ['patch', 15.7, -0.4, 1.7, 1.5, Math.PI],
    ['crack', -17.6, -1.2, 4.2, 1.6, 0.2], ['crack', 6.5, 1, 4.5, 1.7, 2.9],
  ],
};

export const backAlley = {
  id: 'back-alley',
  name: 'Back alley',
  about: 'Nobody looks here, and it shows. Watch out for the caked mud.',
  starsToOpen: 2,
  spawn: { x: -18.8, z: -0.4, lookAt: [-6, 1.5, 0.2] },
  // High enough to shine into the alley.
  surroundings: { sun: { color: '#fff0d2', intensity: 2.6, position: [-10, 26, 9] } },
  layout: LAYOUT,

  stains: [
    { kind: 'grime', at: [-15.9, 1.7, -3], facing: SOUTH, size: 2.4 },
    { kind: 'grime', at: [-4, 1.7, -3], facing: SOUTH, size: 2.5 },
    { kind: 'grime', at: [12, 1.7, -5.6], facing: WEST, size: 2.4 },
    { kind: 'grime', at: [-12, 1.7, 7], facing: EAST, size: 2.4 },
    { kind: 'grime', at: [1.6, 1.7, 3], facing: NORTH, size: 2.4 },
    { kind: 'grime', at: [14.6, 1.7, 3], facing: NORTH, size: 2.6 },
    { kind: 'dirt', at: [-16.8, 0, 1.3], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [-10, 0, 8.8], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [4.5, 0, -9.9], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [9.4, 0, -1.4], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-11.6, 0, 0.5], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-1.4, 0, -0.9], facing: UP, size: 2.4 },
    { kind: 'spill', at: [9.6, 0, -8.6], facing: UP, size: 2.2 },
    { kind: 'spill', at: [18, 0, 0.8], facing: UP, size: 2.2 },
    { kind: 'mud', at: [-6.2, 0, 0.9], facing: UP, size: 2.4 },
    { kind: 'mud', at: [6.6, 0, -5.2], facing: UP, size: 2.4 },
    { kind: 'mud', at: [13.4, 0, 0.7], facing: UP, size: 2.4 },
  ],

  litter: [
    ['can', -18.2, -1.9, 0.6], ['paper', -14.8, 2.3, 1], ['cup', -15.4, -1.6, 2],
    ['bottle', -13.3, -0.9, 1.2], ['bag', -10.9, -2.3, 0.5], ['pizza', -9.4, 2.2, 0.4],
    ['can', -11.2, 5.2, 2.4], ['paper', -8.6, 7, 3], ['bag', -10.9, 10.4, 0],
    ['cup', -8.2, -1.5, 0.9], ['bottle', -4.2, 2.2, 2.6], ['pizza', -4, -2.1, 2.7],
    ['can', 0.5, -2.3, 1.7], ['paper', 0.9, 1.9, 0.2], ['bag', 2.8, -7.3, 1],
    ['bottle', 7.5, -11.3, 0.3], ['cup', 11.3, -7.2, 1.4], ['can', 4.2, 1.6, 2.1],
    ['pizza', 8, 1.7, 1.9], ['paper', 11.2, -3.6, 1.1], ['cup', 15.6, -2.2, 0.3],
    ['bottle', 16.2, 2.3, 2],
  ],

  bins: [
    { kind: 'litter', x: -13.4, z: 2.55, turn: Math.PI },
    { kind: 'litter', x: 12.6, z: 2.55, turn: Math.PI },
    { kind: 'dumpster', x: 10.4, z: -12.2, turn: 0 },
    { kind: 'wheelie', x: -11.5, z: 10.45, turn: Math.PI },
    { kind: 'wheelie', x: -9.9, z: 10.45, turn: Math.PI },
  ],

  dropOffs: [
    { x: 10.3, z: -11.9, w: 3.2, d: 2.2, sign: { x: 8.85, z: -12.7, turn: 0 } },
  ],

  extraSpots: {
    wall: [
      { at: [-10, 1.6, -3], facing: SOUTH, size: 2.3 },
      { at: [0.2, 1.6, -3], facing: SOUTH, size: 2.2 },
      { at: [2, 1.7, -5.2], facing: EAST, size: 2.4 },
      { at: [2, 1.6, -10.4], facing: EAST, size: 2.2 },
      { at: [12, 1.6, -8.9], facing: WEST, size: 2.2 },
      { at: [16, 1.7, -3], facing: SOUTH, size: 2.4 },
      { at: [-18, 1.7, 3], facing: NORTH, size: 2.4 },
      { at: [-8, 1.6, 5.6], facing: WEST, size: 2.3 },
      { at: [-4, 1.7, 3], facing: NORTH, size: 2.4 },
      { at: [9.1, 1.6, 3], facing: NORTH, size: 2.2 },
      { at: [18, 1.7, 3], facing: NORTH, size: 2.4 },
    ],
    ground: [
      { at: [-13.8, 0, 0.7], facing: UP, size: 2 },
      { at: [-9.6, 0, -0.8], facing: UP, size: 2 },
      { at: [-10, 0, 5], facing: UP, size: 2.2 },
      { at: [-3.5, 0, 0.6], facing: UP, size: 2 },
      { at: [2.2, 0, -1.2], facing: UP, size: 2.2 },
      { at: [5.4, 0, -0.8], facing: UP, size: 2.2 },
      { at: [6.6, 0, 1.3], facing: UP, size: 2 },
      { at: [9.4, 0, -4.4], facing: UP, size: 2.2 },
      { at: [15.9, 0, -0.7], facing: UP, size: 2 },
    ],
    litter: [
      [-19, 2.4, 0.3], [-14.6, -2.3, 1.8], [-8.4, 3.6, 2.9], [-7.7, -2.2, 0.8],
      [-2.2, 1.4, 1.5], [3.2, 2.4, 0.1], [2.8, -3.4, 2.2], [6.8, -7.4, 1.3],
      [11.4, -10.2, 0.7], [11.2, 1.9, 2.5], [18.3, -1.6, 1.6], [12.2, -1.6, 0.4],
    ],
  },

  build: ({ scene, boxes, solids }) => addAlley({ scene, boxes, solids, layout: LAYOUT }),
};

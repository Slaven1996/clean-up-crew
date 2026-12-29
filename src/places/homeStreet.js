// The first place: a street with four houses and a wall around the block.
import { addHouses } from '../houses.js';
import { addStreet } from '../street.js';
import { EAST, NORTH, SOUTH, UP, WEST } from './facing.js';

const HALF_WIDTH = 20;
const HALF_DEPTH = 18;

// `door` and `windows` are distances along the front from the middle of the house, in
// the direction of x. They leave room for the stains, which test/houses.test.js checks.
const HOUSES = [
  { x: -10, z: -12, w: 9, d: 8, h: 5, wall: 'brick', tint: '#ffffff', roof: '#a3abb8', paint: '#2f5a68', door: -0.6, windows: [-3.1, 3.5], chimney: 2.6 },
  { x: 8, z: -12, w: 10, d: 8, h: 4.4, wall: 'plaster', tint: '#f3e6c8', roof: '#d98a68', paint: '#4d6b4a', door: 0.6, windows: [-3.8, 3.2], chimney: -3 },
  { x: -8, z: 12, w: 10, d: 8, h: 4.4, wall: 'plaster', tint: '#dfe5df', roof: '#b58876', paint: '#8c3a30', door: 0.6, windows: [-3.8, 3.2], chimney: 3 },
  { x: 10, z: 12, w: 9, d: 8, h: 5, wall: 'brick', tint: '#eed9cd', roof: '#979da6', paint: '#3a4560', door: 0, windows: [-2.9, 2.9], chimney: -2.6 },
];

export const homeStreet = {
  id: 'home-street',
  name: 'Home street',
  about: 'Four houses that nobody has cleaned in years.',
  starsToOpen: 0,
  spawn: { x: -15, z: 1.5, lookAt: [2, 1.6, -4] },
  houses: HOUSES,

  stains: [
    { kind: 'grime', at: [-8.3, 1.7, -8], facing: SOUTH, size: 2.4 },
    { kind: 'grime', at: [-5.5, 1.8, -11], facing: EAST, size: 2.8 },
    { kind: 'grime', at: [6.4, 1.6, -8], facing: SOUTH, size: 2.4 },
    { kind: 'grime', at: [-9.5, 1.7, 8], facing: NORTH, size: 2.4 },
    { kind: 'grime', at: [5.5, 1.9, 11], facing: WEST, size: 2.8 },
    { kind: 'dirt', at: [-8.5, 0, 1.8], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [9, 0, -5.8], facing: UP, size: 2 },
    { kind: 'dirt', at: [0.5, 0, 9.5], facing: UP, size: 2.4 },
    { kind: 'dirt', at: [14, 0, 2], facing: UP, size: 2.4 },
    { kind: 'spill', at: [-1.5, 0, -1.8], facing: UP, size: 2.4 },
    { kind: 'spill', at: [-1.2, 0, -11.2], facing: UP, size: 2.2 },
    { kind: 'spill', at: [7.5, 0, 5.8], facing: UP, size: 2 },
    { kind: 'grease', at: [3, 1.6, -11], facing: WEST, size: 2.2 },
    { kind: 'grease', at: [-3, 1.6, 11], facing: EAST, size: 2.2 },
  ],

  litter: [
    ['can', -12.5, 0.3, 0.6], ['paper', -11.4, 3.2, 1], ['cup', -13.6, -5.4, 2],
    ['pizza', -4.8, 5.3, 0.4], ['bottle', -5.2, -0.6, 1.2], ['can', -2.6, -6.6, 2.4],
    ['bag', -4.6, -13.2, 0], ['paper', 1.7, -9.4, 3], ['cup', 1.2, 2.9, 0.9],
    ['bottle', 3.2, -5.6, 2.6], ['can', 5.4, -2.4, 1.7], ['pizza', 11.6, -5.9, 2.7],
    ['paper', 10.4, 1.3, 0.2], ['cup', 15.8, 5.4, 1.4], ['bag', 16.6, 9.5, 1],
    ['bottle', 3.6, 8.6, 0.3], ['can', -1.4, 11.8, 2.1], ['paper', 3.8, 13.4, 1.9],
  ],

  // Extra stains keep clear of each other, of the ones above and of the curbs.
  extraSpots: {
    wall: [
      { at: [-14.5, 1.7, -9.7], facing: WEST, size: 2.4 },
      { at: [-14.5, 1.6, -12.2], facing: WEST, size: 2 },
      { at: [-12.4, 1.7, -16], facing: NORTH, size: 2.2 },
      { at: [13, 1.6, -9.7], facing: EAST, size: 2.4 },
      { at: [13, 1.5, -12.2], facing: EAST, size: 2 },
      { at: [10.6, 1.6, -16], facing: NORTH, size: 2.2 },
      { at: [-13, 1.6, 9.7], facing: WEST, size: 2.4 },
      { at: [-13, 1.5, 12.2], facing: WEST, size: 2 },
      { at: [-5.4, 1.6, 16], facing: SOUTH, size: 2.2 },
      { at: [14.5, 1.7, 9.7], facing: EAST, size: 2.4 },
      { at: [14.5, 1.6, 12.2], facing: EAST, size: 2 },
      { at: [7.6, 1.7, 16], facing: SOUTH, size: 2.2 },
      // On the wall around the block, between its posts.
      { at: [-19.75, 1.5, 0], facing: EAST, size: 2.4 },
      { at: [19.75, 1.5, 0], facing: WEST, size: 2.4 },
      { at: [-19.75, 1.4, 8], facing: EAST, size: 2.2 },
      { at: [19.75, 1.4, -8], facing: WEST, size: 2.2 },
    ],
    ground: [
      { at: [-17.6, 0, 1.7], facing: UP, size: 2.2 },
      { at: [-12.4, 0, -2.2], facing: UP, size: 2 },
      { at: [-4.7, 0, 2.4], facing: UP, size: 2 },
      { at: [3.4, 0, 0.3], facing: UP, size: 2.4 },
      { at: [7, 0, -2.2], facing: UP, size: 2 },
      { at: [17.4, 0, -1.9], facing: UP, size: 2.2 },
      { at: [-16.4, 0, -6], facing: UP, size: 2.2 },
      { at: [-11.5, 0, 5.9], facing: UP, size: 2 },
      { at: [1.4, 0, 6.2], facing: UP, size: 2 },
      { at: [16.8, 0, -6.2], facing: UP, size: 2.2 },
      { at: [-17.2, 0, -12], facing: UP, size: 2.4 },
      { at: [16.6, 0, -13], facing: UP, size: 2.4 },
      { at: [-16.6, 0, 12.6], facing: UP, size: 2.4 },
      { at: [17.4, 0, 12.8], facing: UP, size: 2.2 },
      { at: [1.4, 0, -7.2], facing: UP, size: 1.8 },
      { at: [2.6, 0, 11.9], facing: UP, size: 2 },
    ],
    litter: [
      [-18.4, -3.1, 0.5], [-15.4, -14.6, 2.2], [-18.2, -9.2, 1.1], [-9.6, -2.9, 0.8],
      [-7.2, -17, 1.9], [6.6, -17, 0.4], [18.6, -10.6, 2.9], [13.2, -1.2, 1.5],
      [18.4, 2.4, 0.1], [12.4, 5.6, 2.3], [15.8, 15.6, 1.2], [-15, 6.4, 0.6],
      [-18.6, 15.2, 2.8], [-9.4, 17, 1.7],
    ],
  },

  bins: [
    { kind: 'litter', x: -4.6, z: -4.9, turn: 0 },
    { kind: 'litter', x: 5.6, z: 4.9, turn: Math.PI },
    { kind: 'litter', x: 13.5, z: -4.9, turn: 0 },
    { kind: 'dumpster', x: -1.2, z: -14, turn: 0 },
    { kind: 'wheelie', x: -2.1, z: 15.8, turn: Math.PI },
    { kind: 'wheelie', x: -1.2, z: 15.8, turn: Math.PI },
  ],

  dropOffs: [
    { x: -1.2, z: -13.8, w: 3.4, d: 2.6, sign: { x: 0.35, z: -14.3, turn: 0 } },
    { x: -1.65, z: 15.6, w: 2.4, d: 1.9, sign: { x: -2.75, z: 16, turn: Math.PI } },
  ],

  build({ scene, boxes, solids }) {
    addHouses({ scene, boxes, solids, houses: HOUSES });
    addStreet({ scene, boxes, solids, halfWidth: HALF_WIDTH, halfDepth: HALF_DEPTH });
  },
};

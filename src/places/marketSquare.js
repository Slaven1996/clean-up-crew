// The third place: a market square with stalls around a fountain, town houses on two sides,
// an open market hall in the east and a yard with a dumpster in the south-west corner.
import { addHouses } from '../houses.js';
import { addMarket } from '../market.js';
import { EAST, NORTH, SOUTH, UP, WEST } from './facing.js';

const HALF_WIDTH = 20;
const HALF_DEPTH = 18;

// `door` and `windows` work as in homeStreet.js. The blank stretch beside each door is
// where wall stains go. `sign` is one of SIGNS in marketTextures.js.
const HOUSES = [
  { x: -15, z: -14.5, w: 9.5, d: 7, h: 5.4, wall: 'plaster', tint: '#f0cf98', roof: '#c97a58', paint: '#5a3a28', door: 0.8, windows: [-3.4, 3.4], chimney: 2.6, sign: 'bakery' },
  { x: -5, z: -14.5, w: 9.5, d: 7, h: 6.2, wall: 'brick', tint: '#f2ddd0', roof: '#8d949e', paint: '#23443b', door: -0.8, windows: [-3.4, 3.4], chimney: -3, sign: 'cafe' },
  { x: 5, z: -14.5, w: 9.5, d: 7, h: 5.2, wall: 'plaster', tint: '#cfdfe2', roof: '#b58876', paint: '#5b3557', door: 0.8, windows: [-3.4, 3.4], chimney: 3, sign: 'flowers' },
  { x: 15, z: -14.5, w: 9.5, d: 7, h: 5.8, wall: 'brick', tint: '#ffffff', roof: '#a3abb8', paint: '#3a4560', door: -0.8, windows: [-3.4, 3.4], chimney: -2.4 },
  { x: -5, z: 14.5, w: 9.5, d: 7, h: 5.8, wall: 'plaster', tint: '#eec3b0', roof: '#a5705c', paint: '#2f5a68', door: 0.8, windows: [-3.4, 3.4], chimney: 2.8 },
  { x: 5, z: 14.5, w: 9.5, d: 7, h: 5.2, wall: 'brick', tint: '#eed9cd', roof: '#979da6', paint: '#1f3550', door: -0.8, windows: [-3.4, 3.4], chimney: 2.2, sign: 'books' },
  { x: 15, z: 14.5, w: 9.5, d: 7, h: 6, wall: 'plaster', tint: '#dfe6c6', roof: '#c08a66', paint: '#7a3b2a', door: -0.8, windows: [-3.4, 3.4], chimney: -2.8 },
];

const TO_NORTH = Math.PI;
const TO_WEST = -Math.PI / 2;
const TO_EAST = Math.PI / 2;

// What stands on the square, with a kind from FURNITURE in market.js. Things face south
// (+z) unless they have a `turn`. test/market.test.js checks that none stands on a stain, or
// on litter.
const FURNITURE = [
  { kind: 'fountain', x: 0, z: 0 },

  { kind: 'stall', x: -10.5, z: -6.6, goods: 'fruit', colors: ['#c8432f', '#f4ecd8'] },
  { kind: 'stall', x: -5, z: -6.6, goods: 'honey', colors: ['#e2a02c', '#f4ecd8'] },
  { kind: 'stall', x: 5.4, z: -6.6, goods: 'vegetables', colors: ['#3f7f4c', '#f4ecd8'] },
  { kind: 'stall', x: -9.5, z: 6.6, turn: TO_NORTH, goods: 'flowers', colors: ['#c9628a', '#f4ecd8'] },
  { kind: 'stall', x: -3.6, z: 6.6, turn: TO_NORTH, goods: 'bread', colors: ['#2f6f86', '#f4ecd8'] },
  { kind: 'stall', x: 5.2, z: 6.6, turn: TO_NORTH, goods: 'fruit', colors: ['#d9762b', '#f4ecd8'] },
  { kind: 'stall', x: 16.4, z: 0, turn: TO_WEST, goods: 'vegetables' },

  { kind: 'cafe', x: 7.4, z: -2.3, turn: TO_EAST, colors: ['#23443b', '#efe6cf'] },
  { kind: 'cafe', x: 7.4, z: 2.4, turn: TO_EAST, colors: ['#23443b', '#efe6cf'] },
  { kind: 'bench', x: 0, z: -4.9 },
  { kind: 'bench', x: 0, z: 4.9, turn: TO_NORTH },
  { kind: 'bench', x: -19, z: -4, turn: TO_EAST },
  { kind: 'posters', x: -12.4, z: -1.6 },
  { kind: 'tree', x: -17.8, z: -7.9 },
  { kind: 'tree', x: -17.8, z: 7.7 },
  { kind: 'tree', x: 9.4, z: -8 },
  { kind: 'tree', x: 9.4, z: 8 },

  { kind: 'barrel', x: 12.7, z: 5 },
  { kind: 'barrel', x: 13.4, z: 5.1 },
  { kind: 'crate', x: 17, z: -5, size: 0.9 },
  { kind: 'crate', x: 16, z: -5.1, size: 0.7, tint: '#f2e4cf' },
  { kind: 'crate', x: -10.5, z: 12.4, size: 0.9 },
  { kind: 'crate', x: -10.6, z: 11.5, size: 0.7, tint: '#f2e4cf' },
];

const HALL = {
  x: 15, z: 0, w: 7, d: 10,
  columns: [-3.4, 3.4].flatMap((x) => [-5, -1.7, 1.7, 5].map((z) => [x, z])),
};

export const marketSquare = {
  id: 'market-square',
  name: 'Market square',
  about: 'The stalls sell honey and syrup. Most of it ended up on the ground.',
  starsToOpen: 5,
  spawn: { x: -17.6, z: 1.6, lookAt: [0, 2, 0.8] },
  houses: HOUSES,
  furniture: FURNITURE,
  hall: HALL,

  stains: [
    { kind: 'grime', at: [-16.33, 1.6, -11], facing: SOUTH, size: 2.4 },
    { kind: 'grime', at: [3.67, 1.6, -11], facing: SOUTH, size: 2.4 },
    { kind: 'grime', at: [6.33, 1.6, 11], facing: NORTH, size: 2.4 },
    { kind: 'grime', at: [-9.75, 1.7, 14.4], facing: WEST, size: 2.6 },
    { kind: 'grime', at: [-19.75, 1.6, 0], facing: EAST, size: 2.4 },
    { kind: 'grime', at: [19.75, 1.6, -4], facing: WEST, size: 2.4 },
    { kind: 'dirt', at: [-16.4, 0, -4.6], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [-14.4, 0, 6.8], facing: UP, size: 2.4 },
    { kind: 'dirt', at: [-14, 0, 12.6], facing: UP, size: 2.4 },
    { kind: 'dirt', at: [0.8, 0, 8.4], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [12.6, 0, -8.4], facing: UP, size: 2.4 },
    { kind: 'spill', at: [0.2, 0, -7.6], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-10, 0, -3.4], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-5.6, 0, 2.4], facing: UP, size: 2.4 },
    { kind: 'spill', at: [4.6, 0, 3.6], facing: UP, size: 2 },
    { kind: 'spill', at: [13.8, 0, 3], facing: UP, size: 2.2 },
    { kind: 'syrup', at: [-5.2, 0, -3.8], facing: UP, size: 2.4 }, // in front of the honey stall
    { kind: 'syrup', at: [7.4, 0, 0.05], facing: UP, size: 2 }, // between the café tables
    { kind: 'syrup', at: [13.4, 0, -1.6], facing: UP, size: 2.2 }, // in the hall
  ],

  litter: [
    ['cup', -13.6, 3.4, 0.6], ['paper', -11.6, 0.4, 1], ['can', -17.6, 3.2, 2],
    ['pizza', -8, 0.4, 0.4], ['bottle', -7.6, -4.4, 1.2], ['paper', -13.4, -8.4, 2.4],
    ['can', -8.6, -9.9, 0.3], ['cup', -2.6, -9.6, 1.9], ['bag', -0.6, -10.3, 0],
    ['bottle', 7.6, -9.7, 2.6], ['paper', 2.9, -4.6, 1.7], ['can', 4.4, -1.6, 0.8],
    ['cup', 8.9, -0.9, 0.2], ['pizza', 9.6, 4.3, 2.7], ['bottle', 2.4, 6.3, 1.4],
    ['paper', -6.5, 5, 3], ['can', -11.9, 4.6, 0.9], ['cup', -6.4, 9.6, 2.1],
    ['bag', 3, 10.2, 1], ['bottle', 12.4, 9.7, 0.3], ['paper', 17.4, 7.6, 1.9],
    ['pizza', 15.6, 3.4, 1.1], ['can', 18.3, -7.2, 2.2], ['paper', 11.9, -4.2, 0.5],
    ['bag', -17.8, 11, 2.4], ['bottle', -11.6, 15.2, 1.6],
  ],

  bins: [
    { kind: 'litter', x: 2.7, z: -5.7, turn: 0 },
    { kind: 'litter', x: -1.4, z: 6.6, turn: Math.PI },
    { kind: 'litter', x: 10.7, z: 1.7, turn: -Math.PI / 2 },
    { kind: 'litter', x: -12.2, z: -9.6, turn: 0 },
    { kind: 'dumpster', x: -17.6, z: 16.6, turn: Math.PI },
    { kind: 'wheelie', x: -12.2, z: 17, turn: Math.PI },
    { kind: 'wheelie', x: -11.3, z: 17, turn: Math.PI },
  ],

  dropOffs: [
    { x: -17.6, z: 16.4, w: 3.4, d: 2.6, sign: { x: -15.9, z: 17.2, turn: Math.PI } },
  ],

  // Random jobs also use every spot above, so none of these overlap them.
  extraSpots: {
    wall: [
      { at: [-3.67, 1.6, -11], facing: SOUTH, size: 2.4 },
      { at: [16.33, 1.6, -11], facing: SOUTH, size: 2.4 },
      { at: [-6.33, 1.6, 11], facing: NORTH, size: 2.4 },
      { at: [16.33, 1.6, 11], facing: NORTH, size: 2.4 },
      { at: [-19.75, 1.6, 4], facing: EAST, size: 2.4 },
      { at: [-19.75, 1.6, 12], facing: EAST, size: 2.2 },
      { at: [19.75, 1.6, 4], facing: WEST, size: 2.4 },
      { at: [-14, 1.6, 17.75], facing: NORTH, size: 2.2 },
    ],
    ground: [
      { at: [-8.6, 0, 2.4], facing: UP, size: 2 },
      { at: [-15.4, 0, 0.2], facing: UP, size: 2 },
      { at: [-14.4, 0, -6.2], facing: UP, size: 2 },
      { at: [-6, 0, -9.3], facing: UP, size: 2 },
      { at: [4.2, 0, -9.3], facing: UP, size: 2 },
      { at: [4.4, 0, -3.6], facing: UP, size: 1.8 },
      { at: [16.4, 0, -8.3], facing: UP, size: 2.2 },
      { at: [15, 0, 8.4], facing: UP, size: 2.4 },
      { at: [-3.4, 0, 9.4], facing: UP, size: 2.2 },
      { at: [6.4, 0, 9.4], facing: UP, size: 2 },
      { at: [-9.4, 0, 9.3], facing: UP, size: 2 },
      { at: [-14.6, 0, 15.6], facing: UP, size: 1.8 },
    ],
    litter: [
      [-18.6, 2, 0.4], [-11.4, 2.4, 1.3], [-7.2, 4.2, 2.2], [-3.6, -4.6, 0.7], [3.6, 1.4, 2.8],
      [5.9, -4.4, 1.6], [10.2, -6, 0.1], [18.9, 0.9, 2.5], [12.2, 7.2, 1.1], [18.8, 9.8, 0.8],
      [-0.6, 10.2, 1.8], [-16.8, 5.2, 3], [-18.6, 14.4, 0.5], [-10.4, -9.6, 2],
    ],
  },

  build({ scene, boxes, solids }) {
    addHouses({ scene, boxes, solids, houses: HOUSES });
    addMarket({
      scene, boxes, solids,
      halfWidth: HALF_WIDTH,
      halfDepth: HALF_DEPTH,
      houses: HOUSES,
      furniture: FURNITURE,
      hall: HALL,
      lamps: [[-13, -9.6], [1.6, -9.7], [-12.4, 9.7], [10.6, 9.9]],
      flags: [
        [[-9.9, 4.2, -11], [-9.9, 4.2, 11]],
        [[0, 4, -11], [0, 4, 11]],
      ],
      paving: [
        { x: 0, z: 0, w: 8, d: 8 },
        { x: 0, z: -10.25, w: 40, d: 1.5 },
        { x: 5, z: 10.25, w: 30, d: 1.5 },
        { x: 15, z: 0, w: 8, d: 11 },
      ],
    });
  },
};

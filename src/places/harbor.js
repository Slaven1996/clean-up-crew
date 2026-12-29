// The last place: a dock with a cargo ship, a crane and containers, open to the sea.
import { Docks } from '../docks.js';
import { addHouses } from '../houses.js';
import { addSea } from '../sea.js';
import { EAST, NORTH, SOUTH, UP, WEST } from './facing.js';

const HAZE = '#b9d3de';
const COAST = -8; // the quay's edge: north of it is water
const QUAY = { coast: COAST, south: 18, halfWidth: 20, yard: -0.8 };
const PIER = { x: 11, width: 3.5, from: COAST, to: -22 };
const SHIP = { x: -7, side: COAST - 0.7, length: 21, color: '#2f5673', name: 'MARIGOLD' };

// The dock office, in the form that src/places/homeStreet.js describes.
const HOUSES = [
  { x: -14, z: 13.5, w: 9, d: 8, h: 4.6, wall: 'brick', tint: '#f0ded2', roof: '#8f979f', paint: '#2d5d73', door: -0.6, windows: [-3.1, 3.5], chimney: 2.6 },
];

// `level` 1 stands on top of another container.
const CONTAINERS = [
  { x: 17.9, z: -2.6, along: 'z', color: '#2f6f8f' },
  { x: 17.9, z: -2.3, along: 'z', level: 1, color: '#c8713a', label: 'NORDLINE' },
  { x: 17.9, z: 4.2, along: 'z', color: '#a8483a' },
  { x: -1.5, z: 4.4, along: 'x', color: '#3f7a5c' },
  { x: -1.3, z: 4.4, along: 'x', level: 1, color: '#d3cfc2', label: 'BLUE WHALE' },
  { x: 8.5, z: 5.6, along: 'x', color: '#c99a35' },
  { x: -17.9, z: 2, along: 'z', color: '#7d8a92' },
];

export const harbor = {
  id: 'harbor',
  name: 'Harbor',
  about: 'Salt, rust and a ship that has seen better days.',
  starsToOpen: 11,
  spawn: { x: -14.5, z: 5.6, lookAt: [1, 2.4, -9] },
  // The city stops a metre short of the water, where the coast's stones begin.
  surroundings: { coast: COAST + 1, haze: { color: HAZE, from: 60, to: 340 } },
  houses: HOUSES,

  stains: [
    { kind: 'rust', at: [-13.6, 1.05, SHIP.side], facing: SOUTH, size: 2.1 },
    { kind: 'rust', at: [-8.1, 1.05, SHIP.side], facing: SOUTH, size: 2 },
    { kind: 'rust', at: [16.68, 1.3, 2.8], facing: WEST, size: 2.2 },
    { kind: 'rust', at: [-2.9, 1.3, 3.18], facing: NORTH, size: 2.2 },
    { kind: 'rust', at: [7.1, 1.9, 10.75], facing: NORTH, size: 2.6 },
    { kind: 'grime', at: [-10.9, 1.15, SHIP.side], facing: SOUTH, size: 1.9 },
    { kind: 'grime', at: [-16.68, 1.3, 0.5], facing: EAST, size: 2.2 },
    { kind: 'grime', at: [16.68, 1.3, -4], facing: WEST, size: 2.2 },
    { kind: 'grime', at: [0.1, 1.3, 5.62], facing: SOUTH, size: 2.2 },
    { kind: 'grime', at: [10, 1.3, 4.38], facing: NORTH, size: 2.2 },
    { kind: 'grime', at: [3.1, 1.7, 10.75], facing: NORTH, size: 2.4 },
    { kind: 'grime', at: [-0.9, 1.8, 10.75], facing: NORTH, size: 2.4 },
    { kind: 'grime', at: [-12.3, 1.7, 9.5], facing: NORTH, size: 2.4 },
    { kind: 'grime', at: [-9.5, 1.8, 12.5], facing: EAST, size: 2.6 },
    { kind: 'grime', at: [-5.5, 1.7, 13.4], facing: WEST, size: 2.4 },
    { kind: 'dirt', at: [-12.5, 0, -3.6], facing: UP, size: 2.4 },
    { kind: 'dirt', at: [5.6, 0, 1.2], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [11, 0, -12], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [14.2, 0, 4.6], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [-7.2, 0, 11.6], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [15, 0, 11.4], facing: UP, size: 2.4 },
    { kind: 'dirt', at: [-11.5, 0, 6.4], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-4.2, 0, -4.4], facing: UP, size: 2.4 },
    { kind: 'spill', at: [11, 0, -19], facing: UP, size: 2.2 },
    { kind: 'spill', at: [9.5, 0, -4.5], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-0.6, 0, 8.3], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-6.8, 0, 3], facing: UP, size: 2.2 },
  ],

  litter: [
    ['can', -16.2, -5.4, 0.4], ['bottle', -14.6, -6.6, 1.9], ['paper', -10.2, -6, 0.7],
    ['cup', -8.4, -2, 2.2], ['pizza', -6.4, -6.4, 0.5], ['can', -2.9, -1.2, 2.8],
    ['bag', -19, 6.4, 0.6], ['paper', -15.3, 2.8, 1.4], ['bottle', -12.6, 1.2, 2.5],
    ['cup', -9.3, 7.8, 0.2], ['can', -16.4, 8.4, 1.1], ['bag', -19, 15.8, 2],
    ['paper', -18.9, 11.6, 0.9], ['pizza', -6.5, 15.2, 2.6], ['bottle', -3.4, 9.6, 0.3],
    ['cup', -3.2, 6.6, 1.7], ['can', 2.6, 6.8, 2.1], ['paper', 5.6, 9.4, 1.2],
    ['bag', 12.6, 7.6, 0.4], ['bottle', 12.3, 3.1, 2.9], ['can', 3.8, 3.4, 0.8],
    ['pizza', 0.6, 0.6, 1.5], ['paper', 5.1, -3.4, 2.4], ['cup', 7.4, -1.4, 0.6],
    ['can', 14.9, -6.2, 1.3], ['bottle', 15.4, 0.8, 0.1], ['paper', 12.4, -2.8, 2],
    ['cup', 10.1, -9.6, 1.6], ['bottle', 12, -15.4, 0.8], ['can', 10, -16.6, 2.7],
    ['paper', 12.1, -20.9, 0.3], ['bag', 18.4, 9, 1.8], ['cup', 13, 14.2, 2.3],
    ['can', 18.6, 13.4, 0.5],
  ],

  bins: [
    { kind: 'litter', x: -8.9, z: 0.4, turn: 0 },
    { kind: 'litter', x: 14, z: -1.2, turn: 0 },
    { kind: 'litter', x: 9.8, z: -21.4, turn: 0 },
    { kind: 'dumpster', x: 15.8, z: 16.6, turn: Math.PI },
    { kind: 'wheelie', x: -7.7, z: 17.1, turn: Math.PI },
    { kind: 'wheelie', x: -6.8, z: 17.1, turn: Math.PI },
  ],

  dropOffs: [
    { x: 15.8, z: 16.3, w: 3.4, d: 2.6, sign: { x: 14.2, z: 16.9, turn: Math.PI } },
    { x: -7.25, z: 16.8, w: 2.4, d: 1.9, sign: { x: -8.4, z: 17.3, turn: Math.PI } },
  ],

  extraSpots: {
    wall: [
      { at: [-16.68, 1.3, 3.5], facing: EAST, size: 2.2 },
      { at: [16.68, 1.3, -1.1], facing: WEST, size: 2.2 },
      { at: [16.68, 1.3, 5.6], facing: WEST, size: 2.2 },
      { at: [0.1, 1.3, 3.18], facing: NORTH, size: 2.2 },
      { at: [-2.9, 1.3, 5.62], facing: SOUTH, size: 2.2 },
      { at: [7, 1.3, 4.38], facing: NORTH, size: 2.2 },
      { at: [7, 1.3, 6.82], facing: SOUTH, size: 2.2 },
      { at: [10, 1.3, 6.82], facing: SOUTH, size: 2.2 },
      { at: [10.3, 1.7, 10.75], facing: NORTH, size: 2.1 },
      { at: [11.5, 1.7, 14.6], facing: EAST, size: 2.4 },
      { at: [-19.75, 1.6, 7.6], facing: EAST, size: 2.4 },
      { at: [19.75, 1.6, 9.4], facing: WEST, size: 2.4 },
      { at: [19.75, 1.6, 13], facing: WEST, size: 2.4 },
    ],
    ground: [
      { at: [-16, 0, -4.2], facing: UP, size: 2.2 },
      { at: [-8.6, 0, -4.8], facing: UP, size: 2.2 },
      { at: [-14, 0, 0.6], facing: UP, size: 2.2 },
      { at: [-15.4, 0, 7.4], facing: UP, size: 2.2 },
      { at: [-7.2, 0, 7.4], facing: UP, size: 2.2 },
      { at: [-1.6, 0, 0.8], facing: UP, size: 2.2 },
      { at: [0.5, 0, -4.4], facing: UP, size: 2.2 },
      { at: [6.2, 0, -4.8], facing: UP, size: 2.2 },
      { at: [13.6, 0, 1.6], facing: UP, size: 2.2 },
      { at: [14.2, 0, 8.2], facing: UP, size: 2.2 },
      { at: [11, 0, -15.5], facing: UP, size: 2.2 },
      { at: [-7.2, 0, 14.6], facing: UP, size: 2.2 },
    ],
    litter: [
      [-18.8, -6.6, 0.3], [-11.4, -1.4, 1.2], [-6.2, -2.6, 2.4], [-0.4, -7, 0.8], [6.2, -7, 1.9],
      [-10.4, 3.8, 0.5], [-5.6, 6, 2.7], [3.2, 1.4, 1.5], [9.4, 1.8, 0.2], [15.8, 7.8, 2.2],
      [12.9, 11.2, 1], [-15.6, 5, 2.9], [10, -13.6, 0.7], [12, -17.6, 1.6], [-18.8, 13.6, 0.4],
      [8.2, 8.6, 2],
    ],
  },

  build({ scene, boxes, solids }) {
    addHouses({ scene, boxes, solids, houses: HOUSES });

    const docks = new Docks({ scene, boxes, solids });
    docks.pier(PIER);
    for (const container of CONTAINERS) docks.container(container);
    docks.shed({
      x: 3, z: 14, w: 17, d: 6.5, h: 5.2, doors: [-3.9, 4.1], name: 'WAREHOUSE 5',
      color: '#7f97a0', trim: '#3d5661', roof: '#6b7478',
    });
    docks.crane({ x: 0.5, z: -4.4, reach: 7.6, color: '#d9a11f' });
    for (const z of [-6.6, -2.2]) docks.rail({ x: 0, z, length: 39.4 });
    docks.line({ x: 0, z: -1.1, w: 39.4, d: 0.12 });

    docks.cargoShip(SHIP);
    docks.boat({ x: 15.8, z: -14, turn: Math.PI / 2, length: 8, color: '#f0ede4', sail: true });
    docks.boat({ x: 7.2, z: -15, turn: 1.4, length: 3.8, color: '#3f7f86' });
    for (const x of [-18.6, 3.9, 14.8]) docks.bollard({ x, z: -7.2 });
    docks.rope({ from: [-18.6, 0.42, -7.2], to: [-17.3, 2.35, -9.4], sag: 0.25 });
    docks.rope({ from: [3.9, 0.42, -7.2], to: [1.6, 2.4, -10.6], sag: 0.3 });
    docks.rope({ from: [12.85, 0.5, -11.6], to: [14.6, -0.25, -12.4], sag: 0.3 });

    docks.forklift({ x: 4.6, z: 7.9, turn: -Math.PI / 2 });
    docks.pallets({ x: 2, z: 7.9, count: 2 });
    docks.pallets({ x: 13.2, z: -3.9, count: 5 });
    docks.crate({ x: -18.9, z: -3.2, size: 1.1 });
    docks.crate({ x: -18.8, z: -4.6, size: 0.8, tint: '#ffffff' });
    for (const [x, z, color] of [[2.3, 4.2, '#35648a'], [2.4, 4.9, '#35648a'], [12.2, 5.1, '#a5402f'], [12.6, 5.75, '#35648a']]) {
      docks.barrel({ x, z, color });
    }
    docks.ropeCoil({ x: -17, z: -6.7 });
    docks.ropeCoil({ x: 8.3, z: -7 });
    docks.lifebuoy({ x: 13.5, z: -7.3 });
    docks.lamp({ x: -8, z: 8.9 });
    docks.lamp({ x: 13.1, z: 9.8 });

    // Out at sea and along the coast.
    docks.lighthouse({ x: 46, z: -84, height: 15 });
    docks.breakwater({ from: [28, -76], to: [84, -92], width: 5 });
    docks.breakwater({ from: [-110, -96], to: [-14, -84], width: 5 });
    docks.sailboat({ x: -32, z: -64, turn: 0.5, size: 6 });
    docks.sailboat({ x: 8, z: -118, turn: 2.6, size: 6 });
    docks.sailboat({ x: 88, z: -120, turn: 0.2, size: 7 });
    docks.freighter({ x: -84, z: -240, length: 70 });
    docks.crane({ x: -46, z: -2, reach: 14, color: '#b5503c', solid: false });
    docks.crane({ x: 60, z: -2, reach: 14, color: '#d9a11f', solid: false });
    docks.finish(QUAY);

    addSea({
      scene,
      coast: COAST,
      haze: HAZE,
      shades: [
        { minX: -120, maxX: 120, minZ: COAST, maxZ: 0 },
        { minX: SHIP.x - 10.5, maxX: SHIP.x + 9, minZ: SHIP.side - 6, maxZ: SHIP.side },
        { minX: PIER.x - PIER.width / 2, maxX: PIER.x + PIER.width / 2, minZ: PIER.to, maxZ: COAST },
        { minX: 14.8, maxX: 16.8, minZ: -18, maxZ: -10 },
      ],
    });
  },
};

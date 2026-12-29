// The fourth place: an underground station with a parked train and a ticket hall.
import {
  addStation, HALF_LENGTH, PLATFORM_EDGE, TRACK_WALL, TRAIN_SIDE,
} from '../station.js';
import { EAST, NORTH, SOUTH, UP, WEST } from './facing.js';

// What stands and hangs in the station. Keep the stains, the litter and the bins clear of it,
// which test/subwayStation.test.js checks. Pictures are flat, so a stain can go over one.
const STATION = {
  trainNose: 6, // the x where the front of the train is
  columns: [-19, -13, -7, -1, 5].flatMap((x) => [[x, -2.6], [x, 2.6]]),
  benches: [[-16, 0], [-4, 0]],
  gates: [-5.35, -4, -2.65, -1.3, 1.3, 2.65, 4, 5.35], // the z of each ticket gate
  machines: [
    { kind: 'tickets', x: 14.6, z: -5.1, facing: SOUTH },
    { kind: 'tickets', x: 15.8, z: -5.1, facing: SOUTH },
    { kind: 'tickets', x: 17, z: -5.1, facing: SOUTH },
    { kind: 'snacks', x: -22.55, z: -4.6, facing: EAST },
    { kind: 'snacks', x: -22.55, z: -3.5, facing: EAST },
  ],
  booth: { x: 19.2, z: 4.55 },
  hangingSigns: [
    { names: ['trains', 'exit'], x: 8.6, z: 0 }, // what it says on its east and west sides
    { names: ['clock', 'clock'], x: -10, z: 0 },
  ],
  pictures: [
    { name: 'coastPoster', at: [-21, 1.7, TRACK_WALL - 0.01], facing: NORTH },
    { name: 'name', at: [-12, 2.45, TRACK_WALL - 0.01], facing: NORTH },
    { name: 'marketPoster', at: [-8.4, 1.7, TRACK_WALL - 0.01], facing: NORTH },
    { name: 'crewPoster', at: [-7, 1.7, TRACK_WALL - 0.01], facing: NORTH },
    { name: 'name', at: [2, 2.45, TRACK_WALL - 0.01], facing: NORTH },
    { name: 'tidyPoster', at: [6, 1.7, TRACK_WALL - 0.01], facing: NORTH },
    { name: 'coastPoster', at: [7.4, 1.7, TRACK_WALL - 0.01], facing: NORTH },
    { name: 'map', at: [12.7, 1.75, -PLATFORM_EDGE + 0.01], facing: SOUTH },
    { name: 'clock', at: [15.8, 2.95, -PLATFORM_EDGE + 0.01], facing: SOUTH, light: 1.2 },
    { name: 'name', at: [-HALF_LENGTH + 0.01, 2.45, 1.6], facing: EAST },
  ],
};

export const subwayStation = {
  id: 'subway-station',
  name: 'Subway station',
  about: 'The last train left years ago. The graffiti stayed.',
  starsToOpen: 8,
  spawn: { x: 21, z: -0.6, lookAt: [8, 1.5, 0] },
  station: STATION,
  surroundings: {
    outdoors: false,
    haze: { color: '#171c20', from: 20, to: 85 },
    ambient: { sky: '#fff8ea', ground: '#cdc7ba', intensity: 2.3 },
    // Almost straight down, like the lamps on the ceiling.
    sun: { color: '#fff2d6', intensity: 1.5, position: [5, 26, 4] },
  },

  stains: [
    { kind: 'grime', at: [-HALF_LENGTH, 1.6, 0.4], facing: EAST, size: 2.6 },
    { kind: 'grime', at: [-17, 1.7, TRACK_WALL], facing: NORTH, size: 2.6 },
    { kind: 'grime', at: [9.6, 1.6, TRACK_WALL], facing: NORTH, size: 2.2 },
    { kind: 'grime', at: [-15, 1.4, TRAIN_SIDE], facing: SOUTH, size: 2.6 },
    { kind: 'grime', at: [-2.2, 1.4, TRAIN_SIDE], facing: SOUTH, size: 2.4 },
    { kind: 'grime', at: [15.8, 1.7, PLATFORM_EDGE], facing: NORTH, size: 2.4 },
    { kind: 'grime', at: [HALF_LENGTH, 1.6, 4], facing: WEST, size: 2.2 },
    { kind: 'dirt', at: [-20.6, 0, -1.4], facing: UP, size: 2.2 },
    { kind: 'dirt', at: [-10, 0, 4.1], facing: UP, size: 2 },
    { kind: 'dirt', at: [1.5, 0, -4.1], facing: UP, size: 2 },
    { kind: 'dirt', at: [8, 0, 1.5], facing: UP, size: 2.4 },
    { kind: 'dirt', at: [18.6, 0, -2.8], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-16, 0, -4.1], facing: UP, size: 2 },
    { kind: 'spill', at: [-12.4, 0, 0], facing: UP, size: 2 },
    { kind: 'spill', at: [-7.2, 0, 0], facing: UP, size: 2.2 },
    { kind: 'spill', at: [-2.8, 0, 4.1], facing: UP, size: 2 },
    { kind: 'spill', at: [14, 0, 1.2], facing: UP, size: 2.2 },
    { kind: 'spill', at: [20.4, 0, 1.4], facing: UP, size: 2 },
    { kind: 'graffiti', at: [-3, 1.6, TRACK_WALL], facing: NORTH, size: 3 },
    { kind: 'graffiti', at: [-7, 1.4, TRAIN_SIDE], facing: SOUTH, size: 2.8 },
    { kind: 'graffiti', at: [2.5, 1.4, TRAIN_SIDE], facing: SOUTH, size: 2.7 },
    { kind: 'graffiti', at: [20.2, 1.6, -PLATFORM_EDGE], facing: SOUTH, size: 2.8 },
  ],

  litter: [
    ['bag', -22.1, 4.9, 0.4], ['can', -21.4, 2.6, 1.2], ['paper', -19.2, -4.3, 2],
    ['cup', -18.1, 0.9, 0.3], ['pizza', -17.6, 4, 0.7], ['bottle', -14.4, 1.1, 2.2],
    ['can', -13.9, -4.8, 0.8], ['paper', -12.2, 3.2, 1.6], ['cup', -10.9, -1.3, 2.8],
    ['bottle', -9.4, -4.2, 0.5], ['can', -8.3, 4.7, 1.9], ['pizza', -5.4, -3.9, 2.4],
    ['cup', -5.4, 1.4, 0.1], ['paper', -2.3, -1.2, 0.9], ['bottle', -0.4, 1.3, 1.4],
    ['bag', 0.6, 4.6, 2], ['can', 3.1, -3.1, 2.6], ['cup', 3.6, 3.9, 1.1],
    ['paper', 5.9, -1.1, 0.4], ['bottle', 6.6, 4.4, 3], ['pizza', 8.6, -2.5, 1.3],
    ['can', 9.4, -4.6, 0.2], ['cup', 12.8, -2.2, 2.1], ['bottle', 13.3, 3.4, 0.7],
    ['paper', 16.3, -3.9, 1.8], ['can', 17.1, 2.5, 2.9], ['cup', 18.2, 0.2, 0.6],
    ['bag', 22.3, -4.8, 1.5],
  ],

  bins: [
    { kind: 'litter', x: -10, z: 1.6, turn: 0 },
    { kind: 'litter', x: 2.4, z: 0, turn: 0 },
    { kind: 'litter', x: 14.2, z: -3.9, turn: 0 },
    { kind: 'wheelie', x: 12.5, z: 4.95, turn: Math.PI },
    { kind: 'wheelie', x: 13.4, z: 4.95, turn: Math.PI },
  ],

  dropOffs: [
    { x: 12.95, z: 4.6, w: 2.1, d: 1.7, sign: { x: 14.2, z: 5.2, turn: Math.PI } },
  ],

  extraSpots: {
    wall: [
      { at: [-HALF_LENGTH, 1.5, 3.7], facing: EAST, size: 2.2 },
      { at: [-HALF_LENGTH, 1.4, -1.9], facing: EAST, size: 1.8 },
      { at: [-14.6, 1.5, TRACK_WALL], facing: NORTH, size: 1.8 },
      { at: [-11.5, 1.1, TRACK_WALL], facing: NORTH, size: 2 },
      { at: [2, 1.2, TRACK_WALL], facing: NORTH, size: 2 },
      { at: [-19, 1.4, TRAIN_SIDE], facing: SOUTH, size: 2.4 },
      { at: [-12.4, 1.4, TRAIN_SIDE], facing: SOUTH, size: 1.8 },
      { at: [-4.6, 1.4, TRAIN_SIDE], facing: SOUTH, size: 1.8 },
      { at: [4.9, 1.4, TRAIN_SIDE], facing: SOUTH, size: 1.8 },
      { at: [HALF_LENGTH, 1.6, -4], facing: WEST, size: 2.2 },
    ],
    ground: [
      { at: [-20.6, 0, 4], facing: UP, size: 2 },
      { at: [-16, 0, 4.1], facing: UP, size: 2 },
      { at: [-13, 0, -4.2], facing: UP, size: 2 },
      { at: [-7, 0, -4.2], facing: UP, size: 2 },
      { at: [-6, 0, 4.2], facing: UP, size: 2 },
      { at: [-1.2, 0, -4.2], facing: UP, size: 1.8 },
      { at: [4.6, 0, -4.2], facing: UP, size: 2 },
      { at: [8.4, 0, -3.4], facing: UP, size: 2 },
      { at: [2, 0, 4.2], facing: UP, size: 2 },
      { at: [8.2, 0, 4.2], facing: UP, size: 2 },
      { at: [5, 0, 0], facing: UP, size: 2 },
      { at: [17.4, 0, 1], facing: UP, size: 2 },
      { at: [13, 0, -1.4], facing: UP, size: 1.8 },
    ],
    litter: [
      [-21.8, 0.9, 0.2], [-19.6, -0.3, 1.5], [-17.8, -1.3, 2.7], [-14.6, 4.8, 0.9],
      [-11.4, -3.2, 2.2], [-10.6, 4.9, 0.6], [-8.8, 1.3, 1.8], [-6.4, 3.1, 2.5],
      [-3.2, -4.9, 0.3], [0.7, -1.6, 1.1], [1.3, 1.8, 2.9], [4, -1.4, 0.5],
      [6.6, 2.1, 2], [7.2, -4.7, 1.4], [9.6, 0.1, 0.8], [12.4, 0.6, 2.4],
      [15.3, 3.1, 1.7], [16.4, -1.2, 0.1], [19.6, -4.1, 2.8], [21.6, -2.7, 1.2],
    ],
  },

  build: (parts) => addStation({ ...parts, station: STATION }),
};

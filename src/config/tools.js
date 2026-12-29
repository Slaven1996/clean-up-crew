// The tools as they are before any upgrade. Upgrades, in upgrades.js, can change any number.
//
//   range   how far it reaches, in metres
//   radius  from the middle of the brush or spray to its edge, in metres
//   speed   how much dirt it removes per second
export const TOOLS = [
  { id: 'washer', name: 'Pressure washer', range: 10, radius: 0.42, speed: 5 },
  { id: 'broom', name: 'Broom', range: 3.2, radius: 0.6, speed: 5 },
  { id: 'mop', name: 'Mop', range: 3.2, radius: 0.6, speed: 5 },
];

export const BAG = { id: 'bag', name: 'Trash bag', limit: 5 }; // pieces of trash

// Every tool cleans every ordinary stain, but this much slower on one it isn't made for.
export const OFF_JOB_SPEED = 0.25;

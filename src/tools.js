// `speed` is how much dirt a tool removes per second. Every tool cleans every stain,
// but a tool is much slower on stains it isn't made for.
export const OFF_JOB_SPEED = 0.25;

export const TOOLS = [
  { id: 'washer', name: 'Pressure washer', cleans: 'grime', range: 10, radius: 0.42, speed: 5 },
  { id: 'broom', name: 'Broom', cleans: 'dirt', range: 3.2, radius: 0.6, speed: 5 },
  { id: 'mop', name: 'Mop', cleans: 'spill', range: 3.2, radius: 0.6, speed: 5 },
];

export const STAIN_NAMES = { grime: 'Grime', dirt: 'Dirt', spill: 'Spill' };

export const bestToolFor = (kind) => TOOLS.find((tool) => tool.cleans === kind);

export const cleaningSpeed = (tool, kind) =>
  tool.speed * (tool.cleans === kind ? 1 : OFF_JOB_SPEED);

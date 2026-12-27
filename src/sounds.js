// The loops in src/sounds/. Each file holds `seconds` of loop, with MARGIN seconds more of
// the same loop on both sides, because MP3 adds a little silence at the ends of a file.
export const MARGIN = 0.2;

// A sound with a `tool` is only heard while that tool is in use.
export const SOUNDS = {
  city: { seconds: 50, volume: 0.35 },
  birds: { seconds: 27, volume: 0.25 },
  washer: { seconds: 8, volume: 0.4, tool: 'washer' },
  broom: { seconds: 8.354, volume: 0.5, tool: 'broom' },
  mop: { seconds: 7.809, volume: 0.5, tool: 'mop' },
};

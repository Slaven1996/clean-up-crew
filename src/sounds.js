// The sounds in src/sounds/. To add one, add its file there, an entry here and a credit in
// SOUND_CREDITS.md. There are two kinds:
//   - Loops play all the time. Each file holds `seconds` of loop, with MARGIN seconds more of
//     the same loop on both sides, because MP3 adds a little silence at the ends of a file.
//     One with a `tool` is only heard while that tool is in use, and one with `outdoors`
//     only in places that have a sky.
//   - One with `on` plays once each time that event happens. The events are listed in
//     src/game/events.js.
export const MARGIN = 0.2;

export const SOUNDS = {
  city: { seconds: 50, volume: 0.35 },
  birds: { seconds: 27, volume: 0.25, outdoors: true },
  washer: { seconds: 8, volume: 0.4, tool: 'washer' },
  broom: { seconds: 8.354, volume: 0.5, tool: 'broom' },
  mop: { seconds: 7.809, volume: 0.5, tool: 'mop' },
  coins: { volume: 0.6, on: 'stain-cleaned' },
  clink: { volume: 0.4, on: 'trash-binned' },
};

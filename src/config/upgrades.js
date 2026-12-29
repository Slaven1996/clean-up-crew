// What the shop sells. To add an upgrade, add an entry.
//
//   id       saved with the player's progress, so don't change it later
//   item     the id of what it improves, from tools.js: a tool or the bag
//   about    one line for the shop
//   steps    bought one after another, each with a price in dollars
//   changes  the number in tools.js that each step sets to its `value` (optional). Without
//            it, the upgrade is there for the stains that need it, in stains.js.
export const UPGRADES = [
  { id: 'hot-water', name: 'Hot water', item: 'washer', about: 'Melts old grease.', steps: [{ price: 150 }] },
  { id: 'stiff-bristles', name: 'Stiff bristles', item: 'broom', about: 'Scrapes off caked mud.', steps: [{ price: 220 }] },
  { id: 'strong-soap', name: 'Strong soap', item: 'mop', about: 'Dissolves dried syrup.', steps: [{ price: 280 }] },
  { id: 'paint-stripper', name: 'Paint-stripping nozzle', item: 'washer', about: 'Takes off graffiti.', steps: [{ price: 320 }] },
  { id: 'high-pressure', name: 'High-pressure pump', item: 'washer', about: 'Blasts away rust.', steps: [{ price: 400 }] },

  {
    id: 'washer-width', name: 'Wider spray', item: 'washer', about: 'Cleans a wider path.', changes: 'radius',
    steps: [{ price: 60, value: 0.5 }, { price: 120, value: 0.6 }, { price: 240, value: 0.72 }],
  },
  {
    id: 'broom-width', name: 'Wider broom', item: 'broom', about: 'Sweeps a wider path.', changes: 'radius',
    steps: [{ price: 60, value: 0.7 }, { price: 120, value: 0.85 }, { price: 240, value: 1 }],
  },
  {
    id: 'mop-width', name: 'Bigger mop', item: 'mop', about: 'Mops a wider path.', changes: 'radius',
    steps: [{ price: 60, value: 0.7 }, { price: 120, value: 0.85 }, { price: 240, value: 1 }],
  },
  {
    id: 'bag-size', name: 'Bigger trash bag', item: 'bag', about: 'Holds more trash.', changes: 'limit',
    steps: [{ price: 60, value: 8 }, { price: 120, value: 12 }, { price: 240, value: 18 }],
  },
];

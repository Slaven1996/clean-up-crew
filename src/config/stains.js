// The kinds of stains. To add one, add an entry here and its look in src/stainPainters/.
//
//   name     what the player reads
//   tool     the tool made for it, from tools.js
//   surface  'wall' or 'ground': where random jobs may put it
//   needs    the upgrade it takes, from upgrades.js. Without one, it is an ordinary stain.
//   pays     what it pays, if that is not the usual amount in pay.js (optional)
export const STAIN_TYPES = {
  grime: { name: 'Grime', tool: 'washer', surface: 'wall' },
  dirt: { name: 'Dirt', tool: 'broom', surface: 'ground' },
  spill: { name: 'Spill', tool: 'mop', surface: 'ground' },

  grease: { name: 'Old grease', tool: 'washer', surface: 'wall', needs: 'hot-water' },
  mud: { name: 'Caked mud', tool: 'broom', surface: 'ground', needs: 'stiff-bristles' },
  syrup: { name: 'Dried syrup', tool: 'mop', surface: 'ground', needs: 'strong-soap' },
  graffiti: { name: 'Graffiti', tool: 'washer', surface: 'wall', needs: 'paint-stripper' },
  rust: { name: 'Rust', tool: 'washer', surface: 'wall', needs: 'high-pressure' },
};

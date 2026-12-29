import { clamp, mixColor, smoothstep } from './paint.js';

// Dry soil, thick in the middle and dusty at the edges, with stones and leaves.
export default {
  light: [-0.7, -0.7],
  relief: 5,
  create(random, sample) {
    return (u, v) => {
      const lumps = sample(1, u, v, 2);
      const crumbs = sample(2, u, v, 4);
      const edge = 1 - Math.hypot(u - 0.5, v - 0.5) / 0.46 + (sample(0, u, v) - 0.5) * 0.85;
      const heap = smoothstep(0, 0.75, edge);
      const loose = smoothstep(0.62, 0.78, crumbs) * smoothstep(-0.25, 0.2, edge) * 0.6;
      const thickness = Math.max(heap * (0.3 + lumps * 0.45 + crumbs * 0.45), loose);
      const soil = mixColor([68, 43, 23], [139, 98, 57], clamp(lumps * 0.5 + crumbs * 0.7 - 0.1));
      return [thickness, soil];
    };
  },
  details(random, stamp) {
    const place = (spread) => {
      const angle = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * spread;
      return [0.5 + Math.cos(angle) * d, 0.5 + Math.sin(angle) * d];
    };
    for (let i = 0; i < 70; i++) {
      const tone = 0.75 + random() * 0.5;
      const radius = 0.004 + random() ** 3 * 0.016;
      const color = random() < 0.5 ? [120, 108, 92] : [104, 74, 46];
      stamp.stone(place(0.4), radius, random() * Math.PI, color.map((c) => c * tone));
    }
    const leaves = [[150, 92, 32], [122, 62, 26], [116, 112, 44], [168, 122, 48]];
    for (let i = 0; i < 9; i++) {
      stamp.leaf(place(0.34), 0.035 + random() * 0.025, random() * Math.PI * 2, leaves[i % leaves.length]);
    }
  },
};

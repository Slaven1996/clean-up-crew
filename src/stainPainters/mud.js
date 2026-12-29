import { clamp, mixColor, NOTHING, smoothstep } from './paint.js';

const CELLS = 11; // plates across the stain

// Mud that baked in the sun until it cracked into plates and crumbled at the edge.
export default {
  light: [-0.7, -0.7],
  relief: 4,
  create(random, sample) {
    const heapAt = (u, v) => 1 - Math.hypot(u - 0.5, v - 0.5) / 0.43 + (sample(0, u, v) - 0.5) * 0.8;
    const plates = Array.from({ length: CELLS * CELLS }, (_, i) => {
      const x = ((i % CELLS) + random()) / CELLS;
      const y = (Math.floor(i / CELLS) + random()) / CELLS;
      return { x, y, there: heapAt(x, y) > 0.02 + random() * 0.12, height: 0.55 + random() * 0.3, tone: random() };
    });
    return (u, v) => {
      const x = u + (sample(1, u, v) - 0.5) * 0.07;
      const y = v + (sample(2, u, v) - 0.5) * 0.07;
      const column = Math.floor(x * CELLS);
      const row = Math.floor(y * CELLS);
      let plate = null;
      let nearest = Infinity;
      let second = Infinity;
      for (let r = Math.max(0, row - 1); r <= Math.min(CELLS - 1, row + 1); r++) {
        for (let c = Math.max(0, column - 1); c <= Math.min(CELLS - 1, column + 1); c++) {
          const candidate = plates[r * CELLS + c];
          const distance = Math.hypot(candidate.x - x, candidate.y - y);
          if (distance < nearest) {
            second = nearest;
            nearest = distance;
            plate = candidate;
          } else if (distance < second) second = distance;
        }
      }
      const grain = sample(3, u, v, 4);
      const lumps = sample(2, u, v, 2);
      const heap = heapAt(u, v);
      const dust = smoothstep(-0.25, 0.3, heap) * (0.05 + grain * 0.28);
      const crumble = smoothstep(-0.04, 0.14, heap + (grain - 0.5) * 0.35);
      if (!plate?.there || crumble === 0) return dust ? [dust, [138, 108, 74]] : NOTHING;

      const inside = second - nearest; // 0 in a crack
      const gap = 0.002 + 0.012 * lumps * smoothstep(0, 0.5, heap); // widest where the mud is deep
      const solid = smoothstep(gap, gap + 0.008, inside);
      const curl = 1 - smoothstep(gap + 0.004, gap + 0.035, inside); // dry plates bend up at the rim
      const clay = mixColor([94, 66, 42], [168, 134, 94], clamp(plate.tone * 0.35 + grain * 0.75 + lumps * 0.3 + curl * 0.15 - 0.35));
      const height = plate.height + curl * 0.08 + (grain - 0.5) * 0.35 + (lumps - 0.5) * 0.25;
      return [Math.max(dust, crumble * Math.max(0.28, solid * height)), mixColor([46, 31, 20], clay, solid)];
    };
  },
  details(random, stamp) {
    for (let i = 0; i < 60; i++) {
      const angle = random() * Math.PI * 2;
      const d = 0.12 + random() * 0.32;
      const tone = 0.7 + random() * 0.45;
      stamp.stone([0.5 + Math.cos(angle) * d, 0.5 + Math.sin(angle) * d], 0.003 + random() ** 2 * 0.013,
        random() * Math.PI, [142, 110, 76].map((c) => c * tone));
    }
  },
};

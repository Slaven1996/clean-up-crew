import { clamp, mixColor, NOTHING, smoothstep } from './paint.js';

// Spilled soda that dried from the outside in: a thin brown film with a dark sticky rim.
export default {
  light: [-0.7, -0.7],
  relief: 1.4,
  gloss: 45,
  create(random, sample) {
    const around = (d) => {
      const angle = random() * Math.PI * 2;
      return [0.5 + Math.cos(angle) * d, 0.5 + Math.sin(angle) * d];
    };
    const pools = [[0.5, 0.5, 0.2]];
    for (let i = 0; i < 6; i++) pools.push([...around(0.13 + random() * 0.12), 0.06 + random() * 0.07]);
    for (let i = 0; i < 34; i++) pools.push([...around(0.3 + random() * 0.15), 0.004 + random() ** 3 * 0.024]);
    // Where the bottom of a can stood in it.
    const cans = [0, 1].map(() => [...around(0.05 + random() * 0.13), 0.062]);

    return (u, v) => {
      if (Math.hypot(u - 0.5, v - 0.5) > 0.49) return NOTHING;
      const x = u + (sample(0, u, v) - 0.5) * 0.12;
      const y = v + (sample(1, u, v) - 0.5) * 0.12;
      let field = 0; // 1 on the shoreline; nearby pools run together
      for (const [cx, cy, r] of pools) {
        const small = r < 0.03; // surface tension keeps small drops round
        field += (r * r) / (((small ? u : x) - cx) ** 2 + ((small ? v : y) - cy) ** 2 + 1e-6);
        if (field > 6) break; // deep inside, where nothing changes any more
      }
      if (field < 0.95) return NOTHING;
      const cloud = sample(2, u, v, 2);
      const inside = smoothstep(0.95, 1.08, field);
      const rim = 1 - smoothstep(1.08, 1.45, field);
      // An older, fainter shoreline from when the puddle was already smaller.
      const older = 1 - smoothstep(0, 0.16, Math.abs(field - 2.1 - (cloud - 0.5) * 0.8));
      let ring = 0;
      for (const [cx, cy, r] of cans) {
        ring = Math.max(ring, 1 - smoothstep(0.002, 0.007, Math.abs(Math.hypot(u - cx, v - cy) - r)));
      }
      ring *= smoothstep(0.3, 0.55, sample(3, u, v)) * smoothstep(1.4, 2, field);
      const crystals = smoothstep(0.58, 0.74, sample(3, u, v, 4) * 0.5 + sample(2, u, v) * 0.5) * smoothstep(1.4, 2, field);

      const dark = clamp(rim * 0.9 + older * 0.45 + ring * 0.7);
      const thickness = inside * (0.15 + cloud * 0.2 + dark * 0.5 + crystals * 0.1);
      const sugar = mixColor([96, 45, 20], [38, 14, 9], clamp(cloud * 0.6 + dark * 0.8 - 0.05));
      return [thickness, mixColor(sugar, [172, 122, 74], crystals * 0.5)];
    };
  },
  details(random, stamp) {
    for (let i = 0; i < 34; i++) { // crumbs and grit that got stuck
      const angle = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * 0.24;
      const tone = 0.5 + random() * 0.5;
      stamp.stone([0.5 + Math.cos(angle) * d, 0.5 + Math.sin(angle) * d], 0.003 + random() ** 2 * 0.007,
        random() * Math.PI, [180, 152, 112].map((c) => c * tone));
    }
  },
};

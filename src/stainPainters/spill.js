import { clamp, mixColor, NOTHING, smoothstep } from './paint.js';

// A sticky green puddle with a thick rim and splashes around it.
export default {
  wet: true,
  light: [-0.7, -0.7],
  relief: 1.6,
  gloss: 120,
  create(random, sample) {
    const drops = [[0.48, 0.5, 0.21], [0.66, 0.61, 0.12], [0.32, 0.35, 0.115], [0.36, 0.63, 0.09]];
    for (let i = 0; i < 26; i++) {
      const angle = random() * Math.PI * 2;
      const d = 0.31 + random() * 0.14;
      drops.push([0.5 + Math.cos(angle) * d, 0.5 + Math.sin(angle) * d, 0.004 + random() ** 2 * 0.02]);
    }
    return (u, v) => {
      if (Math.hypot(u - 0.5, v - 0.5) > 0.49) return NOTHING;
      const x = u + (sample(0, u, v) - 0.5) * 0.1;
      const y = v + (sample(1, u, v) - 0.5) * 0.1;
      let field = 0; // 1 on the shoreline; nearby drops run together
      for (const [cx, cy, r] of drops) {
        const small = r < 0.05; // surface tension keeps small drops round
        field += (r * r) / (((small ? u : x) - cx) ** 2 + ((small ? v : y) - cy) ** 2 + 1e-6);
        if (field > 2.4) break; // deep inside, where nothing changes any more
      }
      if (field < 0.93) return NOTHING;
      const inside = smoothstep(0.93, 1.12, field);
      const rim = inside * (1 - smoothstep(1.1, 1.7, field));
      const swirl = sample(2, u, v);
      const thickness = inside * (0.42 + swirl * 0.4 + rim * 0.3);
      const color = mixColor([128, 186, 26], [44, 98, 10], clamp(swirl * 0.9 + rim * 0.6));
      const shine = smoothstep(0.6, 0.68, sample(3, u, v)) * smoothstep(1.6, 2.4, field) * 0.4;
      return [thickness, mixColor(color, [214, 236, 200], shine)];
    };
  },
};

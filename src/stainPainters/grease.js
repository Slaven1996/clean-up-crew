import { clamp, mixColor, NOTHING, smoothstep } from './paint.js';

// Years of kitchen fat: a thick brown crust that has crept down the wall in slow drips.
export default {
  light: [-0.5, 0.85],
  relief: 2.4,
  gloss: 70,
  create(random, sample) {
    const drips = Array.from({ length: 12 }, (_, i) => ({
      x: 0.22 + (i + random() * 0.9) * 0.045,
      width: 0.011 + random() ** 2 * 0.024,
      end: 0.1 + random() ** 0.7 * 0.42,
    }));
    return (u, v) => {
      const lumps = sample(1, u, v, 2);
      const grit = sample(3, u, v, 4);
      const wobble = sample(0, u, v) - 0.5;
      const patch = 1 - Math.hypot((u - 0.5) / 0.4, (v - 0.71) / 0.22) + wobble * 0.8;
      const crust = smoothstep(0, 0.6, patch) * (0.45 + lumps * 0.4 + grit * 0.2);

      let drip = 0;
      const x = u + (sample(2, 0.5, v) - 0.5) * 0.02;
      for (const { x: middle, width, end } of drips) {
        if (v > 0.72 || v < end - 0.04) continue;
        // Each drip gets thinner on its way down and ends in a heavy bead.
        const bead = Math.max(0, 1 - Math.abs(v - end) / 0.05);
        const half = width * (0.6 + 0.6 * smoothstep(end, 0.7, v)) + 0.006 * Math.sqrt(bead);
        const across = (x - middle) / half;
        const below = v < end ? (end - v) / half : 0;
        const round = 1 - across * across - below * below;
        if (round > 0) drip = Math.max(drip, Math.sqrt(round) * (0.55 + bead * 0.25));
      }
      drip *= smoothstep(0.72, 0.58, v); // they start inside the crust

      const film = smoothstep(-0.4, 0.3, patch) * 0.2 * sample(3, u, v, 3); // a greasy haze around it
      const thickness = Math.max(crust, drip, film);
      if (thickness === 0) return NOTHING;
      const fat = mixColor([168, 112, 42], [58, 32, 14], clamp(thickness * 1.2 - 0.1 + (lumps - 0.5) * 0.6));
      const soot = smoothstep(0.5, 0.85, grit) * 0.55 + smoothstep(0.5, 0.9, patch) * 0.3;
      return [thickness, mixColor(fat, [30, 23, 17], clamp(soot))];
    };
  },
};

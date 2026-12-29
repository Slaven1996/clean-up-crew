import { clamp, mixColor, NOTHING, smoothstep } from './paint.js';

// Flaking scabs of rust, and the orange water that ran down from them.
export default {
  light: [-0.4, 0.9],
  relief: 3.2,
  create(random, sample) {
    const scabs = [[0.5, 0.7, 0.2]];
    for (let i = 0; i < 7; i++) {
      scabs.push([0.2 + random() * 0.6, 0.55 + random() * 0.32, 0.04 + random() * 0.09]);
    }
    return (u, v) => {
      const warp = sample(0, u, v) - 0.5;
      const flakes = sample(1, u, v, 3);
      const grain = sample(2, u, v, 4);
      // Every column of the wall has its own run, with its own strength and length.
      const column = u + (sample(3, u, v) - 0.5) * 0.012;
      const strength = smoothstep(0.35, 0.8, sample(1, column, 0.7, 4));
      const length = 0.2 + 0.55 * sample(3, column, 0.3, 2);

      let scab = -1;
      let run = 0;
      for (const [x, y, r] of scabs) {
        scab = Math.max(scab, 1 - Math.hypot(u - x, v - y) / r);
        const along = (y - v) / length;
        if (along < 0 || along > 1) continue;
        run = Math.max(run, strength * (1 - along) * smoothstep(0, 0.1, along) * smoothstep(1.1, 0.6, Math.abs(u - x) / r));
      }
      scab += warp * 1.1 + (flakes - 0.5) * 0.5;

      const crust = smoothstep(0, 0.35, scab);
      const halo = smoothstep(-0.6, 0.1, scab) * 0.22 * (0.4 + grain);
      const pits = smoothstep(0.58, 0.72, flakes * 0.7 + grain * 0.3) * crust; // where a flake fell off
      const thickness = Math.max(crust * (0.5 + flakes * 0.4 + grain * 0.2) - pits * 0.3, run * 0.45 * (0.6 + grain * 0.6), halo);
      if (thickness <= 0) return NOTHING;
      const orange = mixColor([214, 118, 40], [168, 78, 24], grain);
      const brown = mixColor([146, 66, 24], [66, 32, 20], clamp(flakes * 1.3 - 0.2));
      return [thickness, mixColor(mixColor(orange, brown, crust), [44, 24, 18], pits * 0.7)];
    };
  },
};

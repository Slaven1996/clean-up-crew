import { clamp, mixColor, NOTHING, smoothstep } from './paint.js';

// Soot and algae that rain has washed down the wall.
export default {
  light: [0, 1],
  relief: 1.2,
  create(random, sample) {
    return (u, v) => {
      const grain = sample(2, u, v, 3);
      const wobble = sample(0, u, v) - 0.5;
      const patch = 1 - Math.hypot((u - 0.48 + wobble * 0.3) / 0.36, (v - 0.7 + wobble * 0.2) / 0.24);

      // Every column of the wall has its own run, with its own strength and length.
      const column = u + (sample(1, u, v) - 0.5) * 0.015;
      const length = 0.25 + 0.6 * sample(3, column, 0.3, 2);
      const along = (0.74 - v) / length;
      const sides = smoothstep(0, 0.14, u - 0.16) * smoothstep(0, 0.14, 0.8 - u);
      const run = along > 0 && along < 1
        ? smoothstep(0.25, 0.7, sample(1, column, 0.7, 4)) * (1 - along) ** 0.8 * smoothstep(0, 0.2, along) * sides
        : 0;

      if (patch < -0.1 && run === 0) return NOTHING;
      const body = smoothstep(-0.1, 0.9, patch);
      const thickness = Math.max(body * 0.75, run * 0.9, (body + run) * 0.6) * (0.25 + grain * 1.05);
      const algae = smoothstep(0.45, 0.85, sample(3, u, v, 2)) * 0.45;
      const soot = mixColor([62, 54, 38], [24, 23, 18], clamp(thickness * 1.3));
      return [thickness, mixColor(soot, [56, 62, 32], algae)];
    };
  },
};

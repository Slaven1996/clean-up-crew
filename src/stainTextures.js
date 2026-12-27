// Draws the stains, pixel by pixel, at load time. The alpha channel holds how thick
// the stain is, not how see-through: stains.js wears the thin parts away first.
import * as THREE from 'three';
import { createRandom } from './random.js';

const SIZE = 384; // a multiple of the mask size in stains.js
const NOISE_SIZE = 512; // must be a power of two
const NOTHING = [0, [0, 0, 0]];

const clamp = (value) => Math.min(1, Math.max(0, value));
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mixColor = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// One tile of cloudy noise from 0 to 1, shared by all stains.
function createNoise() {
  const random = createRandom(7);
  const values = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  for (let cells = 4, weight = 1; cells <= 128; cells *= 2, weight *= 0.55) {
    const grid = Float32Array.from({ length: cells * cells }, random);
    const step = NOISE_SIZE / cells;
    for (let y = 0; y < NOISE_SIZE; y++) {
      const row = Math.floor(y / step);
      const top = row * cells;
      const bottom = ((row + 1) % cells) * cells;
      const ty = smoothstep(0, 1, y / step - row);
      for (let x = 0; x < NOISE_SIZE; x++) {
        const left = Math.floor(x / step);
        const right = (left + 1) % cells;
        const tx = smoothstep(0, 1, x / step - left);
        values[y * NOISE_SIZE + x] += weight * mix(
          mix(grid[top + left], grid[top + right], tx),
          mix(grid[bottom + left], grid[bottom + right], tx),
          ty,
        );
      }
    }
  }
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  return values.map((value) => (value - min) / (max - min));
}

let noise;

// Noise for one stain. `layer` picks an unrelated part of the tile, and a higher
// `scale` gives finer detail.
function createSampler(random) {
  noise ??= createNoise();
  const shifts = Array.from({ length: 8 }, () => Math.floor(random() * NOISE_SIZE));
  return (layer, u, v, scale = 1) => {
    const x = (Math.floor(u * NOISE_SIZE * scale) + shifts[layer]) & (NOISE_SIZE - 1);
    const y = (Math.floor(v * NOISE_SIZE * scale) + shifts[layer + 4]) & (NOISE_SIZE - 1);
    return noise[y * NOISE_SIZE + x];
  };
}

// Each painter returns a function that gives [thickness, color] at a point. u runs
// right and v runs up, both from 0 to 1. `light` is where the light comes from and
// `relief` is how strongly bumps catch it. `gloss` adds bright glints to wet edges.
const painters = {
  // Soot and algae that rain has washed down the wall.
  grime: {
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
  },
  // Dry soil, thick in the middle and dusty at the edges, with stones and leaves.
  dirt: {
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
  },
  // A sticky green puddle with a thick rim and splashes around it.
  spill: {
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
  },
};

// Puts small solid things on top of a stain, each with a shadow on its far side.
function createStamps(thickness, colors, [lightX, lightY]) {
  function stamp([cu, cv], radius, angle, shade) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const reach = Math.ceil(radius * SIZE) + 1;
    const draw = (centerX, centerY, paint) => {
      for (let y = Math.floor(centerY) - reach; y <= centerY + reach; y++) {
        for (let x = Math.floor(centerX) - reach; x <= centerX + reach; x++) {
          if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
          const dx = (x - centerX) / (radius * SIZE);
          const dy = (y - centerY) / (radius * SIZE);
          const result = shade(dx * cos + dy * sin, dy * cos - dx * sin, dx * lightX + dy * lightY);
          if (result) paint(y * SIZE + x, result);
        }
      }
    };
    const offset = 1.5 + radius * SIZE * 0.2;
    draw(cu * SIZE - lightX * offset, cv * SIZE - lightY * offset, (i) => {
      for (let c = 0; c < 3; c++) colors[i * 3 + c] *= 0.5;
      thickness[i] = Math.max(thickness[i], 0.2);
    });
    draw(cu * SIZE, cv * SIZE, (i, color) => {
      colors.set(color, i * 3);
      thickness[i] = 0.95;
    });
  }
  return {
    stone: (at, radius, angle, color) => stamp(at, radius, angle, (x, y, lit) =>
      x * x + (y * y) / 0.55 < 1 && color.map((c) => c * (1 + lit * 0.45))),
    leaf: (at, radius, angle, color) => stamp(at, radius, angle, (x, y) => {
      const width = 0.42 * (1 - x * x) * (1 - x * 0.35);
      if (Math.abs(y) > width) return null;
      const vein = Math.abs(y) < 0.04 || Math.abs((x * 5 + Math.abs(y) * 5) % 1) < 0.14;
      return color.map((c) => c * (vein ? 0.72 : y > 0 ? 1.12 : 0.92));
    }),
  };
}

export function createStainTexture(kind, seed) {
  const { light, relief, gloss = 0, create, details } = painters[kind];
  const random = createRandom(seed);
  const paint = create(random, createSampler(random));
  const thickness = new Float32Array(SIZE * SIZE);
  const colors = new Float32Array(SIZE * SIZE * 3);

  for (let y = 0, i = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++, i++) {
      const [depth, color] = paint((x + 0.5) / SIZE, (y + 0.5) / SIZE);
      // Nothing may touch the border, or the stain would end in a straight line.
      const border = Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y) / SIZE;
      thickness[i] = clamp(depth) * smoothstep(0, 0.04, border);
      for (let c = 0; c < 3; c++) colors[i * 3 + c] = color[c];
    }
  }

  // Bumps are lit here rather than while playing, so they cost nothing per frame.
  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      const i = y * SIZE + x;
      if (thickness[i] === 0) continue;
      const slope = (SIZE / 512) * ((thickness[i - 1] - thickness[i + 1]) * -light[0]
        + (thickness[i - SIZE] - thickness[i + SIZE]) * -light[1]);
      const shade = Math.min(1.5, Math.max(0.55, 1 - slope * relief));
      const glint = gloss * smoothstep(0.07, 0.2, -slope);
      for (let c = 0; c < 3; c++) colors[i * 3 + c] = colors[i * 3 + c] * shade + glint;
    }
  }
  details?.(random, createStamps(thickness, colors, light));

  const pixels = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) {
    for (let c = 0; c < 3; c++) pixels[i * 4 + c] = colors[i * 3 + c];
    pixels[i * 4 + 3] = thickness[i] * 255;
  }
  const texture = new THREE.DataTexture(new Uint8Array(pixels.buffer), SIZE, SIZE);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

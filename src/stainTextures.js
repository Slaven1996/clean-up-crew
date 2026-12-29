// Draws the stains, pixel by pixel, at load time. The alpha channel holds how thick
// the stain is, not how see-through: stains.js wears the thin parts away first.
import * as THREE from 'three';
import { createRandom } from './random.js';
import { PAINTERS } from './stainPainters/index.js';
import { clamp, mix, smoothstep } from './stainPainters/paint.js';

const SIZE = 384; // a multiple of the mask size in stains.js
const NOISE_SIZE = 512; // must be a power of two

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
  const { light, relief, gloss = 0, create, details } = PAINTERS[kind];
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

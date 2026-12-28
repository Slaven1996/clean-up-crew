// Helpers for drawing textures. Every texture is drawn on a canvas at load time, so the
// game ships no image files. Each one is in a file next to the thing that uses it.
import * as THREE from 'three';
import { createRandom } from './random.js';

export function toTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

// A repeating surface: a base color, whatever `draw` adds, then fine grain on top.
export function surface(seed, base, grain, draw = () => {}, size = 512) {
  const random = createRandom(seed);
  const [canvas, ctx] = createCanvas(size);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Soft light and dark patches, wrapped around the edges so that tiles line up.
  for (let i = 0; i < 14; i++) {
    const x = random() * size;
    const y = random() * size;
    const r = 50 + random() * 90;
    const tone = random() < 0.5 ? '0,0,0' : '255,255,255';
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        g.addColorStop(0, `rgba(${tone},0.05)`);
        g.addColorStop(1, `rgba(${tone},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }

  draw(ctx, size, random);

  const image = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (random() - 0.5) * grain;
    image.data[i] += n;
    image.data[i + 1] += n;
    image.data[i + 2] += n;
  }
  ctx.putImageData(image, 0, 0);

  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

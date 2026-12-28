import * as THREE from 'three';
import { createRandom } from './random.js';
import { createCanvas, toTexture } from './textures.js';

// Cotton yarn: plies twisted around each other. Runs along the strand from left to right.
export function createYarnTexture() {
  const size = 64;
  const random = createRandom(32);
  const [canvas, ctx] = createCanvas(size);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  const slanted = (x, width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const dx of [-size, 0, size]) { // wrapped, so that tiles line up
      ctx.beginPath();
      ctx.moveTo(x + dx - 4, -4);
      ctx.lineTo(x + dx + size + 4, size + 4);
      ctx.stroke();
    }
  };
  for (const x of [0, size / 2]) {
    slanted(x, 13, 'rgba(120,108,88,0.45)');
    slanted(x, 5, 'rgba(70,60,46,0.6)');
  }
  for (let i = 0; i < 40; i++) {
    slanted(random() * size, 0.8, random() < 0.5 ? 'rgba(90,80,62,0.3)' : 'rgba(255,255,255,0.5)');
  }
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Wear on paint and plastic: grime and scratches. Multiplied with the paint color, so
// the base is darker than white to let scratches stand out.
export function createScuffTexture() {
  const size = 256;
  const random = createRandom(33);
  const [canvas, ctx] = createCanvas(size);
  ctx.fillStyle = '#c4c4c0';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 26; i++) {
    const r = 10 + random() * 22;
    const x = r + random() * (size - r * 2); // clear of the edges, so that tiles line up
    const y = r + random() * (size - r * 2);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(40,42,38,${0.05 + random() * 0.17})`);
    g.addColorStop(1, 'rgba(40,42,38,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 90; i++) {
    ctx.strokeStyle = random() < 0.7 ? `rgba(255,255,255,${0.3 + random() * 0.6})` : `rgba(30,32,30,${random() * 0.6})`;
    ctx.lineWidth = 0.5 + random() * 1.5;
    const x = random() * size;
    const y = random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (random() - 0.5) * 30, y + (random() - 0.5) * 30);
    ctx.stroke();
  }
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Every texture is drawn on a canvas at load time, so the game ships no image files.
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

export function createDropletTexture() {
  const [canvas, ctx] = createCanvas(32);
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return toTexture(canvas);
}

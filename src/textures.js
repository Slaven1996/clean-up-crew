// Every texture is drawn on a canvas at load time, so the game ships no image files.
import * as THREE from 'three';
import { createRandom } from './random.js';

function toTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

// A repeating surface: a base color, whatever `draw` adds, then fine grain on top.
function surface(seed, base, grain, draw = () => {}) {
  const size = 512;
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

export function createSurfaceTextures() {
  return {
    brick: surface(1, '#b9aa98', 26, (ctx, size, random) => {
      const w = size / 8;
      const h = size / 16;
      for (let row = 0; row < 16; row++) {
        for (let col = 0; col < 8; col++) {
          const x = col * w + (row % 2 ? w / 2 : 0);
          ctx.fillStyle = `hsl(${12 + random() * 8} ${36 + random() * 12}% ${42 + random() * 12}%)`;
          ctx.fillRect(x + 2, row * h + 2, w - 4, h - 4);
          if (x + w > size) ctx.fillRect(x - size + 2, row * h + 2, w - 4, h - 4);
        }
      }
    }),
    plaster: surface(2, '#ddd3bd', 16),
    concrete: surface(3, '#a3a6a6', 24, (ctx, size) => {
      ctx.strokeStyle = 'rgba(40,45,48,0.5)';
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, size, size);
    }),
    paving: surface(4, '#aeada7', 26, (ctx, size, random) => {
      const s = size / 4;
      for (let x = 0; x < 4; x++) {
        for (let y = 0; y < 4; y++) {
          ctx.fillStyle = `rgba(${random() < 0.5 ? '0,0,0' : '255,255,255'},${random() * 0.09})`;
          ctx.fillRect(x * s, y * s, s, s);
          ctx.strokeStyle = 'rgba(60,60,58,0.6)';
          ctx.lineWidth = 3;
          ctx.strokeRect(x * s, y * s, s, s);
        }
      }
    }),
    asphalt: surface(5, '#5a5d61', 46),
    roof: surface(6, '#59616b', 18, (ctx, size) => {
      ctx.fillStyle = 'rgba(15,20,26,0.45)';
      for (let y = 0; y < size; y += size / 8) ctx.fillRect(0, y, size, 7);
    }),
  };
}

export function createWindowTexture() {
  const [canvas, ctx] = createCanvas(128, 160);
  ctx.fillStyle = '#eeeae0';
  ctx.fillRect(0, 0, 128, 160);
  const glass = ctx.createLinearGradient(0, 0, 128, 160);
  glass.addColorStop(0, '#9fc0d0');
  glass.addColorStop(1, '#4a6a7c');
  ctx.fillStyle = glass;
  for (const x of [10, 68]) for (const y of [10, 84]) ctx.fillRect(x, y, 50, 66);
  return toTexture(canvas);
}

export function createDoorTexture() {
  const [canvas, ctx] = createCanvas(128, 256);
  ctx.fillStyle = '#eeeae0';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#2f5561';
  ctx.fillRect(10, 10, 108, 246);
  ctx.fillStyle = '#24434d';
  for (const y of [28, 138]) for (const x of [24, 70]) ctx.fillRect(x, y, 34, 92);
  ctx.fillStyle = '#e0bd4a';
  ctx.fillRect(104, 124, 8, 14);
  return toTexture(canvas);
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

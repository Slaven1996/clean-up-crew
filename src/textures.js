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

function blob(ctx, random, x, y, radius, color) {
  const points = 14;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const r = radius * (0.75 + random() * 0.4);
    ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
}

const stainPainters = {
  // Dark soot with drips running down the wall.
  grime(ctx, size, random) {
    ctx.filter = 'blur(5px)';
    for (let i = 0; i < 16; i++) {
      const x = size * (0.24 + random() * 0.52);
      const y = size * (0.2 + random() * 0.3);
      blob(ctx, random, x, y, size * (0.07 + random() * 0.09), 'rgba(34,36,26,0.55)');
    }
    ctx.filter = 'blur(2px)';
    for (let i = 0; i < 13; i++) {
      const x = size * (0.2 + random() * 0.6);
      const length = size * (0.25 + random() * 0.4);
      ctx.fillStyle = 'rgba(30,32,22,0.62)';
      ctx.beginPath();
      ctx.roundRect(x, size * 0.32, 4 + random() * 9, length, 5);
      ctx.fill();
    }
  },
  // Dry soil with crumbs and leaves.
  dirt(ctx, size, random) {
    ctx.filter = 'blur(4px)';
    for (let i = 0; i < 18; i++) {
      const angle = random() * Math.PI * 2;
      const d = random() * size * 0.27;
      blob(ctx, random, size / 2 + Math.cos(angle) * d, size / 2 + Math.sin(angle) * d,
        size * (0.06 + random() * 0.1), 'rgba(112,72,34,0.6)');
    }
    ctx.filter = 'none';
    const colors = ['#4a2e14', '#8a5a26', '#b5742b', '#6d7a2c'];
    for (let i = 0; i < 130; i++) {
      const angle = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * size * 0.42;
      blob(ctx, random, size / 2 + Math.cos(angle) * d, size / 2 + Math.sin(angle) * d,
        2 + random() * 5, colors[Math.floor(random() * colors.length)]);
    }
  },
  // A glossy puddle of something green.
  spill(ctx, size, random) {
    const puddle = (scale, color) => {
      const r = createRandom(Math.floor(size * 7));
      blob(ctx, r, size * 0.48, size * 0.5, size * 0.3 * scale, color);
      blob(ctx, r, size * 0.66, size * 0.38, size * 0.16 * scale, color);
      blob(ctx, r, size * 0.32, size * 0.66, size * 0.15 * scale, color);
    };
    ctx.filter = 'blur(3px)';
    puddle(1.08, 'rgba(42,84,18,0.9)');
    puddle(0.95, '#6fa827');
    for (let i = 0; i < 9; i++) {
      const angle = random() * Math.PI * 2;
      blob(ctx, random, size * (0.5 + Math.cos(angle) * 0.4), size * (0.5 + Math.sin(angle) * 0.4),
        4 + random() * 8, '#5f9420');
    }
    ctx.fillStyle = 'rgba(232,255,170,0.65)';
    ctx.beginPath();
    ctx.ellipse(size * 0.42, size * 0.4, size * 0.09, size * 0.025, -0.5, 0, Math.PI * 2);
    ctx.fill();
  },
};

export function createStainTexture(kind, seed) {
  const [canvas, ctx] = createCanvas(256);
  stainPainters[kind](ctx, 256, createRandom(seed));
  return toTexture(canvas);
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

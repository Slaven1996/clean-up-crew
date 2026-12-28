// Textures for the street, drawn in code. Each one is painted twice, as a color and as
// a height map. The height map is turned into light and shade here, once, at load time.
// The bumps then look three-dimensional without costing the graphics card anything.
import * as THREE from 'three';
import { createRandom } from './random.js';

// Which way the light comes from in each picture. On the ground this matches the sun
// in world.js: from the left and the bottom of the picture (-x, +z).
const GROUND_LIGHT = [-0.73, 0.68];
const WALL_LIGHT = [-0.35, -0.94];

const NOISE_SIZE = 256;

function createLayer(width, height, fill) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, width, height);
  return ctx;
}

// Cloudy noise from -1 to 1 that repeats without a seam.
function createNoise(random, cells, octaves) {
  const noise = new Float32Array(NOISE_SIZE * NOISE_SIZE);
  let weight = 0.5;
  for (let octave = 0; octave < octaves; octave++, cells *= 2, weight /= 2) {
    const grid = Float32Array.from({ length: cells * cells }, () => random() * 2 - 1);
    const steps = Array.from({ length: NOISE_SIZE }, (_, i) => {
      const at = (i / NOISE_SIZE) * cells;
      const cell = Math.floor(at);
      const t = at - cell;
      return { a: cell, b: (cell + 1) % cells, t: t * t * (3 - 2 * t) };
    });
    for (let y = 0; y < NOISE_SIZE; y++) {
      const v = steps[y];
      for (let x = 0; x < NOISE_SIZE; x++) {
        const u = steps[x];
        const top = grid[v.a * cells + u.a] * (1 - u.t) + grid[v.a * cells + u.b] * u.t;
        const bottom = grid[v.b * cells + u.a] * (1 - u.t) + grid[v.b * cells + u.b] * u.t;
        noise[y * NOISE_SIZE + x] += (top * (1 - v.t) + bottom * v.t) * weight;
      }
    }
  }
  return noise;
}

// Combines the painted color and height with noise and returns finished pixels.
// `grain` is how rough the surface is and `mottle` how blotchy its color is.
function bake({ seed, color, height, alpha, light, relief, grain, mottle }) {
  const { width, height: rows } = color.canvas;
  const random = createRandom(seed);
  const cloud = createNoise(random, 4, 5);
  const pixels = color.getImageData(0, 0, width, rows).data;
  const painted = height.getImageData(0, 0, width, rows).data;
  const opacity = alpha?.getImageData(0, 0, width, rows).data;

  // Every load runs this for millions of pixels, so the inner loop avoids calls and divisions.
  const heights = new Float32Array(width * rows);
  const grains = Float32Array.from({ length: 65521 }, () => (random() - 0.5) * grain); // a prime, so rows differ
  for (let i = 0; i < heights.length; i++) heights[i] = painted[i * 4] + grains[i % grains.length];

  const lightX = light[0] * relief;
  const lightY = light[1] * relief;
  const wrap = NOISE_SIZE - 1;
  for (let y = 0; y < rows; y++) {
    const row = y * width;
    const above = ((y + rows - 1) % rows) * width;
    const below = ((y + 1) % rows) * width;
    const fine = (y & wrap) * NOISE_SIZE;
    const broad = ((y >> 2) & wrap) * NOISE_SIZE;
    for (let x = 0; x < width; x++) {
      const i = row + x;
      const left = row + (x === 0 ? width - 1 : x - 1);
      const right = row + (x === width - 1 ? 0 : x + 1);
      let shade = (heights[left] - heights[right]) * lightX + (heights[above + x] - heights[below + x]) * lightY;
      shade = shade > 0.6 ? 0.6 : shade < -0.6 ? -0.6 : shade;
      const brightness = 1 + shade + (cloud[fine + (x & wrap)] + cloud[broad + ((x >> 2) & wrap)]) * mottle;
      const p = i * 4;
      pixels[p] *= brightness;
      pixels[p + 1] *= brightness;
      pixels[p + 2] *= brightness;
      pixels[p + 3] = opacity ? opacity[p] : 255;
    }
  }
  // Raw pixels, because a canvas forgets the color of see-through pixels, which
  // would put a dark rim around every decal.
  const texture = new THREE.DataTexture(pixels, width, rows);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function repeating(texture) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Runs `draw` nine times so that whatever crosses an edge comes back on the other side.
function wrapped(ctx, draw) {
  const { width, height } = ctx.canvas;
  for (const dx of [-width, 0, width]) {
    for (const dy of [-height, 0, height]) {
      ctx.save();
      ctx.translate(dx, dy);
      draw(ctx);
      ctx.restore();
    }
  }
}

function crackPoints(random, x, y, angle, steps, stride) {
  const points = [[x, y]];
  for (let i = 0; i < steps; i++) {
    angle += (random() - 0.5) * 1.1;
    x += Math.cos(angle) * stride;
    y += Math.sin(angle) * stride;
    points.push([x, y]);
  }
  return points;
}

function strokeLine(ctx, points, style, width) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}

// Four by four metres of concrete slabs.
export function createPavingTexture() {
  const size = 1024;
  const slab = size / 4;
  const random = createRandom(41);
  const color = createLayer(size, size, '#adaaa2');
  const height = createLayer(size, size, 'rgb(150,150,150)');
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * slab;
      const y = row * slab;
      const tone = 160 + random() * 22;
      color.fillStyle = `rgb(${tone + 5},${tone + 2},${tone - 5 - random() * 5})`;
      color.fillRect(x, y, slab, slab);
      height.fillStyle = `rgb(${[0, 0, 0].fill(146 + random() * 8)})`;
      height.fillRect(x, y, slab, slab);
    }
  }
  // Dirt gathers along the joints, and the slab edges are rounded off.
  for (let i = 0; i <= 4; i++) {
    for (const [w, style] of [[26, 'rgba(82,76,64,0.10)'], [13, 'rgba(76,70,58,0.16)'], [5, 'rgba(48,45,38,0.8)']]) {
      color.fillStyle = style;
      color.fillRect(i * slab - w / 2, 0, w, size);
      color.fillRect(0, i * slab - w / 2, size, w);
    }
    for (const [w, style] of [[11, 'rgb(136,136,136)'], [5, 'rgb(96,96,96)']]) {
      height.fillStyle = style;
      height.fillRect(i * slab - w / 2, 0, w, size);
      height.fillRect(0, i * slab - w / 2, size, w);
    }
  }
  for (const [x, y, angle, steps] of [[256, 90, 0.4, 20], [700, 512, 1.2, 17]]) {
    const points = crackPoints(random, x, y, angle, steps, 11);
    wrapped(color, (ctx) => strokeLine(ctx, points, 'rgba(58,53,45,0.75)', 2));
    wrapped(height, (ctx) => strokeLine(ctx, points, 'rgb(118,118,118)', 2.5));
  }
  // Moss in a few joints, and small pits in the concrete.
  for (let i = 0; i < 90; i++) {
    const along = random() * size;
    const across = Math.floor(random() * 2) * 2 * slab + (random() - 0.5) * 6;
    color.fillStyle = `rgba(${74 + random() * 20},${88 + random() * 22},48,0.5)`;
    color.fillRect(...(i % 2 ? [along, across] : [across, along]), 2 + random() * 5, 2 + random() * 5);
  }
  for (let i = 0; i < 260; i++) {
    const [x, y, r] = [random() * size, random() * size, 0.7 + random() * 1.4];
    for (const [ctx, style] of [[color, 'rgba(70,66,58,0.4)'], [height, 'rgb(130,130,130)']]) {
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return repeating(bake({
    seed: 42, color, height, light: GROUND_LIGHT, relief: 0.011, grain: 9, mottle: 0.09,
  }));
}

// Four by four metres of asphalt: stones of several greys pressed into tar.
export function createAsphaltTexture() {
  const size = 1024;
  const random = createRandom(51);
  const color = createLayer(size, size, '#56585b');
  const height = createLayer(size, size, 'rgb(110,110,110)');
  // Sixteen kinds of stone, because changing the brush for each stone is slow.
  for (let kind = 0; kind < 16; kind++) {
    const tone = 62 + random() * 52;
    color.fillStyle = `rgb(${tone + random() * 7},${tone + 2},${tone + 4})`;
    height.fillStyle = `rgb(${[0, 0, 0].fill(118 + random() * 36)})`;
    for (let i = 0; i < 1600; i++) {
      const [x, y, r] = [random() * size, random() * size, 1 + random() * 1.7];
      color.fillRect(x, y, r * 1.5, r * 1.3);
      height.fillRect(x, y, r * 1.5, r * 1.3);
    }
  }
  return repeating(bake({
    seed: 52, color, height, light: GROUND_LIGHT, relief: 0.0055, grain: 16, mottle: 0.1,
  }));
}

// One precast panel of the boundary wall, four metres wide and three high.
export function createWallTexture() {
  const width = 1024;
  const rows = 768;
  const random = createRandom(31);
  const color = createLayer(width, rows, '#a5a49e');
  const height = createLayer(width, rows, 'rgb(150,150,150)');
  // The boards the concrete was poured against left faint seams and bolt holes.
  for (let y = 0; y < rows; y += rows / 3) {
    color.fillStyle = `rgba(${random() < 0.5 ? '40,40,36' : '235,232,220'},${0.03 + random() * 0.05})`;
    color.fillRect(0, y, width, rows / 3);
    height.fillStyle = 'rgb(122,122,122)';
    height.fillRect(0, y, width, 4);
    for (const x of [128, 384, 640, 896]) {
      for (const [ctx, style] of [[color, '#6f6e69'], [height, 'rgb(105,105,105)']]) {
        ctx.fillStyle = style;
        ctx.beginPath();
        ctx.arc(x, y + rows / 6, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Rain streaks from the top, damp and moss from the ground.
  for (let i = 0; i < 90; i++) {
    const length = 60 + random() ** 2 * 460;
    const fade = color.createLinearGradient(0, 0, 0, length);
    fade.addColorStop(0, `rgba(52,50,42,${0.08 + random() * 0.16})`);
    fade.addColorStop(1, 'rgba(52,50,42,0)');
    color.fillStyle = fade;
    color.fillRect(random() * width, 0, 3 + random() * 16, length);
  }
  const damp = color.createLinearGradient(0, rows, 0, rows * 0.7);
  damp.addColorStop(0, 'rgba(66,66,48,0.6)');
  damp.addColorStop(0.35, 'rgba(74,72,56,0.25)');
  damp.addColorStop(1, 'rgba(74,72,56,0)');
  color.fillStyle = damp;
  color.fillRect(0, 0, width, rows);
  for (let i = 0; i < 420; i++) {
    const [x, y, r] = [random() * width, rows - random() ** 3 * 150, 0.6 + random() * 1.8];
    color.fillStyle = `rgba(74,86,44,${0.15 + random() * 0.3})`;
    color.fillRect(x, y, r * 2, r * 2);
  }
  return repeating(bake({
    seed: 32, color, height, light: WALL_LIGHT, relief: 0.01, grain: 9, mottle: 0.1,
  }));
}

// The materials for the props in one picture, one per quarter, so that they can all be
// drawn together. Each covers one square metre, and the quarter at [1, 0] is free.
export const PROP_QUARTERS = { wood: [0, 0], metal: [0, 1], concrete: [1, 1] };

export function createPropTexture() {
  const size = 1024;
  const half = size / 2;
  const random = createRandom(61);
  const color = createLayer(size, size, '#ffffff');
  const height = createLayer(size, size, 'rgb(150,150,150)');
  const quarter = (name, draw) => {
    for (const ctx of [color, height]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(PROP_QUARTERS[name][0] * half, PROP_QUARTERS[name][1] * half, half, half);
      ctx.clip();
      ctx.translate(PROP_QUARTERS[name][0] * half, PROP_QUARTERS[name][1] * half);
    }
    draw();
    color.restore();
    height.restore();
  };

  // Weathered pine, with the grain running left to right.
  quarter('wood', () => {
    color.fillStyle = '#a5845a';
    color.fillRect(0, 0, half, half);
    for (let i = 0; i < 260; i++) {
      const y = random() * half;
      const bend = (random() - 0.5) * 14;
      const dark = random() < 0.6;
      for (const [ctx, style] of [
        [color, dark ? `rgba(74,48,24,${0.1 + random() * 0.25})` : `rgba(214,184,140,${0.1 + random() * 0.2})`],
        [height, dark ? 'rgba(120,120,120,0.6)' : 'rgba(160,160,160,0.5)'],
      ]) {
        ctx.strokeStyle = style;
        ctx.lineWidth = 0.8 + (i % 3) * 0.6;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(half * 0.3, y + bend, half * 0.7, y - bend, half, y + bend * 0.4);
        ctx.stroke();
      }
    }
    for (let i = 0; i < 6; i++) {
      const [x, y] = [random() * half, random() * half];
      for (const [r, style] of [[11, 'rgba(84,54,28,0.35)'], [7, 'rgba(70,42,20,0.6)'], [3, 'rgba(48,28,14,0.8)']]) {
        color.fillStyle = style;
        color.beginPath();
        color.ellipse(x, y, r * 1.7, r, 0, 0, Math.PI * 2);
        color.fill();
      }
    }
  });

  // Dull grey metal.
  quarter('metal', () => {
    color.fillStyle = '#c4c6c8';
    color.fillRect(0, 0, half, half);
    for (let i = 0; i < 120; i++) {
      color.fillStyle = `rgba(${random() < 0.5 ? '70,72,74' : '240,240,240'},${random() * 0.1})`;
      color.fillRect(random() * half, 0, 1 + random() * 14, half);
    }
    for (let i = 0; i < 40; i++) {
      const points = crackPoints(random, random() * half, random() * half, random() * 6, 2, 6 + random() * 18);
      strokeLine(color, points, `rgba(246,246,246,${0.1 + random() * 0.25})`, 1);
    }
  });

  // Curbstones, coping and posts: concrete with visible stones in it.
  quarter('concrete', () => {
    color.fillStyle = '#b3b1a9';
    color.fillRect(0, 0, half, half);
    for (let i = 0; i < 5200; i++) {
      const tone = 118 + random() * 96;
      color.fillStyle = `rgba(${tone},${tone - 2},${tone - 9},0.5)`;
      color.fillRect(random() * half, random() * half, 1 + random() * 2.4, 1 + random() * 2.4);
    }
    for (let i = 0; i < 70; i++) {
      const [x, y, r] = [random() * half, random() * half, 1 + random() * 2.2];
      for (const [ctx, style] of [[color, 'rgba(84,80,70,0.55)'], [height, 'rgb(122,122,122)']]) {
        ctx.fillStyle = style;
        ctx.fillRect(x, y, r, r);
      }
    }
  });

  return bake({ seed: 62, color, height, light: WALL_LIGHT, relief: 0.01, grain: 8, mottle: 0.07 });
}

// Things painted on or set into the road, in one picture with see-through gaps.
// Each is [x, y, width, height] in pixels.
export const DECALS = {
  dash: [0, 0, 1024, 80],
  crack: [0, 96, 1024, 400],
  patch: [0, 512, 500, 500],
  manhole: [512, 512, 256, 256],
  drain: [768, 512, 256, 128],
};

export function createDecalTexture() {
  const size = 1024;
  const random = createRandom(71);
  const color = createLayer(size, size, '#4b4d50');
  const height = createLayer(size, size, 'rgb(150,150,150)');
  const alpha = createLayer(size, size, '#000');

  // A painted line, worn through where tyres cross it.
  const [, , dashWidth, dashHeight] = DECALS.dash;
  color.fillStyle = '#d6d2c2';
  color.fillRect(0, 0, dashWidth, dashHeight + 8);
  alpha.fillStyle = 'rgb(232,232,232)';
  alpha.fillRect(6, 6, dashWidth - 12, dashHeight - 12);
  for (let i = 0; i < 2600; i++) {
    const wear = random() < 0.5 ? random() : 0.5 + (random() - 0.5) * 0.5;
    alpha.fillStyle = `rgba(0,0,0,${0.25 + random() * 0.6})`;
    alpha.fillRect(wear * dashWidth, random() * dashHeight, 1 + random() * 6, 1 + random() * 4);
  }

  // A branching crack.
  const [, crackTop, crackWidth, crackHeight] = DECALS.crack;
  alpha.save();
  alpha.beginPath();
  alpha.rect(4, crackTop + 4, crackWidth - 8, crackHeight - 8);
  alpha.clip();
  color.fillStyle = '#252628';
  color.fillRect(0, crackTop - 8, crackWidth, crackHeight + 16);
  const trunk = [];
  for (let x = 10, y = crackTop + crackHeight / 2; x < crackWidth - 10; x += 12) {
    y += (random() - 0.5) * 24 + (crackTop + crackHeight / 2 - y) * 0.03;
    trunk.push([x, y]);
  }
  strokeLine(alpha, trunk, 'rgb(215,215,215)', 4.5);
  for (let i = 5; i < trunk.length - 5; i += 8) {
    const side = random() < 0.5 ? -1 : 1;
    const branch = crackPoints(random, ...trunk[i], side * (0.6 + random() * 0.7), 5 + random() * 11, 12);
    strokeLine(alpha, branch, 'rgb(180,180,180)', 2.6);
  }
  alpha.restore();

  // A square of newer, darker asphalt with a sealed edge.
  const [patchX, patchY, patchSize] = DECALS.patch;
  color.fillStyle = '#434547';
  color.fillRect(patchX, patchY - 6, patchSize + 6, patchSize + 12);
  for (let i = 0; i < 9000; i++) {
    const tone = 46 + random() * 44;
    color.fillStyle = `rgb(${tone},${tone + 1},${tone + 3})`;
    color.fillRect(patchX + random() * patchSize, patchY + random() * patchSize, 1 + random() * 2.5, 1 + random() * 2.5);
  }
  const edge = [];
  const corner = (t) => [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]][t];
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i < 24; i++) {
      const [ax, ay] = corner(s);
      const [bx, by] = corner(s + 1);
      const at = (a, b) => 16 + (a + ((b - a) * i) / 24) * (patchSize - 32) + (random() - 0.5) * 7;
      edge.push([patchX + at(ax, bx), patchY + at(ay, by)]);
    }
  }
  edge.push(edge[0]);
  alpha.fillStyle = 'rgb(225,225,225)';
  alpha.beginPath();
  for (const point of edge) alpha.lineTo(...point);
  alpha.fill();
  strokeLine(alpha, edge, 'rgb(245,245,245)', 14);
  strokeLine(color, edge, '#2a2b2d', 14);

  // An iron cover with a raised pattern, in a concrete-colored ring.
  const [coverX, coverY, coverSize] = DECALS.manhole;
  const centre = [coverX + coverSize / 2, coverY + coverSize / 2];
  const disc = (ctx, r, style) => {
    ctx.fillStyle = style;
    ctx.beginPath();
    ctx.arc(...centre, r, 0, Math.PI * 2);
    ctx.fill();
  };
  color.fillStyle = '#6f6e69';
  color.fillRect(coverX, coverY, coverSize, coverSize);
  disc(alpha, 122, '#fff');
  disc(color, 108, '#26272a');
  disc(height, 108, 'rgb(90,90,90)');
  disc(color, 103, '#5a5650');
  disc(height, 103, 'rgb(140,140,140)');
  for (let row = -6; row <= 6; row++) {
    for (let col = -6; col <= 6; col++) {
      const [dx, dy] = [col * 15, row * 15];
      if (Math.hypot(dx, dy) > 90) continue;
      const [w, h] = (row + col) % 2 ? [11, 5] : [5, 11];
      color.fillStyle = '#77716a';
      color.fillRect(centre[0] + dx - w / 2, centre[1] + dy - h / 2, w, h);
      height.fillStyle = 'rgb(182,182,182)';
      height.fillRect(centre[0] + dx - w / 2, centre[1] + dy - h / 2, w, h);
    }
  }
  for (const dx of [-62, 62]) {
    color.fillStyle = '#131415';
    color.fillRect(centre[0] + dx - 8, centre[1] - 5, 16, 10);
  }

  // A drain grate.
  const [drainX, drainY, drainWidth, drainHeight] = DECALS.drain;
  alpha.fillStyle = '#fff';
  alpha.fillRect(drainX + 6, drainY + 6, drainWidth - 12, drainHeight - 12);
  color.fillStyle = '#57544f';
  color.fillRect(drainX, drainY, drainWidth, drainHeight);
  height.fillStyle = 'rgb(165,165,165)';
  height.fillRect(drainX + 6, drainY + 6, drainWidth - 12, drainHeight - 12);
  for (let x = drainX + 20; x < drainX + drainWidth - 22; x += 17) {
    color.fillStyle = '#0d0e0f';
    color.fillRect(x, drainY + 18, 9, drainHeight - 36);
    height.fillStyle = 'rgb(100,100,100)';
    height.fillRect(x, drainY + 18, 9, drainHeight - 36);
  }

  return bake({
    seed: 72, color, height, alpha, light: GROUND_LIGHT, relief: 0.009, grain: 10, mottle: 0.08,
  });
}

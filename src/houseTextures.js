// The textures on the houses. Light and shade that a flat surface can't have, such as the
// edges of bricks and roof tiles, is painted in, which costs nothing to draw.
import { createRandom } from './random.js';
import { createCanvas, surface, toTexture } from './textures.js';

const SIZE = 1024;

// One brick or roof tile with a lit top edge and a dark bottom edge. It is drawn again
// on the other side when it crosses the right edge, so that the texture repeats.
function drawTile(ctx, size, x, y, w, h, color, bevel) {
  for (const left of x + w > size ? [x, x - size] : [x]) {
    ctx.fillStyle = color;
    ctx.fillRect(left, y, w, h);
    ctx.fillStyle = 'rgba(255,240,220,0.16)';
    ctx.fillRect(left, y, w, bevel);
    ctx.fillStyle = 'rgba(20,8,4,0.28)';
    ctx.fillRect(left, y + h - bevel, w, bevel);
    ctx.fillRect(left + w - bevel, y, bevel, h);
  }
}

// 12 bricks by 36 rows covers 2.7 metres with bricks of the usual size.
function drawBricks(ctx, size, random) {
  const w = size / 12;
  const h = size / 36;
  for (let row = 0; row < 36; row++) {
    for (let col = 0; col < 12; col++) {
      const burnt = random() < 0.08;
      const lightness = burnt ? 30 + random() * 6 : 38 + random() * 11;
      const color = `hsl(${9 + random() * 12} ${burnt ? 16 : 26 + random() * 13}% ${lightness}%)`;
      drawTile(ctx, size, (col + (row % 2) / 2) * w + 2, row * h + 2, w - 4, h - 4, color, 2);
    }
  }
  // Pits and pale mineral marks.
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = random() < 0.7 ? 'rgba(30,14,8,0.3)' : 'rgba(235,220,205,0.22)';
    ctx.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 2);
  }
}

// Rough render: thousands of small bumps, each lit from above, and a few fine cracks.
function drawPlaster(ctx, size, random) {
  for (let i = 0; i < 15000; i++) {
    const [x, y, r] = [random() * size, random() * size, 1 + random() * 2.5];
    ctx.fillStyle = 'rgba(70,60,45,0.1)';
    ctx.fillRect(x, y + r / 2, r * 1.5, r);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y - r / 2, r * 1.5, r);
  }
  ctx.strokeStyle = 'rgba(70,62,50,0.3)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    let x = size * (0.2 + random() * 0.6);
    let y = size * (0.1 + random() * 0.4);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let step = 0; step < 14; step++) ctx.lineTo((x += (random() - 0.5) * 22), (y += random() * 18));
    ctx.stroke();
  }
}

// Pale, because each house colors its own roof. 10 tiles by 8 rows covers 2.4 metres.
function drawRoofTiles(ctx, size, random) {
  const w = size / 10;
  const h = size / 8;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 10; col++) {
      const x = (col + (row % 2) / 2) * w + 2;
      drawTile(ctx, size, x, row * h, w - 4, h, `hsl(30 6% ${66 + random() * 22}%)`, 4);
    }
    // The row above overlaps this one and keeps it in shade.
    const shade = ctx.createLinearGradient(0, row * h, 0, (row + 0.35) * h);
    shade.addColorStop(0, 'rgba(0,0,0,0.4)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, row * h, size, h * 0.35);
  }
  // Lichen, kept away from the edges so that the texture repeats.
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = random() < 0.5 ? 'rgba(120,125,80,0.25)' : 'rgba(235,235,220,0.22)';
    ctx.beginPath();
    ctx.arc(12 + random() * (size - 24), 12 + random() * (size - 24), 2 + random() * 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Doors and windows share one picture. Each cell is x, y, width, height in pixels.
const SHEET = { width: 1280, height: 640 };
const CELLS = {
  window0: [0, 0, 320, 400],
  window1: [320, 0, 320, 400],
  window2: [640, 0, 320, 400],
  door: [960, 0, 304, 640],
};
// The same cells as texture coordinates, inset a little so that neighbours don't bleed in.
export const OPENING_CELLS = Object.fromEntries(
  Object.entries(CELLS).map(([name, [x, y, w, h]]) => [name, [
    (x + 2) / SHEET.width,
    1 - (y + h - 2) / SHEET.height,
    (w - 4) / SHEET.width,
    (h - 4) / SHEET.height,
  ]]),
);

function gradient(ctx, from, to, stops) {
  const g = ctx.createLinearGradient(...from, ...to);
  stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
  return g;
}

function drawCurtain(ctx, x, w, h) {
  for (let i = 0; i < w; i += 2) {
    const fold = 58 + 16 * Math.sin(i / 5) + 5 * Math.sin(i / 2.3);
    ctx.fillStyle = `hsl(38 18% ${fold}%)`;
    ctx.fillRect(x + i, 0, 2, h);
  }
}

function drawWindow(ctx, w, h, variant) {
  // The room behind the glass.
  ctx.fillStyle = gradient(ctx, [0, 0], [0, h], ['#1c2226', '#2c3234', '#3a3a36']);
  ctx.fillRect(0, 0, w, h);
  if (variant === 0) {
    drawCurtain(ctx, 0, 84, h);
    drawCurtain(ctx, w - 84, 84, h);
  } else if (variant === 1) {
    for (let y = 0; y < h * 0.58; y += 11) {
      ctx.fillStyle = '#c4bfb0';
      ctx.fillRect(0, y, w, 8);
      ctx.fillStyle = '#8d897d';
      ctx.fillRect(0, y + 8, w, 3);
    }
  } else {
    drawCurtain(ctx, 0, 118, h);
  }

  // The sky and the houses opposite, reflected in the glass.
  ctx.fillStyle = gradient(ctx, [0, 0], [w * 0.3, h],
    ['rgba(190,216,230,0.62)', 'rgba(165,195,212,0.42)', 'rgba(70,85,95,0.3)', 'rgba(50,58,62,0.4)']);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  for (const [x, width] of [[0.18, 0.2], [0.44, 0.07]]) {
    ctx.beginPath();
    ctx.moveTo(w * x + h * 0.35, 0);
    ctx.lineTo(w * (x + width) + h * 0.35, 0);
    ctx.lineTo(w * (x + width) - h * 0.1, h);
    ctx.lineTo(w * x - h * 0.1, h);
    ctx.fill();
  }

  // The frame, with the shadow it throws on the glass.
  const bars = [
    [0, 0, w, 24], [0, h - 28, w, 28], [0, 0, 24, h], [w - 24, 0, 24, h],
    [w / 2 - 12, 0, 24, h], [0, h * 0.34, w, 16],
  ];
  ctx.fillStyle = 'rgba(8,12,16,0.45)';
  for (const [x, y, bw, bh] of bars) ctx.fillRect(x + 5, y + 7, bw, bh);
  for (const [x, y, bw, bh] of bars) {
    ctx.fillStyle = '#e9e6dc';
    ctx.fillRect(x, y, bw, bh);
  }
  ctx.fillStyle = 'rgba(60,58,50,0.35)';
  for (const [x, y, bw, bh] of bars) {
    if (bw > bh) ctx.fillRect(x, y + bh - 3, bw, 3);
    else ctx.fillRect(x + bw - 3, y, 3, bh);
  }
  // Shade from the wall above.
  ctx.fillStyle = gradient(ctx, [0, 0], [0, 46], ['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']);
  ctx.fillRect(0, 0, w, 46);
}

// Pale, because each house paints its own door.
function drawDoor(ctx, w, h) {
  ctx.fillStyle = '#e6e6e6';
  ctx.fillRect(0, 0, w, h);
  const random = createRandom(9);
  for (let i = 0; i < 240; i++) { // wood grain under the paint
    ctx.fillStyle = `rgba(0,0,0,${random() * 0.06})`;
    ctx.fillRect(random() * w, random() * h, 1.5, 60 + random() * 200);
  }
  for (const [y, height] of [[44, 130], [214, 180], [434, 150]]) {
    for (const x of [38, w / 2 + 14]) {
      const width = w / 2 - 52;
      const glass = y === 44;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - 5, y - 5, width + 10, height + 10);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(x, y, width + 5, height + 5);
      ctx.fillStyle = glass
        ? gradient(ctx, [x, y], [x + width, y + height], ['#c8d4da', '#59656c', '#2a3135'])
        : gradient(ctx, [x, y], [x, y + height], ['#c9c9c9', '#dedede']);
      ctx.fillRect(x, y, width, height);
    }
  }
  ctx.fillStyle = '#2a2a2a'; // the letter box
  ctx.fillRect(w / 2 - 44, 402, 88, 18);
  ctx.fillStyle = gradient(ctx, [0, h - 90], [0, h], ['rgba(50,40,30,0)', 'rgba(50,40,30,0.4)']);
  ctx.fillRect(0, h - 90, w, 90);
  ctx.fillStyle = gradient(ctx, [0, 0], [0, 50], ['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)']);
  ctx.fillRect(0, 0, w, 50);
}

function createOpeningsTexture() {
  const [canvas, ctx] = createCanvas(SHEET.width, SHEET.height);
  Object.entries(CELLS).forEach(([name, [x, y, w, h]], i) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x, y);
    if (name === 'door') drawDoor(ctx, w, h);
    else drawWindow(ctx, w, h, i);
    ctx.restore();
  });
  return toTexture(canvas);
}

export function createHouseTextures() {
  return {
    brick: surface(1, '#a89c8c', 22, drawBricks, SIZE),
    plaster: surface(2, '#e6e2d8', 12, drawPlaster, SIZE),
    roof: surface(6, '#77736e', 20, drawRoofTiles, SIZE),
    openings: createOpeningsTexture(),
  };
}

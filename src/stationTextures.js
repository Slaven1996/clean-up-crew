// Textures for the subway station, drawn in code. The repeating ones cover 4 by 4 metres.
// Everything that isn't repeated, such as posters and the side of the train, is in one
// picture, so that all of it together takes one draw call.
import { createRandom } from './random.js';
import { createCanvas, surface, toTexture } from './textures.js';

const FONT = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
const GREEN = '#1f5a4c';
const CREAM = '#f3ecd8';

// Glazed wall tiles with a green skirting and a green stripe, from floor to ceiling.
export function createTileTexture() {
  return surface(301, '#aaa595', 7, (ctx, size, random) => {
    const metre = size / 4;
    const tile = (x, y, w, h, [r, g, b]) => {
      const tone = 0.93 + random() * 0.1;
      ctx.fillStyle = `rgb(${r * tone},${g * tone},${b * tone})`;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(x + 1, y + 1, w - 2, 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 1, y + h - 2.5, w - 2, 1.5);
    };
    // Rows are counted from the ceiling, at the top of the picture.
    const width = metre / 5;
    const height = metre / 10;
    for (let row = 0; row < 37; row++) {
      const stripe = row >= 9 && row <= 11;
      const thin = row === 8 || row === 12;
      const color = stripe ? [38, 104, 88] : thin ? [196, 168, 104] : [231, 227, 212];
      const shift = row % 2 ? width / 2 : 0;
      for (let column = 0; column < 20; column++) {
        const x = column * width + shift;
        tile(x, row * height, width, height, color);
        if (x + width > size) tile(x - size, row * height, width, height, color);
      }
    }
    for (let column = 0; column < 10; column++) {
      tile(column * width * 2, 37 * height, width * 2, height * 3, [34, 78, 68]);
    }
  }, 1024);
}

// Polished stone slabs full of small chips.
export function createSlabTexture() {
  return surface(302, '#aca79b', 8, (ctx, size, random) => {
    const slab = size / 8;
    for (let x = 0; x < 8; x++) {
      for (let y = 0; y < 8; y++) {
        ctx.fillStyle = random() < 0.5 ? `rgba(0,0,0,${random() * 0.07})` : `rgba(255,255,255,${random() * 0.09})`;
        ctx.fillRect(x * slab, y * slab, slab, slab);
      }
    }
    const chips = ['#7d776b', '#d8d3c6', '#8f6f58', '#5e605c', '#c2b8a2'];
    for (let i = 0; i < 15000; i++) {
      ctx.globalAlpha = 0.35 + random() * 0.45;
      ctx.fillStyle = chips[i % chips.length];
      ctx.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 3);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = 'rgba(58,54,46,0.6)';
      ctx.fillRect(i * slab, 0, 2, size);
      ctx.fillRect(0, i * slab, size, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(i * slab + 2, 0, 1, size);
      ctx.fillRect(0, i * slab + 2, size, 1);
    }
  }, 1024);
}

// Bare concrete with the marks of the boards it was poured in.
export function createConcreteTexture() {
  return surface(303, '#b9b5aa', 12, (ctx, size, random) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = `rgba(0,0,0,${random() * 0.07})`;
      ctx.fillRect(0, (i * size) / 8, size, size / 8);
      ctx.fillStyle = 'rgba(50,46,38,0.3)';
      ctx.fillRect(0, (i * size) / 8, size, 1.5);
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(60,56,48,${0.15 + random() * 0.3})`;
      ctx.beginPath();
      ctx.arc(random() * size, random() * size, 0.6 + random() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

const PICTURES_SIZE = 2048;

// To add a poster or a sign, add an entry here and hang it in src/places/subwayStation.js.
//
//   area  where it is in the texture, as [x, y, width, height] in pixels
//   size  how large it is in the station, as [width, height] in metres
//   draw  paints it
export const PICTURES = {
  trainSide: { area: [0, 0, 1536, 840], size: [5.5, 3], draw: drawTrainSide },
  trainFront: { area: [1536, 0, 512, 480], size: [3.2, 3], draw: drawTrainFront },
  map: { area: [1536, 480, 512, 384], size: [1.6, 1.2], draw: drawMap },
  name: { area: [0, 840, 1024, 160], size: [3.2, 0.5], draw: drawName },
  exit: { area: [1024, 864, 512, 72], size: [2.1, 0.3], draw: (ctx, w, h) => drawAheadSign(ctx, w, h, '#1d6b45', 'EXIT') },
  trains: { area: [1024, 936, 512, 72], size: [2.1, 0.3], draw: (ctx, w, h) => drawAheadSign(ctx, w, h, '#20262c', 'TO THE TRAINS') },
  crewPoster: { area: [0, 1010, 384, 512], size: [1.2, 1.6], draw: drawCrewPoster },
  coastPoster: { area: [384, 1010, 384, 512], size: [1.2, 1.6], draw: drawCoastPoster },
  marketPoster: { area: [768, 1010, 384, 512], size: [1.2, 1.6], draw: drawMarketPoster },
  tidyPoster: { area: [1152, 1010, 384, 512], size: [1.2, 1.6], draw: drawTidyPoster },
  tickets: { area: [1536, 1010, 256, 512], size: [0.9, 1.8], draw: drawTicketMachine },
  snacks: { area: [1792, 1010, 256, 512], size: [0.9, 1.8], draw: drawSnackMachine },
  booth: { area: [0, 1530, 1024, 500], size: [3, 1.46], draw: drawBooth },
  closed: { area: [1024, 1530, 512, 200], size: [1.8, 0.7], draw: drawClosedSign },
  tactile: { area: [1024, 1740, 128, 128], size: [0.5, 0.5], draw: drawTactile },
  clock: { area: [1160, 1740, 200, 200], size: [0.6, 0.6], draw: drawClock },
  daylight: { area: [1540, 1530, 64, 64], size: [5, 4.4], draw: (ctx, w, h) => fill(ctx, gradient(ctx, 0, 0, 0, h, '#a9d3ee', '#f3f6ee'), 0, 0, w, h) },
};

// The corners of a picture in texture coordinates. Stays clear of the pictures next to it.
export function pictureArea(name) {
  const [x, y, w, h] = PICTURES[name].area;
  const edge = 1.5;
  return {
    u0: (x + edge) / PICTURES_SIZE, u1: (x + w - edge) / PICTURES_SIZE,
    v0: 1 - (y + h - edge) / PICTURES_SIZE, v1: 1 - (y + edge) / PICTURES_SIZE,
  };
}

export function createPicturesTexture() {
  const [canvas, ctx] = createCanvas(PICTURES_SIZE);
  for (const { area: [x, y, w, h], draw } of Object.values(PICTURES)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x, y);
    draw(ctx, w, h, createRandom(x + y + 7));
    ctx.restore();
  }
  return toTexture(canvas);
}

function fill(ctx, style, x, y, w, h, radius = 0) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function circle(ctx, style, x, y, r) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function shape(ctx, style, points) {
  ctx.fillStyle = style;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

function write(ctx, text, x, y, size, style, maxWidth, align = 'center') {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = style;
  ctx.fillText(text, x, y, maxWidth);
}

function gradient(ctx, x0, y0, x1, y1, ...colors) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

// A window into the lit train, with a pale reflection across the glass.
function drawTrainWindow(ctx, x, y, w, h) {
  fill(ctx, '#23282c', x - 9, y - 9, w + 18, h + 18, 26);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.clip();
  fill(ctx, gradient(ctx, 0, y, 0, y + h, '#f0e6c6', '#c9bd9c', '#6f6a5c'), x, y, w, h);
  fill(ctx, '#fffbe8', x, y + 12, w, 12); // lamps
  fill(ctx, '#8b9691', x + w * 0.12, y + 40, w * 0.76, h * 0.42, 8); // the window behind it
  fill(ctx, '#2a3135', x + w * 0.14, y + 46, w * 0.72, h * 0.42 - 12, 6);
  for (let seat = x + 6; seat < x + w; seat += 92) fill(ctx, '#2c6a5c', seat, y + h * 0.66, 82, h, 14);
  for (const pole of [0.22, 0.78]) fill(ctx, '#d9b64a', x + w * pole, y, 7, h);
  shape(ctx, 'rgba(255,255,255,0.13)', [
    [x + w * 0.15, y + h], [x + w * 0.5, y], [x + w * 0.72, y], [x + w * 0.37, y + h],
  ]);
  ctx.restore();
}

// One third of a car: a double door between two windows. 5.5 by 3 metres.
function drawTrainSide(ctx, w, h, random) {
  fill(ctx, gradient(ctx, 0, 0, 0, h, '#c3c9cb', '#dde1e1', '#b9bfc1', '#a3a9ab'), 0, 0, w, h);
  for (let i = 0; i < 500; i++) { // brushed steel
    fill(ctx, `rgba(${random() < 0.5 ? '255,255,255' : '40,46,50'},${random() * 0.07})`, 0, random() * h, w, 1 + random() * 2);
  }
  for (let y = h * 0.66; y < h * 0.96; y += 17) { // ribs below the windows
    fill(ctx, 'rgba(40,46,50,0.2)', 0, y, w, 3);
    fill(ctx, 'rgba(255,255,255,0.35)', 0, y + 3, w, 2);
  }
  fill(ctx, GREEN, 0, h * 0.075, w, h * 0.055);
  fill(ctx, '#d9b64a', 0, h * 0.135, w, h * 0.014);
  fill(ctx, GREEN, 0, h * 0.595, w, h * 0.045);
  fill(ctx, '#2b3034', 0, h * 0.965, w, h * 0.035);
  for (const x of [70, w - 70 - 420]) drawTrainWindow(ctx, x, h * 0.2, 420, h * 0.345);

  const door = 400;
  const left = (w - door) / 2;
  fill(ctx, '#2b3034', left - 10, h * 0.155, door + 20, h * 0.81, 18);
  for (const side of [0, 1]) {
    const x = left + side * (door / 2) + 2;
    const leaf = door / 2 - 4;
    fill(ctx, gradient(ctx, x, 0, x + leaf, 0, '#b4babc', '#d9dddd', '#aab0b2'), x, h * 0.165, leaf, h * 0.785, 10);
    fill(ctx, '#d9b64a', side ? x : x + leaf - 12, h * 0.165, 12, h * 0.785);
    drawTrainWindow(ctx, x + 34, h * 0.215, leaf - 68, h * 0.34);
  }
  write(ctx, 'CITY LINE', w * 0.17, h * 0.81, 46, 'rgba(31,90,76,0.85)', 300);
  for (const x of [1, w - 4]) fill(ctx, 'rgba(30,36,40,0.45)', x, 0, 3, h);
}

function drawTrainFront(ctx, w, h) {
  fill(ctx, gradient(ctx, 0, 0, 0, h, '#2a6f5e', GREEN, '#174438'), 0, 0, w, h);
  fill(ctx, '#d9b64a', 0, h * 0.62, w, h * 0.03);
  fill(ctx, '#15191c', w * 0.07, h * 0.2, w * 0.86, h * 0.38, 26);
  shape(ctx, 'rgba(255,255,255,0.12)', [[w * 0.2, h * 0.58], [w * 0.4, h * 0.2], [w * 0.55, h * 0.2], [w * 0.35, h * 0.58]]);
  fill(ctx, '#15191c', w * 0.25, h * 0.06, w * 0.5, h * 0.1, 8);
  write(ctx, 'DEPOT', w / 2, h * 0.113, 40, '#ffc24a', w * 0.4);
  for (const x of [0.16, 0.84]) {
    circle(ctx, '#0f1315', w * x, h * 0.75, 36);
    circle(ctx, '#fff7d6', w * x, h * 0.75, 27);
    circle(ctx, '#7e2420', w * x, h * 0.9, 14);
  }
}

function drawName(ctx, w, h) {
  fill(ctx, CREAM, 0, 0, w, h);
  fill(ctx, GREEN, 8, 8, w - 16, h - 16, 6);
  fill(ctx, '#d9b64a', 16, 16, w - 32, h - 32, 4);
  fill(ctx, GREEN, 19, 19, w - 38, h - 38, 3);
  write(ctx, 'MILL LANE', w / 2, h / 2 + 5, 112, CREAM, w - 120);
}

// A sign with an arrow at each end that points straight ahead.
function drawAheadSign(ctx, w, h, color, text) {
  fill(ctx, color, 0, 0, w, h);
  const arrow = [[0, -24], [22, 0], [8, 0], [8, 22], [-8, 22], [-8, 0], [-22, 0]];
  for (const x of [46, w - 46]) shape(ctx, '#ffffff', arrow.map(([dx, dy]) => [x + dx, h / 2 + dy]));
  write(ctx, text, w / 2, h / 2 + 3, 52, '#ffffff', w - 170);
}

function drawMap(ctx, w, h) {
  fill(ctx, '#f7f4ea', 0, 0, w, h);
  fill(ctx, GREEN, 0, 0, w, 56);
  write(ctx, 'CITY LINE', 22, 31, 38, CREAM, 300, 'left');
  shape(ctx, '#bcd9e6', [[0, 330], [150, 290], [320, 320], [w, 250], [w, h], [0, h]]); // the sea
  const lines = [
    ['#1f7a63', [[40, 120], [150, 120], [240, 200], [400, 200], [470, 270]]],
    ['#d2622e', [[80, 320], [150, 240], [240, 200], [300, 130], [470, 110]]],
  ];
  for (const [color, points] of lines) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 11;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const point of points) ctx.lineTo(...point);
    ctx.stroke();
    for (const [x, y] of points) {
      circle(ctx, '#20262c', x, y, 11);
      circle(ctx, '#ffffff', x, y, 7);
    }
  }
  write(ctx, 'Mill Lane', 256, 232, 26, '#20262c', 130, 'left');
  write(ctx, 'Harbor', 430, 300, 24, '#20262c', 90);
}

function drawCrewPoster(ctx, w, h) {
  fill(ctx, '#ffd21f', 0, 0, w, h);
  write(ctx, 'CLEAN-UP', w / 2, 66, 92, '#14202b', w - 40);
  write(ctx, 'CREW', w / 2, 142, 92, '#14202b', w - 40);
  // A bucket and a mop.
  fill(ctx, '#8a5a2c', w * 0.6, 188, 12, 210);
  shape(ctx, '#f4f1e8', [[w * 0.53, 390], [w * 0.7, 390], [w * 0.76, 448], [w * 0.47, 448]]);
  shape(ctx, '#2f6f9e', [[w * 0.2, 320], [w * 0.46, 320], [w * 0.42, 448], [w * 0.24, 448]]);
  fill(ctx, '#d8efe6', w * 0.19, 308, w * 0.28, 18, 9);
  fill(ctx, '#14202b', 0, 460, w, 52);
  write(ctx, 'WE MAKE IT SHINE', w / 2, 488, 36, '#ffd21f', w - 40);
}

function drawCoastPoster(ctx, w, h) {
  fill(ctx, gradient(ctx, 0, 0, 0, h * 0.6, '#f58a5b', '#fbd08a'), 0, 0, w, h);
  circle(ctx, '#fff1c4', w * 0.62, h * 0.42, 62);
  fill(ctx, gradient(ctx, 0, h * 0.5, 0, h, '#2c8c9a', '#14505f'), 0, h * 0.5, w, h * 0.5);
  for (let i = 0; i < 7; i++) fill(ctx, 'rgba(255,241,196,0.6)', w * 0.62 - 56 + i * 7, h * 0.52 + i * 16, 112 - i * 14, 5, 2);
  shape(ctx, '#f7f1e2', [[w * 0.24, h * 0.62], [w * 0.24, h * 0.36], [w * 0.42, h * 0.62]]);
  shape(ctx, '#7c2f23', [[w * 0.14, h * 0.64], [w * 0.46, h * 0.64], [w * 0.4, h * 0.7], [w * 0.19, h * 0.7]]);
  write(ctx, 'SEE THE COAST', w / 2, h * 0.84, 64, '#fff1c4', w - 40);
  write(ctx, '40 minutes by train', w / 2, h * 0.93, 32, '#fff1c4', w - 40);
}

function drawMarketPoster(ctx, w, h) {
  fill(ctx, '#f2ead6', 0, 0, w, h);
  write(ctx, 'MARKET DAY', w / 2, 60, 74, '#8c2f28', w - 40);
  for (let i = 0; i < 8; i++) fill(ctx, i % 2 ? '#f7f1e2' : '#b8433a', 32 + i * 40, 112, 40, 72, [0, 0, 20, 20]); // awning
  for (const [x, y, color] of [
    [92, 300, '#c8402f'], [160, 300, '#d9882d'], [228, 300, '#c8402f'], [296, 300, '#7f9d3a'],
    [126, 244, '#d9882d'], [194, 244, '#7f9d3a'], [262, 244, '#c8402f'],
  ]) {
    circle(ctx, color, x, y, 33);
    circle(ctx, 'rgba(255,255,255,0.3)', x - 10, y - 11, 9);
  }
  fill(ctx, '#9a6b3c', 44, 326, w - 88, 80, 4);
  fill(ctx, '#7d5229', 44, 362, w - 88, 7);
  write(ctx, 'Every Saturday', w / 2, 446, 48, '#3a2a1c', w - 60);
}

function drawTidyPoster(ctx, w, h) {
  fill(ctx, '#2c6a9a', 0, 0, w, h);
  circle(ctx, '#f4f1e8', w / 2, h * 0.4, 128);
  shape(ctx, '#2c6a9a', [[w * 0.36, h * 0.36], [w * 0.64, h * 0.36], [w * 0.6, h * 0.58], [w * 0.4, h * 0.58]]);
  fill(ctx, '#2c6a9a', w * 0.33, h * 0.31, w * 0.34, 14, 4);
  fill(ctx, '#2c6a9a', w * 0.46, h * 0.28, w * 0.08, 14, 4);
  write(ctx, 'KEEP IT TIDY', w / 2, h * 0.77, 76, '#ffffff', w - 40);
  write(ctx, 'Please use the bins', w / 2, h * 0.88, 36, '#cfe3f0', w - 40);
}

function drawTicketMachine(ctx, w, h) {
  fill(ctx, gradient(ctx, 0, 0, w, 0, '#184a3e', '#23705d', '#184a3e'), 0, 0, w, h);
  fill(ctx, CREAM, 0, 22, w, 60);
  write(ctx, 'TICKETS', w / 2, 54, 50, GREEN, w - 40);
  fill(ctx, '#0f1417', 30, 112, 196, 134, 10);
  fill(ctx, '#7fc7d8', 40, 122, 176, 114, 4);
  for (let i = 0; i < 6; i++) fill(ctx, i % 3 ? '#e9f6fa' : '#ffd21f', 50 + (i % 3) * 54, 136 + Math.floor(i / 3) * 48, 46, 38, 5);
  fill(ctx, '#c4c9ca', 34, 270, 84, 92, 6);
  for (let i = 0; i < 9; i++) fill(ctx, '#454c50', 42 + (i % 3) * 25, 279 + Math.floor(i / 3) * 27, 18, 20, 3);
  fill(ctx, '#0f1417', 146, 284, 74, 10, 3);
  fill(ctx, '#d9b64a', 146, 318, 74, 26, 4);
  fill(ctx, '#0f1417', 56, 398, 144, 52, 8);
}

function drawSnackMachine(ctx, w, h, random) {
  fill(ctx, gradient(ctx, 0, 0, w, 0, '#8c2f28', '#b8433a', '#8c2f28'), 0, 0, w, h);
  write(ctx, 'SNACKS', w * 0.42, 34, 46, '#ffe9b8', 150);
  fill(ctx, '#f6f3df', 18, 62, 166, 336, 6);
  const wrappers = ['#c8402f', '#d9a02d', '#2c6a9a', '#3d8a5a', '#7a4b8c'];
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 4; column++) {
      fill(ctx, wrappers[Math.floor(random() * wrappers.length)], 26 + column * 39, 72 + row * 55, 31, 40, 5);
    }
    fill(ctx, '#7d8284', 18, 114 + row * 55, 166, 5);
  }
  shape(ctx, 'rgba(255,255,255,0.16)', [[40, 398], [110, 62], [160, 62], [90, 398]]);
  fill(ctx, '#20262c', 198, 120, 42, 62, 5);
  fill(ctx, '#d9b64a', 206, 206, 26, 8, 2);
  fill(ctx, '#20262c', 28, 424, 146, 54, 6);
}

function drawBooth(ctx, w, h) {
  fill(ctx, '#33281e', 0, 0, w, h);
  fill(ctx, gradient(ctx, 0, 0, 0, h, '#e8d6a6', '#a88f62'), 26, 84, w - 52, h - 110, 6);
  fill(ctx, '#7b6646', 26, 330, w - 52, h - 356);
  for (let i = 0; i < 9; i++) fill(ctx, ['#8c2f28', '#2c6a9a', '#3d8a5a'][i % 3], 640 + i * 32, 150, 24, 74, 3); // folders
  fill(ctx, '#5a4428', 620, 224, 320, 10);
  circle(ctx, '#f4f1e8', 190, 170, 44); // clock
  fill(ctx, '#20262c', 187, 138, 5, 34);
  fill(ctx, '#20262c', 187, 168, 26, 5);
  fill(ctx, '#2b3034', 420, 250, 130, 84, 6); // screen
  for (const x of [342, 676]) fill(ctx, '#33281e', x, 84, 14, h - 110);
  shape(ctx, 'rgba(255,255,255,0.15)', [[110, h - 26], [290, 84], [420, 84], [240, h - 26]]);
  shape(ctx, 'rgba(255,255,255,0.1)', [[720, h - 26], [900, 84], [960, 84], [780, h - 26]]);
  fill(ctx, GREEN, 0, 0, w, 66);
  write(ctx, 'INFORMATION', w / 2, 37, 54, CREAM, w - 100);
}

function drawClosedSign(ctx, w, h) {
  fill(ctx, '#ffd21f', 0, 0, w, h);
  fill(ctx, '#14202b', 10, 10, w - 20, h - 20, 8);
  fill(ctx, '#ffd21f', 17, 17, w - 34, h - 34, 5);
  write(ctx, 'STATION CLOSED', w / 2, 74, 70, '#14202b', w - 60);
  write(ctx, 'for cleaning', w / 2, 138, 50, '#14202b', w - 60);
}

// The bumpy yellow tiles along a platform's edge.
function drawTactile(ctx, w, h) {
  fill(ctx, '#d8ab2c', 0, 0, w, h);
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      circle(ctx, 'rgba(80,56,8,0.5)', 18 + x * 31, 18 + y * 31, 10);
      circle(ctx, '#efc748', 16 + x * 31, 16 + y * 31, 9);
    }
  }
  fill(ctx, 'rgba(70,50,10,0.5)', 0, 0, w, 3);
  fill(ctx, 'rgba(70,50,10,0.5)', 0, 0, 3, h);
}

function drawClock(ctx, w, h) {
  fill(ctx, '#20262c', 0, 0, w, h);
  circle(ctx, '#f7f4ea', w / 2, h / 2, w * 0.44);
  ctx.translate(w / 2, h / 2);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    fill(ctx, '#20262c', -3, -w * 0.4, 6, i % 3 === 2 ? 20 : 11);
  }
  for (const [turn, length, width] of [[-1.05, 46, 9], [0.95, 66, 6]]) {
    ctx.save();
    ctx.rotate(turn);
    fill(ctx, '#20262c', -width / 2, -length, width, length + 10, 3);
    ctx.restore();
  }
}

// Textures for the market square, drawn in code: the cobbles, the leaves of the trees, and
// one picture that holds every shop sign, poster, clock face and pool of water.
import { createCanvas, surface, toTexture } from './textures.js';

const COLUMNS = 20;
const ROWS = 24; // an even number, because every other row is shifted

// Four by four metres of cobbles. The light comes from the left and the bottom of the
// picture, which on the ground is where the sun stands in world.js.
export function createCobbleTexture() {
  return surface(81, '#5d584e', 16, (ctx, size, random) => {
    const w = size / COLUMNS;
    const h = size / ROWS;
    const stone = (x, y, inset, radius, style) => {
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, radius);
      ctx.fill();
    };
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const x = (column + (row % 2) / 2) * w;
        const y = row * h;
        const tone = 128 + random() * 44;
        const warm = random() * 14;
        const color = (light) => `rgb(${(tone + warm) * light},${(tone + warm * 0.5) * light},${(tone - 6) * light})`;
        const [dx, dy] = [(random() - 0.5) * 2, (random() - 0.5) * 2];
        // The half stone at the end of a shifted row comes back on the left.
        for (const left of x + w > size ? [x, x - size] : [x]) {
          stone(left + dx + 1.5, y + dy - 1.5, 3, 9, color(0.66));
          stone(left + dx - 1, y + dy + 1, 3, 9, color(1.2));
          stone(left + dx, y + dy, 4.5, 8, color(1));
        }
      }
    }
  }, 1024);
}

const SHEET = 1024;

// Where each picture is on the sheet, as [x, y, width, height] in pixels. To add a shop
// sign, add its name and words to SIGNS.
const SIGNS = {
  bakery: ['Bakery', '#7a3b22', '#f7e3b5'],
  cafe: ['Café on the Square', '#23443b', '#f1e6c9'],
  flowers: ['Flowers', '#5b3557', '#f8dfe6'],
  books: ['Old Books', '#1f3550', '#ead9a8'],
};
const SIGN_HEIGHT = 128;
const POSTERS = [
  ['MARKET DAY', 'every Saturday', '#c8472f', '#fbe9c6'],
  ['JAZZ', 'on the square', '#1f4a63', '#f3c64f'],
  ['CLEAN CITY', 'starts here', '#3e7a48', '#f4f1dc'],
];
export const PICTURES = {
  ...Object.fromEntries(Object.keys(SIGNS).map((name, i) => [name, [0, i * SIGN_HEIGHT, SHEET, SIGN_HEIGHT]])),
  ...Object.fromEntries(POSTERS.map((_, i) => [`poster${i}`, [i * 220, 540, 210, 320]])),
  clock: [680, 540, 320, 320],
  water: [0, 880, 1024, 144],
};

export function createPictureTexture() {
  const [canvas, ctx] = createCanvas(SHEET);
  const words = (text, x, y, size, color, weight = 'bold') => {
    ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const [name, [text, back, front]] of Object.entries(SIGNS)) {
    const [x, y, w, h] = PICTURES[name];
    ctx.fillStyle = back;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = front;
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);
    words(text, x + w / 2, y + h / 2 + 4, 76, front);
  }

  POSTERS.forEach(([title, line, back, front], i) => {
    const [x, y, w, h] = PICTURES[`poster${i}`];
    ctx.fillStyle = back;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = front;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.58, w * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 20, y + h - 34, w - 40, 6);
    const size = Math.min(44, (w * 1.35) / title.length);
    words(title, x + w / 2, y + 50, size, front);
    words(line, x + w / 2, y + 90, 23, front, 'italic');
  });

  const [clockX, clockY, clock] = PICTURES.clock;
  ctx.save();
  ctx.fillStyle = '#5f8f80';
  ctx.fillRect(clockX, clockY, clock, clock);
  ctx.translate(clockX + clock / 2, clockY + clock / 2);
  for (const [r, style] of [[150, '#2c3134'], [138, '#f4efdf']]) {
    ctx.fillStyle = style;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const hand = (turn, from, to, width) => {
    ctx.save();
    ctx.rotate(turn * Math.PI * 2);
    ctx.fillStyle = '#22272a';
    ctx.fillRect(-width / 2, -to, width, to - from);
    ctx.restore();
  };
  for (let hour = 0; hour < 12; hour++) hand(hour / 12, 104, 130, hour % 3 ? 7 : 14);
  hand((10 + 10 / 60) / 12, -14, 74, 14);
  hand(10 / 60, -18, 108, 9);
  ctx.restore();

  // Still water with the sky in it.
  const [waterX, waterY, waterWidth, waterHeight] = PICTURES.water;
  ctx.save();
  ctx.beginPath();
  ctx.rect(waterX, waterY, waterWidth, waterHeight);
  ctx.clip();
  ctx.fillStyle = '#4d8a93';
  ctx.fillRect(waterX, waterY, waterWidth, waterHeight);
  for (let i = 0; i < 130; i++) {
    const [x, y] = [(i * 397) % waterWidth, waterY + ((i * 61) % waterHeight)];
    ctx.strokeStyle = i % 3 ? 'rgba(190,226,228,0.28)' : 'rgba(26,74,84,0.3)';
    ctx.lineWidth = 2 + (i % 4);
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + (i % 7) * 7, 5 + (i % 5) * 2, 0, 0, Math.PI * (0.7 + (i % 5) * 0.2));
    ctx.stroke();
  }
  ctx.restore();
  return toTexture(canvas);
}

// A bunch of leaves with see-through gaps.
export function createLeafTexture(random) {
  const size = 256;
  const [canvas, ctx] = createCanvas(size);
  for (let i = 0; i < 95; i++) {
    const angle = random() * Math.PI * 2;
    const far = Math.sqrt(random()) * 98;
    const tone = 0.62 + random() * 0.5;
    ctx.save();
    ctx.translate(size / 2 + Math.cos(angle) * far, size / 2 + Math.sin(angle) * far);
    ctx.rotate(random() * Math.PI * 2);
    ctx.fillStyle = `rgb(${128 * tone},${158 * tone},${74 * tone})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,58,22,0.35)';
    ctx.fillRect(-17, -0.8, 34, 1.6);
    ctx.restore();
  }
  return toTexture(canvas);
}

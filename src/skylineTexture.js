// One picture that holds every surface of the skyline, so that it can be drawn in one go.
import * as THREE from 'three';
import { createRandom } from './random.js';

const WIDTH = 2048;
const HEIGHT = 1024;

// Pixel rectangles become texture coordinates, a little inside the edge so that
// neighbours do not bleed in. Facades also say how many windows they hold, and how
// many metres one window (`bay`) and one storey (`floor`) cover.
function cell(x, y, w, h, facade) {
  const inset = facade ? 0 : 6;
  return {
    x, y, w, h,
    u0: (x + inset) / WIDTH,
    u1: (x + w - inset) / WIDTH,
    v0: 1 - (y + h - inset) / HEIGHT,
    v1: 1 - (y + inset) / HEIGHT,
    ...facade,
  };
}

const TOWER = { columns: 16, floors: 32, bay: 2.2, floor: 4 };
export const SKYLINE_ATLAS = {
  towers: [0, 1, 2, 3].map((i) => cell(i * 384, 0, 384, 768, TOWER)),
  apartments: cell(1536, 0, 512, 512, { columns: 8, floors: 8, bay: 2.8, floor: 3.3 }),
  house: cell(1536, 512, 512, 256, { columns: 4, floors: 2, bay: 2.8, floor: 3.2 }),
  roof: cell(0, 768, 512, 256),
  leaves: cell(512, 768, 512, 256),
  plain: cell(1024, 768, 512, 256),
};

function eachWindow({ x, y, w, h, columns, floors }, draw) {
  const width = w / columns;
  const height = h / floors;
  for (let row = 0; row < floors; row++) {
    for (let column = 0; column < columns; column++) {
      draw(x + column * width, y + row * height, width, height, row / floors);
    }
  }
}

export function createSkylineTexture() {
  const random = createRandom(78);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const rect = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const fill = (color, { x, y, w, h }) => rect(color, x, y, w, h);
  // Glass reflects more sky higher up, and no two panes are quite alike.
  const glass = (hue, saturation, light) =>
    `hsl(${hue + random() * 8} ${saturation}% ${light + (random() - 0.5) * 11}%)`;

  const [curtain, bands, fins, stone] = SKYLINE_ATLAS.towers;

  // All glass, with thin frames.
  fill('#7f97a3', curtain);
  eachWindow(curtain, (x, y, w, h, down) => {
    rect(glass(200, 26, 60 - down * 22), x + 1, y + 1, w - 2, h - 7);
    rect(glass(203, 20, 45 - down * 14), x + 1, y + h - 5, w - 2, 4);
  });

  // Long window strips between pale floors.
  fill('#cfd0ca', bands);
  eachWindow(bands, (x, y, w, h, down) => {
    rect(glass(205, 22, 46 - down * 14), x, y + 6, w - 1, h - 12);
  });

  // Tall piers from the ground to the roof.
  fill('#c3bdb1', fins);
  eachWindow(fins, (x, y, w, h, down) => {
    rect(glass(208, 20, 43 - down * 12), x + 6, y, w - 9, h - 6);
    rect('#8d8b85', x + 6, y + h - 6, w - 9, 6);
    rect('#e0dbcf', x + 2, y, 2, h);
  });

  // Separate windows in stone.
  fill('#cbc0ab', stone);
  eachWindow(stone, (x, y, w, h, down) => {
    rect('#ada28e', x + 5, y + h - 6, w - 10, 2);
    rect(glass(207, 20, 38 - down * 8), x + 6, y + 5, w - 12, h - 11);
  });

  // Walls are close to white here, because each building tints its own.
  const { apartments, house, roof, leaves, plain } = SKYLINE_ATLAS;
  fill('#e6e4e0', apartments);
  eachWindow(apartments, (x, y, w, h) => {
    rect('#c4c0ba', x, y + h - 3, w, 3);
    rect('#ffffff', x + 14, y + 11, w - 28, h - 22);
    rect(glass(204, 22, 40), x + 17, y + 14, w - 34, h - 29);
    if (random() < 0.4) rect('#d8d3c6', x + 17, y + 14, w - 34, 5 + random() * 14); // blind
    rect('#f4f2ee', x + w / 2 - 1, y + 14, 2, h - 29);
    rect('#b3afa8', x + 12, y + h - 12, w - 24, 3);
  });

  fill('#eceae5', house);
  eachWindow(house, (x, y, w, h) => {
    rect('#ffffff', x + 36, y + 30, w - 72, h - 62);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const [pw, ph] = [(w - 72 - 15) / 2, (h - 62 - 15) / 2];
      rect(glass(203, 24, 42), x + 41 + dx * (pw + 5), y + 35 + dy * (ph + 5), pw, ph);
    }
    rect('#bdb8b0', x + 32, y + h - 32, w - 64, 5);
  });

  fill('#e8e8e8', roof);
  for (let y = 0; y < roof.h; y += 16) {
    for (let x = -(y % 32) / 2; x < roof.w; x += 16) {
      const left = Math.max(x, 0);
      rect(`hsl(0 0% ${80 + random() * 16}%)`, roof.x + left, roof.y + y, Math.min(x + 15, roof.w) - left, 13);
    }
    rect('#9a9a9a', roof.x, roof.y + y + 13, roof.w, 3);
  }

  fill('#c9c9c9', leaves);
  for (let i = 0; i < 2600; i++) {
    const size = 4 + random() * 10;
    rect(`hsl(0 0% ${52 + random() * 48}%)`,
      leaves.x + random() * (leaves.w - size), leaves.y + random() * (leaves.h - size), size, size * 0.7);
  }

  fill('#f0f0f0', plain);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

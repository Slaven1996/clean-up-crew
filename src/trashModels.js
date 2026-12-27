// Litter, bins and drop-off signs. Every model shares one texture sheet, drawn in
// code, so a whole kind of object costs a single draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from './random.js';

const SHEET = 1024;
const REGIONS = { // x, y, width, height on the sheet
  soda: [0, 0, 256, 128],
  bottleLabel: [256, 0, 256, 128],
  cup: [512, 0, 256, 128],
  news: [768, 0, 256, 256],
  pizza: [0, 128, 256, 256],
  cardboard: [256, 128, 256, 256],
  green: [512, 256, 256, 256],
  steel: [768, 256, 256, 128],
  aluminium: [768, 384, 128, 128],
  plastic: [896, 384, 128, 128],
  black: [0, 384, 256, 128],
  dark: [256, 384, 128, 128],
  wheelie: [0, 512, 256, 256],
  sign: [256, 512, 256, 256],
  sticker: [512, 512, 256, 128],
  hatch: [0, 768, 512, 256],
  clear: [512, 768, 128, 128],
  cap: [768, 768, 128, 128],
};

function drawSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const random = createRandom(77);

  // Draws in a region's own coordinates and never outside it.
  const paint = (name, base, draw = () => {}) => {
    const [x, y, w, h] = REGIONS[name];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x, y);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    draw(w, h);
    ctx.restore();
  };
  const specks = (w, h, count, color, size) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      ctx.fillRect(random() * w, random() * h, 1 + random() * size, 1 + random() * size);
    }
  };
  const text = (words, x, y, size, color, maxWidth) => {
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px "Arial Narrow", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(words, x, y, maxWidth); // fonts differ between computers
  };
  const stains = (w, h, count, color, radius) => {
    for (let i = 0; i < count; i++) {
      const [x, y, r] = [random() * w, random() * h, radius * (0.4 + random())];
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  };
  // Paint worn down to rust: scratches, chips and streaks from the top edge.
  const wear = (w, h) => {
    stains(w, h, 8, 'rgba(10,14,10,0.35)', w * 0.25);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(${105 + random() * 40},${58 + random() * 20},28,${0.15 + random() * 0.35})`;
      ctx.fillRect(random() * w, 0, 1 + random() * 4, h * (0.05 + random() * 0.35));
    }
    specks(w, h, 90, 'rgba(120,70,36,0.7)', 4);
    ctx.strokeStyle = 'rgba(215,222,212,0.22)';
    for (let i = 0; i < 24; i++) {
      const [x, y] = [random() * w, random() * h];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 60, y + (random() - 0.5) * 22);
      ctx.stroke();
    }
  };

  paint('soda', '#b3201f', (w, h) => {
    ctx.fillStyle = '#eee9df';
    for (const x of [0, w / 2]) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.72);
      ctx.bezierCurveTo(x + w * 0.16, h * 0.4, x + w * 0.32, h * 1.05, x + w / 2, h * 0.72);
      ctx.lineTo(x + w / 2, h * 0.84);
      ctx.bezierCurveTo(x + w * 0.32, h * 1.15, x + w * 0.16, h * 0.52, x, h * 0.84);
      ctx.fill();
      text('FIZZ', x + w / 4, h * 0.36, 46, '#eee9df', w * 0.4);
    }
    specks(w, h, 60, 'rgba(60,20,14,0.35)', 3);
  });
  paint('bottleLabel', '#2a6fae', (w, h) => {
    ctx.fillStyle = '#e9f1f4';
    ctx.fillRect(0, h * 0.68, w, h * 0.12);
    for (const x of [w / 4, (w * 3) / 4]) text('SPRING', x, h * 0.4, 34, '#f4f8fa', w * 0.42);
  });
  paint('cup', '#ece6da', (w, h) => {
    ctx.fillStyle = '#97683d';
    ctx.fillRect(0, h * 0.26, w, h * 0.46);
    ctx.fillStyle = 'rgba(60,34,14,0.18)';
    for (let x = 0; x < w; x += 6) ctx.fillRect(x, h * 0.26, 2, h * 0.46);
    for (const x of [w / 4, (w * 3) / 4]) text('coffee', x, h * 0.48, 30, '#3d2412', w * 0.4);
    stains(w, h, 5, 'rgba(84,50,20,0.5)', 22);
  });
  paint('news', '#d8d4c6', (w, h) => {
    text('CITY NEWS', w / 2, 22, 34, '#2b2a28', w * 0.9);
    for (let col = 0; col < 4; col++) {
      for (let y = 48; y < h; y += 6) {
        ctx.fillStyle = `rgba(48,46,44,${0.35 + random() * 0.3})`;
        ctx.fillRect(8 + col * 62, y, 40 + random() * 14, 2.5);
      }
    }
    ctx.fillStyle = '#7c7a75';
    ctx.fillRect(70, 80, 116, 70);
    stains(w, h, 6, 'rgba(110,88,52,0.35)', 60);
  });
  paint('cardboard', '#ab8257', (w, h) => {
    ctx.fillStyle = 'rgba(70,44,20,0.08)';
    for (let x = 0; x < w; x += 7) ctx.fillRect(x, 0, 3, h);
    stains(w, h, 7, 'rgba(66,36,12,0.45)', 46);
    specks(w, h, 120, 'rgba(80,50,24,0.35)', 3);
    ctx.fillStyle = '#c9762b'; // bits of cheese and sauce
    for (let i = 0; i < 12; i++) ctx.fillRect(40 + random() * 170, 40 + random() * 170, 4 + random() * 9, 3 + random() * 6);
  });
  paint('pizza', '#d9cdb6', (w, h) => {
    ctx.strokeStyle = ctx.fillStyle = '#a72b1f';
    ctx.lineWidth = 9;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.56, 56, 0.3, Math.PI * 2 - 0.3);
    ctx.lineTo(w / 2, h * 0.56);
    ctx.fill();
    text('PIZZA', w / 2, 52, 44, '#a72b1f', w * 0.7);
    stains(w, h, 8, 'rgba(96,60,22,0.4)', 40);
  });
  paint('green', '#2f5a46', wear);
  paint('steel', '#8b9296', (w, h) => {
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = `rgba(${random() < 0.5 ? '255,255,255' : '20,26,30'},${random() * 0.12})`;
      ctx.fillRect(0, y, w, 2);
    }
    specks(w, h, 60, 'rgba(110,70,40,0.6)', 4);
  });
  paint('aluminium', '#c3c8ca', (w, h) => {
    ctx.strokeStyle = 'rgba(90,96,100,0.6)';
    for (const r of [56, 44, 40]) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#20211f';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.32, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  paint('plastic', '#e8e6df', (w, h) => stains(w, h, 3, 'rgba(90,70,50,0.25)', 40));
  paint('black', '#1b1d20', (w, h) => {
    for (let i = 0; i < 90; i++) {
      ctx.strokeStyle = `rgba(${random() < 0.6 ? '150,160,172' : '0,0,0'},${random() * 0.22})`;
      const x = random() * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 20 * random(), h * 0.3, x - 20 * random(), h * 0.7, x + 14 * random(), h);
      ctx.stroke();
    }
  });
  paint('dark', '#0c0e0f');
  paint('wheelie', '#3b4247', (w, h) => {
    stains(w, h, 7, 'rgba(150,140,118,0.22)', 60);
    specks(w, h, 160, 'rgba(190,190,184,0.16)', 3);
  });
  paint('sign', '#e8e6dc', (w, h) => {
    ctx.fillStyle = '#23694a';
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = ctx.fillStyle = '#f1efe6'; // a figure's litter falling into a bin
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(86, 92);
    ctx.lineTo(97, 160);
    ctx.lineTo(159, 160);
    ctx.lineTo(170, 92);
    ctx.stroke();
    ctx.save();
    ctx.translate(128, 52);
    ctx.rotate(0.4);
    ctx.fillRect(-15, -15, 30, 30);
    ctx.restore();
    ctx.fillRect(123, 82, 10, 28);
    ctx.beginPath();
    ctx.moveTo(110, 106);
    ctx.lineTo(146, 106);
    ctx.lineTo(128, 128);
    ctx.fill();
    text('TRASH DROP-OFF', w / 2, 206, 30, '#f1efe6', w * 0.82);
    stains(w, h, 4, 'rgba(70,50,28,0.3)', 50);
  });
  paint('sticker', '#e3b51c', (w, h) => {
    text('TRASH', w / 2, h / 2, 74, '#1c2226', w * 0.84);
    specks(w, h, 60, 'rgba(60,44,20,0.5)', 4);
  });
  paint('cap', '#2461a0');

  // The see-through parts of the sheet: clear plastic and worn road paint.
  for (const name of ['hatch', 'clear']) ctx.clearRect(...REGIONS[name]);
  paint('hatch', 'rgba(0,0,0,0)', (w, h) => {
    ctx.strokeStyle = 'rgba(222,176,40,0.85)';
    ctx.lineWidth = 15;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    for (let x = -h; x < w; x += 62) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + h, 0);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'destination-out';
    specks(w, h, 1500, 'rgba(0,0,0,0.6)', 6);
    ctx.globalCompositeOperation = 'source-over';
  });
  paint('clear', 'rgba(196,224,234,0.42)');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createTrashMaterials() {
  const map = drawSheet();
  return {
    solid: new THREE.MeshPhongMaterial({ map, specular: '#565656', shininess: 38 }),
    clear: new THREE.MeshPhongMaterial({
      map, specular: '#ffffff', shininess: 90, transparent: true, side: THREE.DoubleSide,
    }),
    // On the ground, so it must not hide a stain that overlaps it.
    decal: new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false }),
  };
}

// Squeezes a model's texture coordinates (0 to 1) into a region of the sheet.
function skin(geometry, name) {
  const [x, y, w, h] = REGIONS[name];
  const inset = 4; // keeps neighbouring regions from bleeding in at a distance
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i,
      (x + inset + uv.getX(i) * (w - inset * 2)) / SHEET,
      1 - (y + inset + (1 - uv.getY(i)) * (h - inset * 2)) / SHEET);
  }
  return geometry;
}

const merge = (parts) => mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));

// Pushes points in and out. Points in the same place move together, so no seam opens.
function crumple(geometry, amount, scale, seed) {
  const position = geometry.attributes.position;
  const point = new THREE.Vector3();
  const noise = ({ x, y, z }, k) =>
    Math.sin(x * k + seed) * Math.cos(y * k * 1.3 + seed * 2) + Math.sin(z * k * 0.9 + x * k * 0.5 + seed * 3);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    const push = 1 + (noise(point, scale) + noise(point, scale * 2.3) * 0.5) * amount;
    position.setXYZ(i, point.x * push, point.y * push, point.z * push);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Puts a model's lowest point on the ground.
function rest(geometry) {
  geometry.computeBoundingBox();
  return geometry.translate(0, -geometry.boundingBox.min.y, 0);
}

const lathe = (points, segments) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
const disc = (radius, y, segments) =>
  new THREE.CircleGeometry(radius, segments).rotateX(-Math.PI / 2).translate(0, y, 0);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

function sodaCan() {
  const r = 0.055;
  const parts = [
    skin(new THREE.CylinderGeometry(r, r, 0.17, 14, 4, true), 'soda'),
    skin(lathe([[r, 0.085], [r * 0.8, 0.103], [r * 0.8, 0.098], [0, 0.098]], 14), 'steel'),
    skin(disc(r * 0.8, 0.1, 14), 'aluminium'),
    skin(lathe([[0, -0.093], [r * 0.7, -0.1], [r, -0.085]], 14), 'steel'),
  ];
  const geometry = merge(parts);
  // Someone stepped on it: pinch the middle from one side.
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const pinch = Math.max(0, 1 - Math.abs(position.getY(i) - 0.015) / 0.06);
    if (position.getX(i) > 0) position.setX(i, position.getX(i) * (1 - pinch * 0.75));
  }
  geometry.computeVertexNormals();
  return rest(geometry.rotateZ(Math.PI / 2).rotateX(0.5));
}

function bottle() {
  const body = lathe([[0, -0.15], [0.045, -0.15], [0.052, -0.135], [0.048, -0.09], [0.052, -0.07],
    [0.052, 0.05], [0.045, 0.085], [0.02, 0.125], [0.02, 0.145]], 14);
  return rest(merge([
    skin(body, 'clear'),
    skin(new THREE.CylinderGeometry(0.0535, 0.0535, 0.085, 14, 1, true).translate(0, -0.012, 0), 'bottleLabel'),
    skin(new THREE.CylinderGeometry(0.024, 0.024, 0.026, 12).translate(0, 0.152, 0), 'cap'),
  ]).rotateZ(Math.PI / 2));
}

function coffeeCup() {
  return rest(merge([
    skin(new THREE.CylinderGeometry(0.062, 0.044, 0.17, 16, 1, true), 'cup'),
    skin(disc(0.044, 0, 16).rotateX(Math.PI).translate(0, -0.085, 0), 'plastic'),
    skin(lathe([[0.067, 0.08], [0.067, 0.092], [0.057, 0.096], [0.055, 0.108], [0, 0.106]], 16), 'plastic'),
  ]).rotateZ(Math.PI / 2 + 0.1));
}

function paperBall() {
  const geometry = crumple(new THREE.IcosahedronGeometry(0.1, 3), 0.17, 34, 5);
  return rest(skin(geometry.scale(1.15, 0.85, 1), 'news')); // no index, so its facets stay sharp
}

function pizzaBox() {
  const size = 0.42;
  const wall = 0.045;
  const half = size / 2;
  const card = [box(size, 0.008, size, 0, 0.004, 0)];
  for (const side of [-1, 1]) {
    card.push(box(size, wall, 0.008, 0, wall / 2, side * half), box(0.008, wall, size, side * half, wall / 2, 0));
  }
  const lid = merge([
    skin(box(size, 0.008, size, 0, 0, half), 'pizza'),
    skin(box(size, wall, 0.008, 0, -wall / 2, size), 'cardboard'),
  ]);
  lid.rotateX(-0.42).translate(0, wall + 0.004, -half); // left half open
  return rest(merge([...card.map((part) => skin(part, 'cardboard')), lid]));
}

function garbageBag() {
  const body = new THREE.SphereGeometry(0.26, 20, 14);
  const position = body.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const angle = Math.atan2(z, x);
    const neck = Math.max(0, y / 0.26) ** 3;
    // Folds run up to the knot and fade out where the bag is full.
    const fold = 1 + Math.sin(angle * 9) * 0.03 * (0.4 + neck * 2) + Math.sin(angle * 4 + y * 14) * 0.045;
    position.setXYZ(i, x * fold, Math.max(y * 0.9 + neck * 0.07, -0.17), z * fold);
  }
  body.computeVertexNormals();
  const knot = lathe([[0.05, 0.26], [0.026, 0.3], [0.05, 0.34], [0.075, 0.385], [0.03, 0.36]], 9);
  return rest(merge([skin(body, 'black'), skin(crumple(knot, 0.05, 30, 2), 'black')]));
}

// Each kind of litter. `clear` ones need the see-through material.
export const LITTER_MODELS = {
  can: { name: 'soda can', create: sodaCan },
  bottle: { name: 'plastic bottle', create: bottle, clear: true },
  cup: { name: 'coffee cup', create: coffeeCup },
  paper: { name: 'crumpled newspaper', create: paperBall },
  pizza: { name: 'pizza box', create: pizzaBox },
  bag: { name: 'garbage bag', create: garbageBag },
};

// A box whose bottom is narrower than its top, open at the top.
function tub(top, bottom, height, name) {
  const geometry = new THREE.BoxGeometry(1, height, 1);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const [w, d] = position.getY(i) > 0 ? top : bottom;
    position.setXYZ(i, position.getX(i) * w, position.getY(i) + height / 2, position.getZ(i) * d);
  }
  geometry.computeVertexNormals();
  // Drop the top face: 6 indices for each of right, left, top, bottom, front, back.
  geometry.setIndex([...geometry.index.array].filter((_, i) => i < 12 || i >= 18));
  return skin(geometry, name);
}

// Four bars around an opening.
function rim(w, d, y, thick, name) {
  return [-1, 1].flatMap((side) => [
    skin(box(w + thick, thick, thick, 0, y, (side * d) / 2), name),
    skin(box(thick, thick, d - thick, (side * w) / 2, y, 0), name),
  ]);
}

const wheel = (radius, width, x, z) => [
  skin(new THREE.CylinderGeometry(radius, radius, width, 14).rotateZ(Math.PI / 2).translate(x, radius, z), 'black'),
  skin(new THREE.CylinderGeometry(radius * 0.45, radius * 0.45, width + 0.01, 10).rotateZ(Math.PI / 2).translate(x, radius, z), 'steel'),
];

// A park bin: steel slats around a black liner.
function litterBin() {
  const parts = [
    skin(new THREE.CylinderGeometry(0.27, 0.23, 0.8, 16, 1, true).translate(0, 0.46, 0), 'black'),
    skin(disc(0.27, 0.72, 16), 'dark'),
    // The liner folded over the rim, then the rim itself.
    skin(crumple(lathe([[0.325, 0.78], [0.335, 0.87], [0.3, 0.9], [0.262, 0.88], [0.255, 0.7]], 24), 0.012, 30, 1), 'black'),
    skin(new THREE.TorusGeometry(0.318, 0.018, 6, 24).rotateX(Math.PI / 2).translate(0, 0.79, 0), 'steel'),
    skin(new THREE.TorusGeometry(0.284, 0.014, 6, 24).rotateX(Math.PI / 2).translate(0, 0.2, 0), 'steel'),
    skin(new THREE.CylinderGeometry(0.2, 0.24, 0.07, 16).translate(0, 0.035, 0), 'steel'),
  ];
  const slats = 18;
  for (let i = 0; i < slats; i++) {
    const slat = skin(box(0.062, 0.72, 0.016, 0, 0, 0), 'green');
    parts.push(slat.rotateX(0.05).translate(0, 0.46, 0.295).rotateY((i / slats) * Math.PI * 2));
  }
  const plate = skin(new THREE.PlaneGeometry(0.3, 0.15), 'sticker');
  parts.push(plate.rotateX(0.05).translate(0, 0.56, 0.32));
  return merge(parts);
}

function wheelieBin() {
  const lid = merge([
    skin(box(0.62, 0.035, 0.7, 0, 0, 0.35), 'wheelie'),
    skin(box(0.5, 0.03, 0.5, 0, 0.03, 0.36), 'wheelie'),
  ]).rotateX(-1.95).translate(0, 1.06, -0.36); // thrown open against the back
  return merge([
    tub([0.58, 0.68], [0.46, 0.5], 0.94, 'wheelie').translate(0, 0.08, 0),
    skin(box(0.56, 0.01, 0.66, 0, 0.99, 0), 'dark'),
    ...rim(0.58, 0.68, 1.02, 0.045, 'wheelie'),
    skin(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8).rotateZ(Math.PI / 2).translate(0, 0.98, -0.42), 'black'),
    lid,
    ...wheel(0.11, 0.05, -0.27, -0.27),
    ...wheel(0.11, 0.05, 0.27, -0.27),
    skin(new THREE.PlaneGeometry(0.26, 0.13).rotateX(0.09).translate(0, 0.66, 0.333), 'sticker'),
  ]);
}

function dumpster() {
  const [w, h, d] = [2.3, 1.12, 1.2];
  const parts = [
    tub([w, d], [w - 0.12, d - 0.3], h, 'green').translate(0, 0.16, 0),
    skin(box(w - 0.06, 0.01, d - 0.06, 0, h - 0.02, 0), 'dark'),
    ...rim(w, d, h + 0.16, 0.07, 'green'),
    skin(box(w, 0.08, 0.04, 0, 0.62, d / 2 - 0.05), 'green'),
    // Lids: the left one is thrown open against the back.
    skin(box(w / 2 - 0.03, 0.04, d, w / 4, 0, d / 2), 'wheelie').rotateX(0.02).translate(0, h + 0.23, -d / 2),
    skin(box(w / 2 - 0.03, 0.04, d * 0.6, -w / 4, 0, d * 0.3), 'wheelie').rotateX(-1.8).translate(0, h + 0.2, -d / 2 - 0.02),
    skin(new THREE.PlaneGeometry(0.6, 0.3).rotateX(0.13).translate(0.55, 0.92, d / 2 + 0.012), 'sticker'),
  ];
  for (const x of [-0.95, -0.48, 0, 0.95]) {
    parts.push(skin(box(0.07, h - 0.08, 0.05, 0, 0, 0), 'green').rotateX(0.13).translate(x, 0.16 + h / 2, d / 2 - 0.07));
  }
  for (const side of [-1, 1]) {
    parts.push(skin(box(0.08, 0.16, 0.8, side * (w / 2 + 0.03), 0.85, 0), 'steel')); // fork pockets
    for (const z of [-0.35, 0.35]) parts.push(...wheel(0.09, 0.06, side * 0.9, z));
  }
  const bag = garbageBag();
  for (const [x, z, turn] of [[-0.8, 0.1, 0], [-0.32, -0.15, 2]]) {
    parts.push(bag.clone().rotateY(turn).translate(x, h - 0.12, z));
  }
  return merge(parts);
}

// `mouth` is the height that trash is thrown into, `size` the box the player bumps into.
export const BIN_MODELS = {
  litter: { name: 'trash can', create: litterBin, size: [0.66, 0.92, 0.66], mouth: 0.8 },
  wheelie: { name: 'wheelie bin', create: wheelieBin, size: [0.66, 1.06, 0.78], mouth: 0.95 },
  dumpster: { name: 'dumpster', create: dumpster, size: [2.4, 1.4, 1.3], mouth: 1.15 },
};

// A post with a "trash drop-off" board, facing +z.
export function createSign() {
  return merge([
    skin(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 8).translate(0, 1.15, 0), 'steel'),
    skin(box(0.62, 0.62, 0.025, 0, 2, 0.04), 'steel'),
    skin(new THREE.PlaneGeometry(0.6, 0.6).translate(0, 2, 0.054), 'sign'),
  ]);
}

// Yellow hatched paint on the ground.
export const createHatch = (width, depth) =>
  skin(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), 'hatch');

export { merge };

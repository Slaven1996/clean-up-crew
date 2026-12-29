// Builds a dock: the quay, piers, ships, cranes, containers and sheds. A place says what goes
// where, as src/places/harbor.js does. All of it shares one texture and is merged into one
// mesh, because every separate mesh costs a draw call.
//
//   const docks = new Docks({ scene, boxes, solids });
//   docks.container({ ... });   // and so on
//   docks.finish({ ... });      // the ground, and everything added so far
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HEADLAND } from './skyline.js';
import { SEA_LEVEL } from './sea.js';
import { addCrate, addLamp, groundGeometry, Parts, wallGeometry } from './street.js';
import { createAsphaltTexture, createPavingTexture, createPropTexture, createWallTexture } from './streetTextures.js';
import { createCanvas, toTexture } from './textures.js';

export const CONTAINER = { length: 6.06, width: 2.44, height: 2.59 };

const DARK = '#23282c';
const STEEL = '#8d949a';
const WOOD = '#cbb491';
const GLASS = '#33444f';
const UP = new THREE.Vector3(0, 1, 0);

// A sheet of ribbed metal that faces +z. Its ridges are at z = 0, so a stain lies on them.
function ribbed(width, height, pitch, depth) {
  const profile = [];
  const ribs = Math.max(1, Math.round(width / pitch));
  const step = width / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * step - width / 2;
    profile.push([x, 0], [x + step * 0.36, 0], [x + step * 0.5, -depth], [x + step * 0.86, -depth]);
  }
  profile.push([width / 2, 0]);
  const positions = [];
  for (let i = 1; i < profile.length; i++) {
    const [[ax, az], [bx, bz]] = [profile[i - 1], profile[i]];
    positions.push(ax, 0, az, bx, 0, bz, bx, height, bz, ax, 0, az, bx, height, bz, ax, height, az);
  }
  return triangles(positions);
}

const triangles = (positions) =>
  new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

export class Docks {
  constructor({ scene, boxes, solids }) {
    Object.assign(this, { scene, boxes, solids });
    this.parts = new Parts();
    this.signs = [];
  }

  // Everything is built around a middle, then turned and moved to its spot.
  at(x, y, z, turn = 0) {
    const move = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
    const add = (geometry, quarter, tint) => this.parts.add(geometry.applyMatrix4(move), quarter, tint);
    return {
      add,
      box: (w, h, d, bx, by, bz, quarter, tint) =>
        add(new THREE.BoxGeometry(w, h, d).translate(bx, by, bz), quarter, tint),
      // A straight bar from one point to another.
      bar: (from, to, thick, tint, quarter = 'metal') => {
        const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
        const along = b.clone().sub(a);
        const bar = new THREE.BoxGeometry(thick, along.length(), thick);
        bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, along.normalize()));
        add(bar.translate(...a.add(b).multiplyScalar(0.5)), quarter, tint);
      },
      tube: (top, bottom, height, bx, by, bz, tint, quarter = 'metal', sides = 12) =>
        add(new THREE.CylinderGeometry(top, bottom, height, sides).translate(bx, by, bz), quarter, tint),
    };
  }

  // Something solid: the tools hit it, and the player bumps into it if it stands on the ground.
  block({ x, y = 0, z, w, h, d, bumps = y === 0 }) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    mesh.position.set(x, y + h / 2, z);
    mesh.updateMatrixWorld();
    this.solids.push(mesh);
    if (bumps) this.boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  // Words painted on a surface. `facing` is as in src/places/facing.js.
  sign(sign) {
    this.signs.push(sign);
  }

  // `along` is the direction of its long side, 'x' or 'z'. Doors are on its +x or +z end.
  container({ x, z, level = 0, along = 'x', color, label }) {
    const { length, width, height } = CONTAINER;
    const y = level * height;
    const { add, box, tube } = this.at(x, y, z, along === 'x' ? 0 : -Math.PI / 2);
    const [w, d] = [length / 2, width / 2];
    const frame = new THREE.Color(color).multiplyScalar(0.8);
    for (const side of [0, Math.PI]) {
      add(ribbed(length - 0.3, height - 0.3, 0.28, 0.036).translate(0, 0.15, d - 0.004).rotateY(side), 'metal', color);
    }
    add(ribbed(width - 0.3, height - 0.3, 0.28, 0.036).translate(0, 0.15, w - 0.004).rotateY(-Math.PI / 2), 'metal', color);
    add(ribbed(length - 0.3, width - 0.3, 0.28, 0.02).rotateX(-Math.PI / 2).translate(0, height - 0.01, d - 0.15), 'metal', color);
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        box(0.16, height, 0.16, a * (w - 0.08), height / 2, b * (d - 0.08), 'metal', frame);
        box(length - 0.3, 0.16, 0.12, 0, b > 0 ? height - 0.08 : 0.08, a * (d - 0.061), 'metal', frame);
        box(0.12, 0.16, width - 0.3, a * (w - 0.061), b > 0 ? height - 0.08 : 0.08, 0, 'metal', frame);
        tube(0.02, 0.02, height - 0.3, w + 0.03, height / 2, a * 0.55 + b * 0.22, STEEL, 'metal', 6);
      }
      box(0.05, height - 0.3, width / 2 - 0.17, w - 0.04, height / 2, a * (d / 2 - 0.07), 'metal', color);
      box(0.04, 0.05, 0.3, w + 0.05, height * 0.42, a * 0.55, 'metal', STEEL);
    }
    const size = along === 'x' ? { w: length, d: width } : { w: width, d: length };
    this.block({ x, y, z, h: height, ...size });
    if (label) {
      const front = { text: label, y: y + height * 0.72, width: 2.6 };
      if (along === 'x') this.sign({ ...front, x: x - 1.4, z: z + d, facing: [0, 0, 1] });
      else this.sign({ ...front, x: x - d, z: z - 1.4, facing: [-1, 0, 0] });
    }
  }

  // A shed of ribbed metal with its front toward the water (-z). `doors` are distances along
  // the front from its middle, in the direction of x.
  shed({ x, z, w, d, h, color, trim, roof, doors, name }) {
    const { add, box, bar } = this.at(x, 0, z);
    const front = -d / 2;
    const door = { w: 3.6, h: 3.7 };
    // Flat sheets facing the front, from one point along it to another.
    const sheet = (from, to, bottom, top) =>
      add(ribbed(to - from, top - bottom, 0.32, 0.04).rotateY(Math.PI).translate((from + to) / 2, bottom, front), 'metal', color);
    let from = -w / 2;
    for (const at of [...doors, null]) {
      const to = at === null ? w / 2 : at - door.w / 2;
      for (let i = 0, count = Math.ceil((to - from) / 3); i < count; i++) {
        sheet(from + ((to - from) * i) / count, from + ((to - from) * (i + 1)) / count, 0, h);
      }
      if (at === null) break;
      sheet(to, to + door.w, door.h, h);
      // A roller door: ribbed sideways, level with the wall.
      add(ribbed(door.h, door.w, 0.17, 0.025).rotateZ(Math.PI / 2).rotateY(Math.PI)
        .translate(at - door.w / 2, door.h / 2, front), 'metal', '#b9bdb9');
      for (const side of [-1, 1]) box(0.16, door.h + 0.16, 0.12, at + side * (door.w / 2 + 0.08), door.h / 2 + 0.08, front, 'metal', trim);
      box(door.w + 0.32, 0.36, 0.3, at, door.h + 0.18, front - 0.08, 'metal', trim);
      from = to + door.w;
    }
    const rise = d * 0.22;
    for (const side of [-1, 1]) {
      add(ribbed(d, h, 0.32, 0.04).rotateY((side * Math.PI) / 2).translate((side * w) / 2, 0, 0), 'metal', color);
      const gable = [[-d / 2, h], [d / 2, h], [0, h + rise]].flatMap(([along, y]) => [(side * w) / 2, y, -side * along]);
      add(triangles(gable), 'metal', color);
      // The roof slopes down to the front and the back.
      const slope = Math.hypot(d / 2, rise) + 0.45;
      const angle = Math.atan2(rise, d / 2);
      // Turns something that stands at z = 0 into one half of the roof.
      const lean = (sheet, drop, x) => sheet.rotateX(-Math.PI / 2 + angle)
        .translate(0, h + 0.06 - drop - Math.sin(angle) * 0.45, d / 2 + 0.42)
        .rotateY(side > 0 ? 0 : Math.PI)
        .translate(x, 0, 0);
      add(lean(new THREE.BoxGeometry(w + 0.6, slope, 0.04).translate(0, slope / 2, 0), 0.09, 0), 'metal', DARK); // its underside
      const sheets = Math.ceil(w / 4);
      for (let i = 0; i < sheets; i++) {
        const width = (w + 0.6) / sheets;
        add(lean(ribbed(width, slope, 0.4, 0.05), 0, -w / 2 - 0.3 + width * (i + 0.5)), 'metal', roof);
      }
      box(w + 0.6, 0.12, 0.14, 0, h - 0.16, side * (d / 2 + 0.44), 'metal', trim);
      bar([side * (w / 2 - 0.2), 0, front - 0.06], [side * (w / 2 - 0.2), h - 0.1, front - 0.06], 0.09, trim);
    }
    box(w + 0.6, 0.1, 0.4, 0, h + rise + 0.08, 0, 'metal', trim);
    this.block({ x, z, w, h, d });
    if (name) this.sign({ text: name, x, y: h - 0.75, z: z + front, facing: [0, 0, -1], width: 4.4, color: '#f1efe6', background: '#2b4654' });
  }

  // A crane on four legs, reaching out over the water to `reach` metres north of its middle.
  // Set `solid` to false for one that is out of reach.
  crane({ x, z, reach, color, solid = true }) {
    const { box, bar, tube } = this.at(x, 0, z);
    const [w, d, top] = [2, 2.2, 6.4];
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        box(0.42, top - 0.5, 0.42, a * w, top / 2 + 0.25, b * d, 'metal', color);
        box(0.5, 0.36, 0.9, a * w, 0.38, b * d, 'metal', DARK);
        for (const c of [-0.24, 0.24]) this.at(x + a * w, 0.17, z + b * d + c, 0).add(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 10).rotateZ(Math.PI / 2), 'metal', STEEL);
        if (solid) this.block({ x: x + a * w, z: z + b * d, w: 0.5, h: top, d: 0.9 });
      }
      bar([a * w, 3.6, -d], [a * w, top, 0], 0.16, color);
      bar([a * w, 3.6, d], [a * w, top, 0], 0.16, color);
      box(0.4, 0.5, d * 2, a * w, top, 0, 'metal', color);
      box(w * 2, 0.5, 0.4, 0, top, a * d, 'metal', color);
      // The ladder's rails.
      bar([w + 0.24, 0.8, d - 0.2 + a * 0.2], [w + 0.24, top + 0.4, d - 0.2 + a * 0.2], 0.05, STEEL);
    }
    for (let y = 1; y < top; y += 0.35) box(0.04, 0.03, 0.36, w + 0.24, y, d - 0.2, 'metal', STEEL);
    box(w * 2 + 0.7, 0.14, d * 2 + 0.7, 0, top + 0.3, 0, 'metal', '#6d7275');
    tube(0.9, 1, 0.5, 0, top + 0.6, 0, DARK, 'metal', 16);

    // The machine house, the driver's cabin and the boom.
    const deck = top + 0.85;
    box(2.4, 2, 3.4, 0, deck + 1, 0.9, 'metal', color);
    box(2.5, 0.12, 3.5, 0, deck + 2.05, 0.9, 'metal', DARK);
    box(1.1, 1.5, 1.3, 1.5, deck + 0.8, -1.3, 'metal', '#e6e2d6');
    box(1.14, 0.7, 1.34, 1.5, deck + 1.05, -1.3, 'metal', GLASS);
    box(2, 1.1, 0.9, 0, deck + 0.7, 3, 'concrete', '#8f8d86'); // counterweight
    const foot = deck + 0.5;
    const tip = [0, foot + reach * 0.62, -reach];
    const peak = [0, deck + 5.4, 0.8];
    for (const a of [-1, 1]) {
      bar([a * 0.8, deck + 2, 1.8], peak, 0.16, color);
      bar([a * 0.8, deck + 2, -0.4], peak, 0.16, color);
      bar([a * 0.6, foot, -0.8], [a * 0.18, tip[1], tip[2]], 0.13, color);
      bar([a * 0.6, foot + 0.9, -0.8], [a * 0.18, tip[1] + 0.3, tip[2]], 0.13, color);
      bar([a * 0.12, peak[1], peak[2]], [a * 0.12, tip[1] + 0.3, tip[2]], 0.035, DARK);
    }
    const bays = Math.round(reach);
    const chord = (t, side, high) => [
      side * THREE.MathUtils.lerp(0.6, 0.18, t),
      THREE.MathUtils.lerp(foot + high * 0.9, tip[1] + high * 0.3, t),
      THREE.MathUtils.lerp(-0.8, tip[2], t),
    ];
    for (let i = 0; i < bays; i++) {
      const [t, next] = [i / bays, (i + 1) / bays];
      const turn = i % 2;
      for (const side of [-1, 1]) bar(chord(t, side, turn), chord(next, side, 1 - turn), 0.06, color);
      bar(chord(t, turn ? 1 : -1, 1), chord(next, turn ? -1 : 1, 1), 0.06, color);
    }
    const hook = 5.2;
    for (const a of [-0.1, 0.1]) bar([a, tip[1], tip[2]], [a, hook, tip[2]], 0.03, DARK);
    box(0.4, 0.6, 0.3, 0, hook, tip[2], 'metal', '#c23b2a');
    bar([0, hook - 0.3, tip[2]], [0, hook - 0.7, tip[2]], 0.09, STEEL);
  }

  // A hull around x = 0 that points to +x. `half` is half its width. Each band of paint is
  // [bottom, top, color], and the sides stand upright and straight for most of the length.
  hull({ add, length, half, bands, deck, deckColor, rake }) {
    const low = bands[0][0];
    const stations = Array.from({ length: 25 }, (_, i) => i / 24);
    const point = (t, y, side, inset = 0) => {
      const bow = length / 2 - rake * (1 - (y - low) / (bands.at(-1)[1] - low));
      const taper = t > 0.62 ? 1 - ((t - 0.62) / 0.38) ** 2.3 : 1 - 0.14 * Math.max(0, 1 - t / 0.06);
      return [-length / 2 + t * (bow + length / 2 - inset), y, side * Math.max(0, half * taper - inset)];
    };
    const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
    for (const [y0, y1, color] of bands) {
      const sides = [];
      for (let i = 1; i < stations.length; i++) {
        const [s, t] = [stations[i - 1], stations[i]];
        sides.push(...quad(point(s, y0, 1), point(t, y0, 1), point(t, y1, 1), point(s, y1, 1)));
        sides.push(...quad(point(t, y0, -1), point(s, y0, -1), point(s, y1, -1), point(t, y1, -1)));
      }
      sides.push(...quad(point(0, y0, -1), point(0, y0, 1), point(0, y1, 1), point(0, y1, -1)));
      add(triangles(sides), 'metal', color);
    }
    // The deck, and the inside of the sides that rise above it.
    const top = bands.at(-1)[1];
    const inside = [];
    const floor = [];
    for (let i = 1; i < stations.length; i++) {
      const [s, t] = [stations[i - 1], stations[i]];
      floor.push(...quad(point(s, deck, 1, 0.1), point(t, deck, 1, 0.1), point(t, deck, -1, 0.1), point(s, deck, -1, 0.1)));
      for (const side of [-1, 1]) {
        const [a, b] = side > 0 ? [t, s] : [s, t];
        inside.push(...quad(point(a, deck, side, 0.1), point(b, deck, side, 0.1), point(b, top, side, 0.1), point(a, top, side, 0.1)));
        inside.push(...quad(point(a, top, side, 0.1), point(b, top, side, 0.1), point(b, top, side), point(a, top, side)));
      }
    }
    add(triangles(floor), 'wood', deckColor);
    add(triangles(inside), 'metal', bands.at(-1)[2]);
  }

  // A small cargo ship along x with its bow to the east, moored at the quay. `side` is the z
  // of its flat side, which faces the quay.
  cargoShip({ x, side, length, color, name }) {
    const half = 3;
    const z = side - half;
    const { add, box, bar, tube } = this.at(x, 0, z);
    const white = '#ebe8df';
    this.hull({
      add, length, half, rake: 1.8, deck: 1.7, deckColor: '#8c7a62',
      bands: [[SEA_LEVEL - 0.6, SEA_LEVEL + 0.35, '#8a3a2e'], [SEA_LEVEL + 0.35, 2.15, color], [2.15, 2.45, white]],
    });
    const stern = -length / 2;
    // The wheelhouse, with windows on every side of the bridge.
    box(4.8, 2.4, 4.4, stern + 3.4, 2.9, 0, 'metal', white);
    box(3.4, 2.1, 3.9, stern + 3.8, 5.1, 0, 'metal', white);
    box(3.44, 0.7, 3.5, stern + 3.8, 5.45, 0, 'metal', GLASS);
    box(3, 0.7, 3.94, stern + 3.8, 5.45, 0, 'metal', GLASS);
    for (const at of [-1.4, -0.3, 0.8]) {
      box(0.09, 0.72, 3.98, stern + 3.8 + at, 5.45, 0, 'metal', white);
      box(3.48, 0.72, 0.09, stern + 3.8, 5.45, at, 'metal', white);
    }
    box(4, 0.14, 4.5, stern + 3.7, 6.2, 0, 'metal', color);
    for (const at of [1.7, 2.8, 3.9, 5]) {
      for (const face of [-1, 1]) {
        add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12).rotateX(Math.PI / 2).translate(stern + at, 3.2, face * 2.2), 'metal', GLASS);
      }
    }
    tube(0.55, 0.65, 2, stern + 1.6, 5, 0, '#b5402f');
    tube(0.56, 0.56, 0.45, stern + 1.6, 6.1, 0, DARK);
    bar([stern + 3.8, 6.2, 0], [stern + 3.8, 9, 0], 0.12, white);
    bar([stern + 3.8, 8, -1.1], [stern + 3.8, 8, 1.1], 0.07, white);
    box(0.9, 0.16, 0.16, stern + 3.8, 7.2, 0, 'metal', white); // radar

    // The hold, the foremast with its boom, and the railing.
    box(8, 0.7, 4, stern + 11, 2.05, 0, 'metal', '#5f7a6c');
    for (let i = 0; i < 5; i++) box(0.12, 0.08, 4.1, stern + 7.4 + i * 1.8, 2.44, 0, 'metal', '#4c6358');
    tube(0.14, 0.2, 6.4, stern + 16.2, 4.9, 0, white);
    bar([stern + 16, 3, 0], [stern + 9.6, 6.6, 0], 0.14, white);
    bar([stern + 16.2, 8, 0], [stern + 9.6, 6.6, 0], 0.03, DARK);
    bar([stern + 16.2, 8, 0], [stern + 5.4, 6.2, 0], 0.03, DARK);
    bar([stern + 16.2, 8, 0], [length / 2 - 0.4, 2.5, 0], 0.03, DARK);
    for (const face of [-1, 1]) {
      bar([stern + 0.8, 3.2, face * 2.7], [stern + 13, 3.2, face * 2.7], 0.045, white);
      for (let at = 0.8; at <= 13; at += 1.22) bar([stern + at, 2.4, face * 2.7], [stern + at, 3.2, face * 2.7], 0.045, white);
    }
    // The tools hit the flat part of the side. The water keeps the player away.
    this.block({ x: x - length * 0.17, y: SEA_LEVEL, z, w: length * 0.6, h: 2.45 - SEA_LEVEL, d: half * 2 });
    if (name) this.sign({ text: name, x: x + length * 0.07, y: 1.7, z: side, facing: [0, 0, 1], width: 1.8, color: white });
  }

  // A small boat: with a mast when `sail` is set, otherwise with oars. `turn` 0 points to +x.
  boat({ x, z, turn = 0, length, color, sail = false }) {
    const { add, box, bar, tube } = this.at(x, SEA_LEVEL, z, turn);
    const half = length * 0.17;
    const top = sail ? 0.95 : 0.5;
    this.hull({
      add, length, half, rake: length * 0.12, deck: sail ? 0.75 : 0.12, deckColor: WOOD,
      bands: [[-0.3, 0.12, '#8a3a2e'], [0.12, top - 0.1, color], [top - 0.1, top, '#ebe8df']],
    });
    if (!sail) {
      for (const at of [-0.28, 0.05]) box(0.3, 0.05, half * 1.8, at * length, 0.36, 0, 'wood', WOOD);
      for (const side of [-1, 1]) bar([-length * 0.35, 0.44, side * 0.18], [length * 0.25, 0.44, side * 0.3], 0.05, WOOD, 'wood');
      return;
    }
    box(length * 0.32, 0.5, half * 1.1, 0, 1, 0, 'metal', '#ebe8df');
    box(length * 0.2, 0.2, half * 1.12, 0, 1.05, 0, 'metal', GLASS);
    const mast = length * 1.15;
    tube(0.05, 0.07, mast, length * 0.12, 0.7 + mast / 2, 0, '#dcdcd6');
    // The sail is rolled up along the boom.
    add(new THREE.CylinderGeometry(0.13, 0.17, length * 0.42, 8).rotateZ(Math.PI / 2).translate(-length * 0.11, 1.95, 0), 'wood', '#3d5f86');
    for (const end of [[length * 0.47, 0.9, 0], [-length * 0.47, 0.9, 0], [length * 0.1, 0.9, half * 0.9], [length * 0.1, 0.9, -half * 0.9]]) {
      bar([length * 0.12, mast + 0.6, 0], end, 0.02, STEEL);
    }
  }

  // A wooden pier that sticks out from the quay's edge into the water.
  pier({ x, width, from, to }) {
    const { box, tube } = this.at(x, 0, 0);
    const length = from - to;
    const planks = Math.round(length / 0.2);
    for (let i = 0; i < planks; i++) {
      box(width, 0.06, 0.185, 0, -0.03, from - (i + 0.5) * (length / planks), 'wood', this.parts.vary(WOOD, 0.3));
    }
    for (const side of [-1, 1]) {
      box(0.16, 0.2, length, side * (width / 2 - 0.3), -0.16, (from + to) / 2, 'wood', '#7d6a50');
      box(0.14, 0.14, length, side * (width / 2 - 0.07), 0.07, (from + to) / 2, 'wood', '#a08a68');
      for (let z = from - 1.6; z >= to; z -= 3) {
        tube(0.14, 0.16, 2.9, side * (width / 2 + 0.1), -0.9, z, '#8b7355', 'wood', 9);
        tube(0.15, 0.15, 0.05, side * (width / 2 + 0.1), 0.56, z, '#5c5148', 'wood', 9);
      }
    }
    box(width, 0.14, 0.14, 0, 0.07, to + 0.07, 'wood', '#a08a68');
    this.piers = [...(this.piers ?? []), { x, width, from, to }];
  }

  bollard({ x, z, solid = true }) {
    const { tube } = this.at(x, 0, z);
    tube(0.15, 0.2, 0.42, 0, 0.21, 0, DARK);
    tube(0.24, 0.17, 0.12, 0, 0.45, 0, DARK);
    tube(0.18, 0.24, 0.05, 0, 0.53, 0, DARK);
    if (solid) this.block({ x, z, w: 0.44, h: 0.55, d: 0.44 });
  }

  // A rope that hangs between two points.
  rope({ from, to, sag }) {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    const middle = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, -sag, 0));
    this.parts.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, middle, b), 12, 0.035, 5), 'wood', '#c9b083');
  }

  crate({ x, z, size, tint = '#f2e4cf' }) {
    addCrate(this.parts, x, z, size, tint);
    this.block({ x, z, w: size, h: size, d: size });
  }

  lamp({ x, z }) {
    addLamp(this.parts, x, z);
    this.block({ x, z, w: 0.16, h: 4.6, d: 0.16 });
  }

  barrel({ x, z, color }) {
    const { tube } = this.at(x, 0, z);
    tube(0.29, 0.29, 0.86, 0, 0.43, 0, color, 'metal', 16);
    for (const y of [0.02, 0.3, 0.58, 0.86]) tube(0.305, 0.305, 0.04, 0, y, 0, color, 'metal', 16);
    tube(0.05, 0.05, 0.03, 0.15, 0.89, 0, DARK);
    this.block({ x, z, w: 0.58, h: 0.88, d: 0.58 });
  }

  // `count` wooden pallets on top of each other.
  pallets({ x, z, count }) {
    for (let i = 0; i < count; i++) {
      const { box } = this.at(x, i * 0.145, z, (this.parts.random() - 0.5) * 0.08);
      for (let j = 0; j < 6; j++) box(1.2, 0.022, 0.13, 0, 0.133, -0.435 + j * 0.174, 'wood', this.parts.vary(WOOD, 0.3));
      for (const at of [-0.53, 0, 0.53]) box(0.1, 0.12, 1, at, 0.062, 0, 'wood', this.parts.vary('#a88f6b', 0.3));
    }
    this.block({ x, z, w: 1.25, h: count * 0.145, d: 1.05 });
  }

  ropeCoil({ x, z }) {
    for (let i = 0; i < 4; i++) {
      this.at(x, 0.05 + i * 0.085, z).add(
        new THREE.TorusGeometry(0.36 - i * 0.012, 0.05, 6, 18).rotateX(Math.PI / 2), 'wood', this.parts.vary('#c9b083', 0.2));
    }
    this.block({ x, z, w: 0.8, h: 0.38, d: 0.8 });
  }

  lifebuoy({ x, z }) {
    const { add, box, tube } = this.at(x, 0, z);
    tube(0.045, 0.045, 1.7, 0, 0.85, 0, STEEL);
    box(0.8, 0.8, 0.04, 0, 1.4, 0.05, 'metal', '#ebe8df');
    add(new THREE.TorusGeometry(0.28, 0.07, 8, 20).translate(0, 1.4, 0.12), 'metal', '#d9542b');
    for (const [dx, dy] of [[0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]]) box(0.16, 0.16, 0.16, dx, 1.4 + dy, 0.12, 'metal', '#ebe8df');
    this.block({ x, z, w: 0.3, h: 1.8, d: 0.3 });
  }

  // Points to +z when `turn` is 0.
  forklift({ x, z, turn }) {
    const { add, box, bar } = this.at(x, 0, z, turn);
    const yellow = '#d8a325';
    box(1.05, 0.55, 1.7, 0, 0.62, -0.2, 'metal', yellow);
    box(1.05, 0.5, 0.5, 0, 1.05, -0.8, 'metal', DARK);
    box(0.5, 0.12, 0.5, 0, 0.96, -0.15, 'metal', DARK);
    box(0.5, 0.5, 0.1, 0, 1.25, -0.42, 'metal', DARK);
    bar([0, 0.9, 0.55], [0, 1.25, 0.3], 0.05, DARK);
    for (const a of [-1, 1]) {
      bar([a * 0.46, 0.9, 0.55], [a * 0.42, 2.1, 0.2], 0.06, DARK);
      bar([a * 0.46, 1.2, -0.95], [a * 0.42, 2.1, -0.75], 0.06, DARK);
      bar([a * 0.3, 0.1, 0.78], [a * 0.3, 2.2, 0.78], 0.1, STEEL);
      box(0.12, 0.04, 1.1, a * 0.24, 0.1, 1.38, 'metal', STEEL);
      box(0.12, 0.5, 0.05, a * 0.24, 0.33, 0.86, 'metal', STEEL);
      for (const [at, r] of [[0.45, 0.3], [-0.75, 0.24]]) {
        add(new THREE.CylinderGeometry(r, r, 0.2, 14).rotateZ(Math.PI / 2).translate(a * 0.5, r, at), 'metal', '#2a2a2a');
        add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.22, 10).rotateZ(Math.PI / 2).translate(a * 0.5, r, at), 'metal', '#c9c4b4');
      }
    }
    for (let i = 0; i < 5; i++) box(0.88, 0.05, 0.07, 0, 2.12, -0.72 + i * 0.23, 'metal', DARK);
    box(0.7, 0.08, 0.06, 0, 2.15, 0.78, 'metal', STEEL);
    const long = Math.abs(Math.sin(turn)) > 0.7;
    this.block({ x, z, w: long ? 2.6 : 1.25, h: 1.4, d: long ? 1.25 : 2.6 });
  }

  // A line painted on the ground.
  line({ x, z, w, d, color = '#d8b13a' }) {
    this.parts.box(w, 0.01, d, x, 0.004, z, 'concrete', color);
  }

  // Rails for the crane, sunk into the ground.
  rail({ x, z, length }) {
    const pieces = Math.ceil(length / 5);
    const piece = length / pieces;
    for (let i = 0; i < pieces; i++) {
      const middle = x - length / 2 + (i + 0.5) * piece;
      this.parts.box(piece - 0.01, 0.012, 0.09, middle, 0.005, z, 'metal', '#9aa0a4');
      for (const side of [-1, 1]) this.parts.box(piece, 0.01, 0.05, middle, 0.004, z + side * 0.07, 'metal', '#2e3032');
    }
  }

  // The things below are far out at sea. Nobody gets there, so they are simple.
  breakwater({ from, to, width }) {
    const random = this.parts.random;
    const [a, b] = [new THREE.Vector2(...from), new THREE.Vector2(...to)];
    const count = Math.round(a.distanceTo(b) * 1.1);
    for (let i = 0; i < count; i++) {
      const spot = a.clone().lerp(b, i / (count - 1));
      const size = 1.2 + random() * 1.3;
      const rock = new THREE.IcosahedronGeometry(size, 0).scale(1, 0.75, 1).rotateY(random() * 6);
      this.at(spot.x + (random() - 0.5) * width, SEA_LEVEL + random() * 0.8, spot.y + (random() - 0.5) * width)
        .add(rock, 'concrete', this.parts.vary('#8f8b80', 0.4));
    }
  }

  lighthouse({ x, z, height }) {
    const { tube } = this.at(x, 0, z);
    const bands = 5;
    const radius = (t) => 2.1 - t * 0.9;
    tube(3.4, 3.8, 2.4, 0, -0.2, 0, '#a8a498', 'concrete', 16);
    for (let i = 0; i < bands; i++) {
      tube(radius((i + 1) / bands), radius(i / bands), height / bands, 0, 1 + (height * (i + 0.5)) / bands, 0,
        i % 2 ? '#c4402f' : '#f0ede4', 'concrete', 20);
    }
    tube(1.7, 1.7, 0.25, 0, height + 1.1, 0, DARK, 'metal', 20);
    tube(0.9, 0.9, 1.7, 0, height + 2, 0, new THREE.Color('#fff0bd').multiplyScalar(1.6), 'metal', 12);
    tube(0.1, 1.25, 1, 0, height + 3.3, 0, '#c4402f', 'metal', 16);
  }

  sailboat({ x, z, turn, size }) {
    const { add } = this.at(x, SEA_LEVEL, z, turn);
    const sheet = (corners) => {
      const flat = corners.flatMap(([a, y]) => [a * size, y * size, 0]);
      const back = [corners[0], corners[2], corners[1]].flatMap(([a, y]) => [a * size, y * size, -0.01]);
      add(triangles([...flat, ...back]), 'concrete', '#f7f5ee');
    };
    sheet([[-0.42, 0.16], [0.04, 0.16], [0.04, 1.3]]);
    sheet([[0.08, 0.12], [0.48, 0.1], [0.08, 1.05]]);
    add(new THREE.BoxGeometry(size, 0.12 * size, 0.2 * size).translate(0, 0.05 * size, 0), 'metal', '#ebe8df');
  }

  freighter({ x, z, length }) {
    const { box } = this.at(x, SEA_LEVEL, z);
    const colors = ['#b5503c', '#3e6a8c', '#c79a3c', '#5d8060'];
    box(length, 7, 14, 0, 2.5, 0, 'metal', '#3a4754');
    box(length * 0.1, 16, 13, -length * 0.4, 13, 0, 'metal', '#ebe8df');
    for (let i = 0; i < 9; i++) {
      const high = 4 + Math.floor(this.parts.random() * 3) * 2.6;
      box(length * 0.075, high, 13, length * (-0.29 + i * 0.085), 6 + high / 2, 0, 'metal', colors[i % colors.length]);
    }
  }

  // Lays the ground and builds what was added. The quay runs from the coast in the north to
  // `south`, with water at the coast and a wall on the other three sides.
  finish({ halfWidth, coast, south, yard }) {
    const { parts, scene, boxes } = this;
    const depth = south - coast;
    const middle = (coast + south) / 2;
    const mesh = (geometry, material, castShadow = false) => {
      const added = new THREE.Mesh(geometry, material);
      added.castShadow = castShadow;
      added.receiveShadow = true;
      scene.add(added);
      return added;
    };

    // The wall. Its top stones hide the seams between the panels.
    this.block({ x: 0, z: south, w: halfWidth * 2, h: 3, d: 0.5 });
    const walls = [wallGeometry(halfWidth * 2, false).translate(0, 0, south)];
    for (let x = 2 - halfWidth; x < halfWidth; x += 4) parts.box(3.985, 0.14, 0.72, x, 3.05, south, 'concrete', parts.vary('#e4e2da', 0.12));
    for (const side of [-1, 1]) {
      this.block({ x: side * halfWidth, z: middle, w: 0.5, h: 3, d: depth });
      walls.push(wallGeometry(depth, true).translate(side * halfWidth, 0, middle));
      for (let z = coast + 2; z < south; z += 4) {
        const length = Math.min(4, (south - z + 2));
        parts.box(0.72, 0.14, length - 0.015, side * halfWidth, 3.05, z - 2 + length / 2, 'concrete', parts.vary('#e4e2da', 0.12));
      }
    }
    mesh(mergeGeometries(walls), new THREE.MeshLambertMaterial({ map: createWallTexture() }), true);

    // Concrete by the water and asphalt behind it. The ground is darker beside `boxes`.
    mesh(groundGeometry(halfWidth * 2, coast + 0.6, yard, boxes, () => 1),
      new THREE.MeshLambertMaterial({ map: createPavingTexture(), vertexColors: true }));
    mesh(groundGeometry(halfWidth * 2, yard, south, boxes, () => 1.25),
      new THREE.MeshLambertMaterial({ map: createAsphaltTexture(), vertexColors: true }));
    this.addEdge(halfWidth, coast);
    this.addGround(halfWidth * 2, depth, 0, middle);

    // Water stops the player, except on a pier.
    const piers = [...(this.piers ?? [])].sort((a, b) => a.x - b.x);
    let from = -Infinity;
    for (const { x, width, to } of piers) {
      boxes.push({ minX: from, maxX: x - width / 2, minZ: -Infinity, maxZ: coast });
      boxes.push({ minX: x - width / 2, maxX: x + width / 2, minZ: -Infinity, maxZ: to });
      this.addGround(width, coast - to, x, (coast + to) / 2);
      from = x + width / 2;
    }
    boxes.push({ minX: from, maxX: Infinity, minZ: -Infinity, maxZ: coast });

    mesh(mergeGeometries(parts.list), new THREE.MeshLambertMaterial({ map: createPropTexture(), vertexColors: true }), true);
    if (this.signs.length) this.addSigns();
  }

  // What the tools hit when they point at the ground.
  addGround(width, depth, x, z) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2));
    ground.position.set(x, 0, z);
    ground.updateMatrixWorld();
    this.solids.push(ground);
  }

  // The stones and the timber along the quay's edge, and the coast that carries on beyond it.
  addEdge(halfWidth, coast) {
    const { parts } = this;
    const open = (x) => !(this.piers ?? []).some((pier) => Math.abs(x - pier.x) < pier.width / 2 + 0.4);
    for (let x = 0.5 - halfWidth; x < halfWidth; x++) {
      parts.box(0.985, 1.6, 0.6, x, -0.795, coast + 0.3, 'concrete', parts.vary('#d6d3c9', 0.16));
      if (open(x)) parts.box(1, 0.18, 0.2, x, 0.09, coast + 0.12, 'wood', parts.vary('#a08a68', 0.2));
    }
    for (let x = 2 - halfWidth; x < halfWidth; x += 4) {
      if (!open(x)) continue;
      parts.add(new THREE.TorusGeometry(0.3, 0.12, 8, 16).translate(x, -0.55, coast - 0.12), 'metal', '#2a2b2d');
    }
    const stone = '#a9a69c';
    for (const side of [-1, 1]) {
      const along = (from, to, z) => {
        for (let x = from; x < to; x += 15) parts.box(15, 1.6, 1.1, side * (x + 7.5), -0.98, z + 0.55, 'concrete', stone);
      };
      along(halfWidth, HEADLAND.from, coast);
      along(HEADLAND.from, 390, coast - HEADLAND.out);
      parts.box(0.5, 1.6, HEADLAND.out, side * (HEADLAND.from + 0.25), -0.98, coast - HEADLAND.out / 2, 'concrete', stone);
    }
  }

  // Every sign is a row of one picture.
  addSigns() {
    const row = 128;
    const width = 1024;
    const [canvas, ctx] = createCanvas(width, row * this.signs.length);
    ctx.font = `700 ${row * 0.72}px "Arial Narrow", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pictures = this.signs.map(({ text, x, y, z, facing, width: size, color = '#f1efe6', background }, i) => {
      const share = Math.min(1, (ctx.measureText(text).width + 60) / width); // how much of the row it fills
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(0, i * row + 2, share * width, row - 4);
      }
      ctx.fillStyle = color;
      ctx.fillText(text, (share * width) / 2, (i + 0.53) * row, share * width - 40);
      const picture = new THREE.PlaneGeometry(size, (size * row) / (share * width));
      const { uv } = picture.attributes;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * share, 1 - (i + 1 - uv.getY(j)) / this.signs.length);
      const [toX, , toZ] = facing;
      return picture.rotateY(Math.atan2(toX, toZ)).translate(x + toX * 0.015, y, z + toZ * 0.015);
    });
    const mesh = new THREE.Mesh(mergeGeometries(pictures), new THREE.MeshLambertMaterial({
      map: toTexture(canvas), transparent: true, depthWrite: false,
    }));
    mesh.receiveShadow = true;
    mesh.renderOrder = -1; // under the stains
    this.scene.add(mesh);
  }
}

// The market square's scenery: cobbles, walls, a fountain, stalls, a market hall and
// smaller things. src/places/marketSquare.js says what stands where.
//
// To add a new kind of thing, add an entry to FURNITURE. To sell something new at a stall,
// add an entry to GOODS. Everything is merged into a few meshes, because every separate
// mesh costs a draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCobbleTexture, createLeafTexture, createPictureTexture, PICTURES } from './marketTextures.js';
import { createRandom } from './random.js';
import { addCrate, addLamp, groundGeometry, Parts, wallGeometry } from './street.js';
import { createPavingTexture, createPropTexture, createWallTexture } from './streetTextures.js';

const WALL_HEIGHT = 3;
const WALL_PANEL = 4; // metres between the posts of the boundary wall
const PAVING_LIFT = 0.012; // paving lies this far above the cobbles, and below the stains
const SHEET = 1024;

const WOOD = '#c9a57a';
const DARK_WOOD = '#6e4f34';
const IRON = '#454c50';
const STONE = '#d8d2c2';
const COPPER = '#7fae9d';
const LEAF = '#b7c190';

const { sin, cos, PI } = Math;

// Collects what one thing is made of, around its own middle and facing +z.
export class Model {
  constructor(random) {
    this.random = random;
    this.props = new Parts(); // painted wood, metal, stone, food and so on
    this.props.random = random;
    this.pictures = [];
    this.leaves = [];
  }

  box(...args) {
    this.props.box(...args);
  }

  add(geometry, quarter, tint) {
    this.props.add(geometry, quarter, tint);
  }

  // Like `add`, but keeps the shading of a curved surface.
  round(source, quarter, tint) {
    const geometry = source.index ? source.toNonIndexed() : source;
    const normal = geometry.attributes.normal.clone();
    this.props.add(geometry, quarter, tint);
    geometry.setAttribute('normal', normal);
  }

  // A tube or post standing at a point.
  post(top, bottom, height, x, y, z, quarter, tint, sides = 10) {
    this.round(new THREE.CylinderGeometry(top, bottom, height, sides).translate(x, y + height / 2, z), quarter, tint);
  }

  // The top half of a ball, for fruit and the like. Nobody sees the other half.
  dome(radius, x, y, z, tint, squash = 1) {
    this.round(new THREE.SphereGeometry(radius, 7, 3, 0, PI * 2, 0, PI * 0.6)
      .scale(1, squash, 1).translate(x, y, z), 'concrete', tint);
  }

  // Shows one of PICTURES on a surface.
  picture(name, geometry) {
    const [left, top, w, h] = PICTURES[name];
    const { uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (left + 1 + uv.getX(i) * (w - 2)) / SHEET, 1 - (top + 1 + (1 - uv.getY(i)) * (h - 2)) / SHEET);
    }
    this.pictures.push(geometry);
  }
}

// What a stall can sell. Each one fills a table that is `width` wide, from z = 0.02 at the
// back to z = 0.88 at the front, with its top at y = `top`.
export const GOODS = {
  fruit: (model, width, top) => trays(model, width, top, ['#d8402f', '#ef9a2d', '#a9c23f', '#f0cf3f', '#8f2f45']),
  vegetables: (model, width, top) => trays(model, width, top, ['#c9462f', '#6f9a45', '#e08a35', '#5a3a5e', '#d9c9a0']),

  flowers(model, width, top) {
    const { random } = model;
    const colors = ['#e2574c', '#f2c541', '#e58fb0', '#f4efe6', '#8f6bb8'];
    for (let i = 0; i < 12; i++) {
      const x = ((i % 6) + 0.5) * (width / 6) - width / 2;
      const z = i < 6 ? 0.24 : 0.66;
      model.post(0.12, 0.09, 0.24, x, top, z, 'metal', '#a9b3b5', 9);
      model.dome(0.17, x, top + 0.26, z, '#5f8440', 0.9);
      for (let bloom = 0; bloom < 9; bloom++) {
        const angle = bloom * 2.4;
        const far = 0.055 * Math.sqrt(bloom);
        model.dome(0.045, x + cos(angle) * far, top + 0.43 - far * 0.6 + random() * 0.03, z + sin(angle) * far, colors[(i * 2) % 5]);
      }
    }
  },

  // Jars of honey and bottles of syrup.
  honey(model, width, top) {
    const { random } = model;
    const colors = ['#e09a24', '#c9701c', '#f0bd4a', '#8e3f1c'];
    for (let row = 0; row < 3; row++) {
      const y = top + (2 - row) * 0.13;
      model.box(width - 0.1, 0.13 * (3 - row), 0.26, 0, top + (0.13 * (3 - row)) / 2 - 0.065, 0.2 + row * 0.25, 'wood', WOOD);
      for (let i = 0; i < 13; i++) {
        const x = ((i + 0.5) / 13 - 0.5) * (width - 0.2);
        const height = row ? 0.13 : 0.24;
        const color = colors[Math.floor((i / 13) * 4)];
        model.post(0.06, 0.06, height, x, y + 0.065, 0.2 + row * 0.25, 'metal', model.props.vary(color, 0.15), 8);
        model.post(row ? 0.062 : 0.025, row ? 0.062 : 0.05, 0.035, x, y + 0.065 + height, 0.2 + row * 0.25, 'metal', random() < 0.5 ? '#e9e2cf' : '#b5463a', 8);
      }
    }
  },

  bread(model, width, top) {
    const { random } = model;
    for (let basket = 0; basket < 8; basket++) {
      const x = ((basket % 4) + 0.5) * (width / 4) - width / 2;
      const z = basket < 4 ? 0.24 : 0.67;
      model.box(width / 4 - 0.08, 0.12, 0.38, x, top + 0.06, z, 'wood', '#b98a52');
      for (let i = 0; i < 6; i++) {
        const long = basket % 2 ? 1.9 : 1.15;
        model.round(new THREE.SphereGeometry(0.085, 8, 4, 0, PI * 2, 0, PI * 0.6).scale(1, 0.8, long).rotateY((random() - 0.5) * 0.5)
          .translate(x + ((i % 3) - 1) * 0.18, top + 0.13 + (i > 2 ? 0.05 : 0), z + (i > 2 ? -0.08 : 0.07)), 'concrete', model.props.vary('#d79a52', 0.3));
      }
    }
  },
};

// Two rows of tilted wooden trays, with one color in each.
function trays(model, width, top, colors) {
  const { random } = model;
  const step = width / colors.length;
  for (let row = 0; row < 2; row++) {
    const y = top + (row ? 0.05 : 0.17);
    const z = row ? 0.68 : 0.24;
    colors.forEach((_, i) => {
      const x = (i + 0.5) * step - width / 2;
      const color = colors[(i + row * 2) % colors.length];
      model.box(step - 0.04, 0.1 + (1 - row) * 0.12, 0.4, x, y - (1 - row) * 0.06, z, 'wood', model.props.vary(WOOD, 0.2));
      for (let fruit = 0; fruit < 12; fruit++) {
        model.dome(0.066, x + ((fruit % 4) - 1.5) * 0.125, y + 0.07 + random() * 0.02,
          z + (Math.floor(fruit / 4) - 1) * 0.12, model.props.vary(color, 0.2));
      }
    });
  }
}

// A strip of cloth in two colors, sloping down from (y0, z0) to (y1, z1), with a scalloped
// edge hanging from its lower end.
function awning(model, width, [y0, z0], [y1, z1], colors) {
  const stripes = Math.round(width / 0.3);
  const w = width / stripes;
  const length = Math.hypot(y1 - y0, z1 - z0);
  for (let i = 0; i < stripes; i++) {
    const x = (i + 0.5) * w - width / 2;
    const color = colors[i % 2];
    model.add(new THREE.BoxGeometry(w, 0.02, length).rotateX(Math.atan2(y0 - y1, z1 - z0))
      .translate(x, (y0 + y1) / 2, (z0 + z1) / 2), 'concrete', color);
    model.box(w, 0.1, 0.02, x, y1 - 0.05, z1, 'concrete', color);
    model.add(new THREE.CylinderGeometry(w / 2, w / 2, 0.02, 8, 1, false, -PI / 2, PI)
      .rotateX(PI / 2).translate(x, y1 - 0.1, z1), 'concrete', color);
  }
}

// What can stand on the square. Each entry has these members:
//   size   [width, height, depth] of the box that the player bumps into and the tools hit,
//          or a function that returns it
//   build  adds its parts to a Model. `item` is the entry from the place's list.
export const FURNITURE = {
  // item: goods, colors (of the awning; leave it out for a table without one)
  stall: {
    size: [3.2, 0.95, 1.8],
    build(model, { goods, colors }) {
      const top = 0.86;
      model.box(3.1, 0.05, 0.95, 0, top - 0.025, 0.42, 'wood', WOOD);
      for (let i = 0; i < 10; i++) {
        model.box(0.3, top - 0.12, 0.03, (i - 4.5) * 0.31, top / 2 - 0.02, 0.84, 'wood', model.props.vary(WOOD, 0.3));
      }
      for (const x of [-1.52, 1.52]) {
        model.box(0.03, top - 0.12, 0.8, x, top / 2 - 0.02, 0.42, 'wood', model.props.vary(DARK_WOOD, 0.2));
      }
      GOODS[goods](model, 2.95, top);
      for (const [x, size] of [[-1.05, 0.55], [-0.45, 0.5], [0.95, 0.6]]) addCrate(model.props, x, -0.55, size, WOOD);
      if (!colors) return;
      for (const x of [-1.5, 1.5]) {
        model.box(0.07, 2.7, 0.07, x, 1.35, -0.82, 'wood', DARK_WOOD);
        model.box(0.07, 2.36, 0.07, x, 1.18, 0.84, 'wood', DARK_WOOD);
      }
      awning(model, 3.4, [2.76, -0.9], [2.32, 1.15], colors);
    },
  },

  bench: {
    size: [1.8, 0.5, 0.6],
    build(model) {
      for (const x of [-0.75, 0.75]) {
        model.box(0.06, 0.44, 0.45, x, 0.22, 0.02, 'metal', IRON);
        model.box(0.06, 0.5, 0.05, x, 0.66, -0.23, 'metal', IRON);
      }
      for (let i = 0; i < 4; i++) model.box(1.8, 0.04, 0.1, 0, 0.45, -0.14 + i * 0.12, 'wood', model.props.vary(WOOD, 0.2));
      for (let i = 0; i < 3; i++) model.box(1.8, 0.1, 0.035, 0, 0.58 + i * 0.13, -0.19, 'wood', model.props.vary(WOOD, 0.2));
    },
  },

  // A small table with two chairs under a parasol. item: colors
  cafe: {
    size: [1.7, 0.75, 0.9],
    build(model, { colors }) {
      model.post(0.42, 0.42, 0.04, 0, 0.72, 0, 'wood', '#e6d7bd', 18);
      model.post(0.03, 0.03, 2.4, 0, 0, 0, 'metal', '#dfe0dc', 8);
      model.post(0.24, 0.28, 0.07, 0, 0, 0, 'metal', IRON, 14);
      for (let i = 0; i < 8; i++) {
        model.round(new THREE.ConeGeometry(1.35, 0.5, 2, 1, true, (i / 8) * PI * 2, PI / 4)
          .translate(0, 2.42, 0), 'concrete', colors[i % 2]);
        model.round(new THREE.CylinderGeometry(1.35, 1.35, 0.14, 2, 1, true, (i / 8) * PI * 2, PI / 4)
          .translate(0, 2.1, 0), 'concrete', colors[i % 2]);
      }
      for (const side of [-1, 1]) {
        model.box(0.38, 0.035, 0.4, side * 0.62, 0.46, 0, 'wood', '#a9744a');
        model.box(0.035, 0.32, 0.38, side * 0.81, 0.74, 0, 'wood', '#a9744a');
        for (const x of [0.45, 0.79]) {
          for (const z of [-0.17, 0.17]) model.box(0.025, x > 0.7 ? 0.9 : 0.46, 0.025, side * x, x > 0.7 ? 0.45 : 0.23, z, 'metal', IRON);
        }
      }
    },
  },

  tree: {
    size: [1.3, 0.6, 1.3],
    build(model) {
      const { random } = model;
      for (const side of [-1, 1]) {
        for (const [w, d, x, z] of [[1.3, 0.12, 0, side * 0.59], [0.12, 1.06, side * 0.59, 0]]) {
          model.box(w, 0.55, d, x, 0.275, z, 'concrete', STONE);
        }
      }
      model.box(1.08, 0.04, 1.08, 0, 0.46, 0, 'concrete', '#5a4634');
      model.post(0.1, 0.17, 2.1, 0, 0.4, 0, 'wood', '#8a7660', 9);
      const upright = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 5; i++) {
        const out = new THREE.Vector3(cos(i * 1.26), 1.5, sin(i * 1.26)).normalize();
        model.round(new THREE.CylinderGeometry(0.03, 0.07, 1.3, 6).translate(0, 0.65, 0)
          .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(upright, out)).translate(0, 2.3, 0), 'wood', '#8a7660');
      }
      // Bunches of leaves on an uneven ball, each facing outward.
      const middle = new THREE.Vector3(0, 3.7, 0);
      const forward = new THREE.Vector3(0, 0, 1);
      for (let i = 0; i < 150; i++) {
        const y = 1 - (2 * (i + 0.5)) / 150;
        const flat = Math.sqrt(1 - y * y);
        const out = new THREE.Vector3(cos(i * 2.4) * flat, y, sin(i * 2.4) * flat);
        const lump = 0.2 * sin(out.x * 4 + 1) * cos(out.z * 4 + out.y * 3);
        const far = 1 + lump + random() * 0.55;
        const tilted = out.clone().add(new THREE.Vector3(random() - 0.5, random() - 0.2, random() - 0.5)).normalize();
        const card = new THREE.PlaneGeometry(0.95, 0.95).rotateZ(random() * 6)
          .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(forward, tilted))
          .translate(out.x * far, middle.y + out.y * far * 0.95, out.z * far);
        // Leaves deep inside and underneath get less light.
        const tint = new THREE.Color(LEAF).multiplyScalar((0.55 + 0.45 * (far - 0.8) / 0.95) * (0.9 + 0.25 * y) * 1.5);
        const { normal } = card.attributes;
        const colors = [];
        for (let corner = 0; corner < normal.count; corner++) {
          normal.setXYZ(corner, out.x, out.y, out.z);
          colors.push(tint.r, tint.g, tint.b);
        }
        card.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        model.leaves.push(card);
      }
    },
  },

  // A column covered in posters.
  posters: {
    size: [1.2, 3, 1.2],
    build(model) {
      model.post(0.66, 0.7, 0.35, 0, 0, 0, 'concrete', STONE, 20);
      model.post(0.58, 0.58, 2.2, 0, 0.35, 0, 'concrete', '#c9bda2', 20);
      model.post(0.72, 0.66, 0.14, 0, 2.55, 0, 'metal', '#4f7a68', 20);
      model.round(new THREE.ConeGeometry(0.7, 0.45, 20).translate(0, 2.91, 0), 'metal', '#4f7a68');
      model.round(new THREE.SphereGeometry(0.08, 10, 6).translate(0, 3.18, 0), 'metal', '#c9a24a');
      for (let i = 0; i < 4; i++) {
        model.picture(`poster${i % 3}`, new THREE.CylinderGeometry(0.59, 0.59, 1.5, 6, 1, true, i * (PI / 2) + 0.12, PI / 2 - 0.24)
          .translate(0, 1.45, 0).toNonIndexed());
      }
    },
  },

  // item: size, tint
  crate: {
    size: ({ size }) => [size, size, size],
    build: (model, { size, tint = WOOD }) => addCrate(model.props, 0, 0, size, tint),
  },

  barrel: {
    size: [0.62, 0.85, 0.62],
    build(model) {
      const points = [[0.24, 0], [0.3, 0.25], [0.31, 0.42], [0.3, 0.6], [0.24, 0.85]].map((point) => new THREE.Vector2(...point));
      model.round(new THREE.LatheGeometry(points, 14), 'wood', '#a97c4c');
      model.post(0.23, 0.23, 0.02, 0, 0.8, 0, 'wood', DARK_WOOD, 14);
      for (const [y, r] of [[0.1, 0.275], [0.26, 0.308], [0.56, 0.308], [0.72, 0.28]]) model.post(r, r, 0.045, 0, y, 0, 'metal', IRON, 14);
    },
  },

  fountain: {
    size: [5.4, 0.62, 5.4],
    build(model) {
      const sides = 16;
      const ring = (radius, height, depth, y, tint) => {
        const w = 2 * radius * Math.tan(PI / sides);
        for (let i = 0; i < sides; i++) {
          model.add(new THREE.BoxGeometry(w, height, depth).translate(0, y, radius - depth / 2).rotateY((i / sides) * PI * 2),
            'concrete', model.props.vary(tint, 0.12));
        }
      };
      ring(2.7, 0.14, 0.5, 0.07, '#c9c2b0');
      ring(2.58, 0.4, 0.34, 0.33, STONE);
      ring(2.7, 0.1, 0.55, 0.57, '#e6e0d0');
      model.picture('water', new THREE.CircleGeometry(2.3, 24).rotateX(-PI / 2).translate(0, 0.46, 0).toNonIndexed());
      const lathe = (points, y) => model.round(
        new THREE.LatheGeometry(points.map((point) => new THREE.Vector2(...point)), 24).translate(0, y, 0), 'concrete', STONE);
      lathe([[0.62, 0], [0.6, 0.5], [0.45, 0.6], [0.26, 0.75], [0.22, 1.25], [0.34, 1.45]], 0.1);
      lathe([[0.3, 0], [0.85, 0.12], [1.15, 0.34], [1.2, 0.42], [1.1, 0.42], [1, 0.3]], 1.5);
      model.picture('water', new THREE.CircleGeometry(1.04, 20).rotateX(-PI / 2).translate(0, 1.86, 0).toNonIndexed());
      lathe([[0.26, 0], [0.14, 0.18], [0.1, 0.55], [0.22, 0.68], [0.24, 0.8], [0.12, 0.98], [0, 1.02]], 1.8);
    },
  },
};

// Which box a thing takes up once it is turned. Quarter turns only.
export function footprint({ kind, x, z, turn = 0, ...item }) {
  const { size } = FURNITURE[kind];
  const [w, h, d] = typeof size === 'function' ? size(item) : size;
  const sideways = Math.abs(sin(turn)) > 0.5;
  return { x, z, w: sideways ? d : w, h, d: sideways ? w : d };
}

const COLUMN = 0.36;

// The boxes around the hall's columns.
export const hallFootprints = ({ x, z, columns }) =>
  columns.map(([dx, dz]) => ({ x: x + dx, z: z + dz, w: COLUMN, h: 3.5, d: COLUMN }));

// An open hall with a copper roof and a clock tower, around its own middle.
function buildHall(model, { w, d, columns }) {
  const eaves = 3.5;
  const pitch = 0.5;
  const half = w / 2 + 0.55;
  const ridge = eaves + half * pitch;
  for (const [x, z] of columns) {
    model.box(COLUMN + 0.14, 0.35, COLUMN + 0.14, x, 0.175, z, 'concrete', STONE);
    model.box(COLUMN - 0.1, eaves - 0.35, COLUMN - 0.1, x, 0.35 + (eaves - 0.35) / 2, z, 'wood', DARK_WOOD);
    for (const side of [-1, 1]) {
      if (Math.abs(z + side) > d / 2) continue; // it would stick out of the end
      model.add(new THREE.BoxGeometry(0.12, 1.1, 0.12).rotateX(side * 0.8).translate(x, eaves - 0.4, z + side * 0.42), 'wood', DARK_WOOD);
    }
  }
  for (const x of [-w / 2, w / 2]) model.box(0.24, 0.26, d + 0.5, x, eaves, 0, 'wood', DARK_WOOD);
  for (const z of new Set(columns.map(([, z]) => z))) {
    model.box(w, 0.22, 0.2, 0, eaves, z, 'wood', DARK_WOOD);
    model.box(0.16, ridge - eaves, 0.16, 0, (ridge + eaves) / 2, z, 'wood', DARK_WOOD);
  }

  // Sheets of copper with raised seams.
  const length = Math.hypot(half, half * pitch);
  const sheets = Math.round((d + 1.2) / 0.6);
  const sheet = (d + 1.2) / sheets;
  for (const side of [-1, 1]) {
    const lay = (geometry, lift) => geometry.translate(0, lift, 0).rotateZ(-side * Math.atan(pitch))
      .translate((side * half) / 2, (eaves + ridge) / 2 + 0.12, 0);
    for (let i = 0; i <= sheets; i++) {
      const z = i * sheet - (d + 1.2) / 2;
      model.add(lay(new THREE.BoxGeometry(length, 0.07, 0.05), 0.04).translate(0, 0, z), 'metal', '#5f8f80');
      if (i < sheets) model.add(lay(new THREE.BoxGeometry(length, 0.05, sheet), 0).translate(0, 0, z + sheet / 2), 'metal', model.props.vary(COPPER, 0.18));
    }
  }
  model.box(0.3, 0.1, d + 1.25, 0, ridge + 0.16, 0, 'metal', '#5f8f80');
  // Boards that close the two ends.
  const boards = Math.round(w / 0.3);
  for (const side of [-1, 1]) {
    for (let i = 0; i < boards; i++) {
      const x = (i + 0.5) * (w / boards) - w / 2;
      const height = Math.max(0.1, ridge - eaves - Math.abs(x) * pitch);
      model.box(w / boards - 0.015, height, 0.05, x, eaves + height / 2, side * (d / 2 + 0.2), 'wood', model.props.vary('#a57c52', 0.25));
    }
  }

  const tower = 1.6;
  const base = ridge - 0.45;
  const height = 2.1;
  for (let i = 0; i < 4; i++) {
    const turn = (geometry) => geometry.rotateY((i * PI) / 2);
    for (const x of [-0.4, 0.4]) {
      model.add(turn(new THREE.BoxGeometry(tower / 2, height, 0.06).translate(x, base + height / 2, tower / 2 - 0.03)), 'wood', '#e4dcc6');
    }
    model.add(turn(new THREE.BoxGeometry(0.16, height, 0.16).translate(tower / 2, base + height / 2, tower / 2)), 'wood', STONE);
    model.picture('clock', turn(new THREE.PlaneGeometry(1.15, 1.15).translate(0, base + 1.35, tower / 2 + 0.02)).toNonIndexed());
  }
  model.box(tower + 0.4, 0.12, tower + 0.4, 0, base + height + 0.02, 0, 'wood', STONE);
  model.add(new THREE.ConeGeometry(1.45, 1.3, 4, 1).rotateY(PI / 4).translate(0, base + height + 0.72, 0), 'metal', COPPER);
  model.post(0.02, 0.03, 0.7, 0, base + height + 1.3, 0, 'metal', '#c9a24a', 6);
  model.round(new THREE.SphereGeometry(0.1, 10, 6).translate(0, base + height + 1.6, 0), 'metal', '#c9a24a');
}

// Little flags on a rope that sags between two points.
function buildFlags(model, [from, to]) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const along = b.clone().sub(a);
  const sag = along.length() * 0.055;
  const at = (t) => a.clone().addScaledVector(along, t).add(new THREE.Vector3(0, -4 * sag * t * (1 - t), 0));
  const count = Math.round(along.length() / 0.55);
  const colors = ['#d8493a', '#f2c23e', '#3f8f86', '#f0eadb', '#4f74a8'];
  const rope = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => at(i / 12)));
  model.round(new THREE.TubeGeometry(rope, 24, 0.012, 3), 'metal', '#5a544a');
  for (let i = 0; i < count; i++) {
    const [left, right] = [at((i + 0.2) / count), at((i + 0.8) / count)];
    const tip = at((i + 0.5) / count).add(new THREE.Vector3((model.random() - 0.5) * 0.1, -0.36, 0));
    const corners = [left, right, tip, right, left, tip].flatMap((point) => point.toArray()); // both sides
    const flag = new THREE.BufferGeometry();
    flag.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
    model.add(flag, 'concrete', colors[i % colors.length]);
  }
}

// The posts and the top of the boundary wall.
function buildWallTrim(model, halfWidth, halfDepth) {
  const run = (half, place) => {
    for (let at = -half; at <= half; at += WALL_PANEL) {
      place(at, 0.34, WALL_HEIGHT - 0.02, 0.62, (WALL_HEIGHT - 0.02) / 2);
      if (at < half) place(at + WALL_PANEL / 2, WALL_PANEL - 0.015, 0.14, 0.72, WALL_HEIGHT + 0.05);
    }
  };
  for (const side of [-1, 1]) {
    run(halfWidth, (x, w, h, d, y) => model.box(w, h, d, x, y, side * halfDepth, 'concrete', model.props.vary('#e4e2da', 0.12)));
    run(halfDepth, (z, w, h, d, y) => model.box(d, h, w, side * halfWidth, y, z, 'concrete', model.props.vary('#e4e2da', 0.12)));
  }
}

// Adds the square to the scene. Call it after the houses, so that the ground is shaded
// around them. The lists come from the place's file:
//   houses     as for addHouses. A house with a `sign`, from SIGNS, gets it over its door.
//   furniture  { kind, x, z, turn }, with a kind from FURNITURE and whatever that one needs
//   hall       { x, z, w, d, columns }, with the columns as [x, z] from the hall's middle
//   lamps      [x, z]
//   flags      [from, to]: points between which a rope with little flags hangs
//   paving     { x, z, w, d }: slabs instead of cobbles
export function addMarket({
  scene, boxes, solids, halfWidth, halfDepth, houses, furniture, hall, lamps, flags, paving,
}) {
  const width = halfWidth * 2;
  const depth = halfDepth * 2;
  const random = createRandom(23);
  const everything = new Model(random);

  // Adds what `build` makes, turned and moved into place.
  function put({ x, z, turn = 0 }, build) {
    const model = new Model(random);
    build(model);
    for (const [from, into] of [[model.props.list, everything.props.list], [model.pictures, everything.pictures], [model.leaves, everything.leaves]]) {
      for (const geometry of from) into.push(geometry.rotateY(turn).translate(x, 0, z));
    }
  }

  function addMesh(geometry, material, castShadow = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // Tools hit simple invisible shapes, which is much faster than testing every part.
  function addCollider(geometry, x, y, z) {
    const mesh = new THREE.Mesh(geometry);
    mesh.position.set(x, y, z);
    mesh.updateMatrixWorld();
    mesh.visible = false;
    scene.add(mesh);
    solids.push(mesh);
  }

  function addObstacle({ x, z, w, h, d }) {
    addCollider(new THREE.BoxGeometry(w, h, d), x, h / 2, z);
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  for (const side of [-1, 1]) {
    addObstacle({ x: 0, z: side * halfDepth, w: width, h: WALL_HEIGHT, d: 0.5 });
    addObstacle({ x: side * halfWidth, z: 0, w: 0.5, h: WALL_HEIGHT, d: depth });
  }
  buildWallTrim(everything, halfWidth, halfDepth);

  for (const item of furniture) {
    addObstacle(footprint(item));
    put(item, (model) => FURNITURE[item.kind].build(model, item));
  }
  hallFootprints(hall).forEach(addObstacle);
  put(hall, (model) => buildHall(model, hall));
  for (const [x, z] of lamps) {
    addObstacle({ x, z, w: 0.16, h: 4.6, d: 0.16 });
    addLamp(everything.props, x, z);
  }
  for (const line of flags) buildFlags(everything, line);
  for (const { x, z, d, sign } of houses) {
    if (!sign) continue;
    const front = z - Math.sign(z) * (d / 2);
    put({ x, z: front, turn: z > 0 ? PI : 0 }, (model) => {
      model.box(3.8, 0.56, 0.06, 0, 3.1, 0.03, 'wood', DARK_WOOD);
      model.picture(sign, new THREE.PlaneGeometry(3.7, 0.46).translate(0, 3.1, 0.065).toNonIndexed());
    });
  }

  const colored = (map) => new THREE.MeshLambertMaterial({ map, vertexColors: true });
  addMesh(mergeGeometries(everything.props.list), colored(createPropTexture()));
  addMesh(mergeGeometries(everything.pictures), new THREE.MeshLambertMaterial({ map: createPictureTexture() }), false);
  if (everything.leaves.length) {
    const leaves = colored(createLeafTexture(random));
    leaves.alphaTest = 0.5;
    leaves.side = THREE.DoubleSide;
    addMesh(mergeGeometries(everything.leaves), leaves);
  }
  addMesh(mergeGeometries([-1, 1].flatMap((side) => [
    wallGeometry(width, false).translate(0, 0, side * halfDepth),
    wallGeometry(depth, true).translate(side * halfWidth, 0, 0),
  ])), new THREE.MeshLambertMaterial({ map: createWallTexture() }));

  addMesh(groundGeometry(width, -halfDepth, halfDepth, boxes, () => 1), colored(createCobbleTexture()), false);
  addMesh(mergeGeometries(paving.map(({ x, z, w, d }) => {
    const around = boxes.map(({ minX, maxX, ...rest }) => ({ minX: minX - x, maxX: maxX - x, ...rest }));
    return groundGeometry(w, z - d / 2, z + d / 2, around, () => 1).translate(x, PAVING_LIFT, 0);
  })), colored(createPavingTexture()), false);
  addCollider(new THREE.PlaneGeometry(width, depth).rotateX(-PI / 2), 0, 0, 0);
}

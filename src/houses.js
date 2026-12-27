// The four houses. Everything that shares a material is merged into one mesh, so all
// the houses together take five draw calls. Units are metres.
import * as THREE from 'three';
import { Color, Vector3 } from 'three';
import { createHouseTextures, OPENING_CELLS } from './houseTextures.js';

const RECESS = 0.14; // how deep doors and windows sit in the wall
const PLINTH = 0.3;
const PITCH = 0.5; // how far the roof climbs per metre
const EAVES = 0.4;
const VERGE = 0.3; // how far the roof sticks out past the side walls
const ROOF_ROWS = 16;
const WALL_TILE = { brick: 2.7, plaster: 4 };
const ROOF_TILE = 2.4; // matches 8 rows of the roof texture
const UP = new Vector3(0, 1, 0);

const TRIM = '#e4dfd2';
const METAL = '#50565b';
const STONE = '#a7a499';

// `door` and `windows` are distances along the front from the middle of the house, in
// the direction of x. They leave room for the stains, which test/houses.test.js checks.
export const HOUSES = [
  { x: -10, z: -12, w: 9, d: 8, h: 5, wall: 'brick', tint: '#ffffff', roof: '#a3abb8', paint: '#2f5a68', door: -0.6, windows: [-3.1, 3.5], chimney: 2.6 },
  { x: 8, z: -12, w: 10, d: 8, h: 4.4, wall: 'plaster', tint: '#f3e6c8', roof: '#d98a68', paint: '#4d6b4a', door: 0.6, windows: [-3.8, 3.2], chimney: -3 },
  { x: -8, z: 12, w: 10, d: 8, h: 4.4, wall: 'plaster', tint: '#dfe5df', roof: '#b58876', paint: '#8c3a30', door: 0.6, windows: [-3.8, 3.2], chimney: 3 },
  { x: 10, z: 12, w: 9, d: 8, h: 5, wall: 'brick', tint: '#eed9cd', roof: '#979da6', paint: '#3a4560', door: 0, windows: [-2.9, 2.9], chimney: -2.6 },
];

// A wall seen from outside: `origin` is its bottom left corner and `right` runs along it.
function createFace(house, normal, width) {
  const right = new Vector3().crossVectors(UP, normal);
  const origin = new Vector3(house.x, 0, house.z)
    .addScaledVector(normal, (normal.x ? house.w : house.d) / 2)
    .addScaledVector(right, -width / 2);
  return { normal, right, origin, width, openings: [] };
}

// The four walls of a house and the doors and windows in them.
export function houseFaces(house) {
  const { w, d, h } = house;
  const street = -Math.sign(house.z); // fronts face the street
  const front = createFace(house, new Vector3(0, 0, street), w);
  const back = createFace(house, new Vector3(0, 0, -street), w);
  const sides = [-1, 1].map((side) => createFace(house, new Vector3(side, 0, 0), d));

  const upstairs = { y0: h - 1.4, y1: h - 0.4 };
  const downstairs = { y0: 0.95, y1: 2.35 };
  let seed = Math.abs(house.x);
  // `towards` is a world direction and `offset` a distance along it from the middle.
  const open = (face, towards, offset, width, y, kind = 'window') => {
    const u = face.width / 2 + offset * Math.sign(face.right.dot(towards));
    const cell = kind === 'door' ? 'door' : `window${seed++ % 3}`;
    face.openings.push({ kind, cell, u0: u - width / 2, u1: u + width / 2, ...y });
  };

  const east = new Vector3(1, 0, 0);
  open(front, east, house.door, 1, { y0: 0.15, y1: 2.25 }, 'door');
  for (const offset of house.windows) {
    open(front, east, offset, 1.1, downstairs);
    open(front, east, offset, 1.1, upstairs);
    open(back, east, offset, 1.1, upstairs);
  }
  open(front, east, house.door, 1.1, upstairs);
  open(back, east, 0, 1.1, downstairs);

  const rear = new Vector3(0, 0, -street);
  for (const face of sides) {
    open(face, rear, 2.2, 1.1, downstairs);
    for (const offset of [-2.2, 2.2]) open(face, rear, offset, 1.1, upstairs);
  }
  return [front, back, ...sides];
}

// The parts of a wall that are cut out or stick out, where a stain would not lie flat.
export function reliefAreas(face) {
  return [
    { u0: 0, u1: face.width, y0: 0, y1: PLINTH },
    ...face.openings.map(({ kind, u0, u1, y0, y1 }) =>
      kind === 'door'
        ? { u0: u0 - 0.2, u1: u1 + 0.2, y0: 0, y1: y1 + 0.35 }
        : { u0: u0 - 0.1, u1: u1 + 0.1, y0: y0 - 0.09, y1: y1 + 0.15 }),
  ];
}

// Collects flat four-sided pieces into one geometry.
class Builder {
  positions = [];
  normals = [];
  uvs = [];
  colors = [];
  index = [];

  // Corners run counterclockwise from the bottom left, seen from outside. `colors` is
  // one color, or one for the bottom edge and one for the top.
  quad(corners, uvs, colors) {
    const first = this.positions.length / 3;
    const [a, b, , d] = corners;
    const normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize();
    const [bottom, top] = Array.isArray(colors) ? colors : [colors, colors];
    corners.forEach((corner, i) => {
      this.positions.push(...corner);
      this.normals.push(...normal);
      this.uvs.push(...uvs[i]);
      this.colors.push(...(i < 2 ? bottom : top));
    });
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  // A box, possibly slanted, from one corner and its three edges (right, up, out).
  block(corner, right, up, out, color, tile = 1) {
    const at = (r, u, o) =>
      corner.clone().addScaledVector(right, r).addScaledVector(up, u).addScaledVector(out, o);
    const [w, h, d] = [right, up, out].map((edge) => edge.length() / tile);
    const uvs = (u, v) => [[0, 0], [u, 0], [u, v], [0, v]];
    this.quad([at(0, 0, 1), at(1, 0, 1), at(1, 1, 1), at(0, 1, 1)], uvs(w, h), color);
    this.quad([at(1, 0, 0), at(0, 0, 0), at(0, 1, 0), at(1, 1, 0)], uvs(w, h), color);
    this.quad([at(1, 0, 1), at(1, 0, 0), at(1, 1, 0), at(1, 1, 1)], uvs(d, h), color);
    this.quad([at(0, 0, 0), at(0, 0, 1), at(0, 1, 1), at(0, 1, 0)], uvs(d, h), color);
    this.quad([at(0, 1, 1), at(1, 1, 1), at(1, 1, 0), at(0, 1, 0)], uvs(w, d), color);
    this.quad([at(0, 0, 0), at(1, 0, 0), at(1, 0, 1), at(0, 0, 1)], uvs(w, d), color);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    const attribute = (values, size) => new THREE.Float32BufferAttribute(values, size);
    geometry.setAttribute('position', attribute(this.positions, 3));
    geometry.setAttribute('normal', attribute(this.normals, 3));
    geometry.setAttribute('uv', attribute(this.uvs, 2));
    geometry.setAttribute('color', attribute(this.colors, 3));
    geometry.setIndex(this.index);
    return geometry;
  }
}

const vertical = (length) => new Vector3(0, length, 0);
const ascending = (values) => [...new Set(values)].sort((a, b) => a - b);

function addWall(parts, house, face) {
  const { h } = house;
  const { origin, right, normal, width, openings } = face;
  const wall = parts[house.wall];
  const tile = WALL_TILE[house.wall];
  const tint = new Color(house.tint);
  const at = (u, y, out = 0) =>
    origin.clone().addScaledVector(right, u).addScaledVector(UP, y).addScaledVector(normal, out);
  const uv = (u, y) => [u / tile, y / tile];
  const trim = (u0, u1, y0, y1, out, color) =>
    parts.trim.block(at(u0, y0), right.clone().multiplyScalar(u1 - u0), vertical(y1 - y0),
      normal.clone().multiplyScalar(out), new Color(color));

  // Splash dirt near the ground and shade under the eaves.
  const shade = (y) => {
    const dirt = 0.3 * Math.max(0, 1 - y / 0.9);
    const eaves = 0.35 * Math.max(0, 1 - (h - y) / 0.6);
    return tint.clone().multiplyScalar(1 - dirt - eaves);
  };

  // The wall is a grid of pieces, minus those that fall inside an opening.
  const us = ascending([0, width, ...openings.flatMap(({ u0, u1 }) => [u0, u1])]);
  const ys = ascending([0, 0.9, h - 0.6, h, ...openings.flatMap(({ y0, y1 }) => [y0, y1])]);
  for (let j = 0; j < ys.length - 1; j++) {
    for (let i = 0; i < us.length - 1; i++) {
      const [u0, u1, y0, y1] = [us[i], us[i + 1], ys[j], ys[j + 1]];
      const inside = openings.some((o) => u0 >= o.u0 && u1 <= o.u1 && y0 >= o.y0 && y1 <= o.y1);
      if (inside) continue;
      wall.quad([at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1)],
        [uv(u0, y0), uv(u1, y0), uv(u1, y1), uv(u0, y1)], [shade(y0), shade(y1)]);
    }
  }

  if (normal.x) {
    const peak = h + (width / 2) * PITCH;
    const middle = width / 2;
    wall.quad([at(0, h), at(width, h), at(middle, peak), at(middle, peak)],
      [uv(0, h), uv(width, h), uv(middle, peak), uv(middle, peak)], tint);
    trim(middle - 0.25, middle + 0.25, h + 0.75, h + 1.25, 0.03, TRIM);
    for (let i = 0; i < 5; i++) {
      trim(middle - 0.2, middle + 0.2, h + 0.8 + i * 0.085, h + 0.84 + i * 0.085, 0.05, METAL);
    }
  }

  for (const { kind, cell, u0, u1, y0, y1 } of openings) {
    // The sides of the hole. Its top is darkest, because no light comes from below.
    const sides = [[u0, y1, u0, y0, 0.75], [u1, y1, u0, y1, 0.5], [u1, y0, u1, y1, 0.75], [u0, y0, u1, y0, 0.9]];
    for (const [ua, ya, ub, yb, light] of sides) {
      const length = Math.hypot(ub - ua, yb - ya) / tile;
      const depth = RECESS / tile;
      wall.quad([at(ua, ya, 0), at(ub, yb, 0), at(ub, yb, -RECESS), at(ua, ya, -RECESS)],
        [[0, 0], [0, length], [depth, length], [depth, 0]], tint.clone().multiplyScalar(light));
    }

    const [left, bottom, wide, high] = OPENING_CELLS[cell];
    parts.openings.quad(
      [at(u0, y0, -RECESS), at(u1, y0, -RECESS), at(u1, y1, -RECESS), at(u0, y1, -RECESS)],
      [[left, bottom], [left + wide, bottom], [left + wide, bottom + high], [left, bottom + high]],
      new Color(kind === 'door' ? house.paint : '#ffffff'));

    if (kind === 'door') {
      trim(u0 - 0.2, u1 + 0.2, 0, 0.15, 0.55, STONE);
      for (const u of [u0 - 0.1, u1]) trim(u, u + 0.1, 0.15, y1, 0.04, TRIM);
      trim(u0 - 0.1, u1 + 0.1, y1, y1 + 0.12, 0.05, TRIM);
      trim(u0 - 0.2, u1 + 0.2, y1 + 0.27, y1 + 0.35, 0.7, METAL); // the porch roof
      for (const u of [u0 - 0.14, u1 + 0.08]) trim(u, u + 0.06, y1 + 0.12, y1 + 0.27, 0.5, TRIM);
      parts.trim.block(at(u1 - 0.16, 1.12, -RECESS), right.clone().multiplyScalar(0.05),
        vertical(0.16), normal.clone().multiplyScalar(0.06), new Color('#c9a24a'));
    } else {
      trim(u0 - 0.08, u1 + 0.08, y0 - 0.07, y0, 0.08, STONE);
      trim(u0 - 0.1, u1 + 0.1, y1, y1 + 0.15, 0.025, house.wall === 'brick' ? STONE : TRIM);
      if (house.wall === 'plaster') {
        for (const u of [u0 - 0.1, u1]) trim(u, u + 0.1, y0, y1, 0.025, TRIM);
      }
    }
  }

  // The plinth, with a gap for the doorstep.
  const door = openings.find(({ kind }) => kind === 'door');
  const plinths = door ? [[0, door.u0 - 0.2], [door.u1 + 0.2, width]] : [[-0.05, width + 0.05]];
  for (const [u0, u1] of plinths) trim(u0, u1, 0, PLINTH, 0.05, '#85837c');
}

function addRoof(parts, { x, z, w, d, h, roof }) {
  const tint = new Color(roof);
  const along = new Vector3(w + VERGE * 2, 0, 0);
  const halfDepth = d / 2 + EAVES;
  const slopeLength = halfDepth * Math.hypot(1, PITCH);
  const rowLength = slopeLength / ROOF_ROWS;
  const columns = along.x / ROOF_TILE;

  for (const side of [-1, 1]) {
    const right = along.clone().multiplyScalar(side); // seen from outside
    const climb = new Vector3(0, PITCH, -side).normalize();
    const out = new Vector3(0, 1, side * PITCH).normalize();
    const eave = new Vector3(x - right.x / 2, h - EAVES * PITCH, z + side * halfDepth);
    const at = (r, s, o) =>
      eave.clone().addScaledVector(right, r).addScaledVector(climb, s).addScaledVector(out, o);

    // Each row of tiles rests on the one below, which leaves a small step.
    for (let row = 0; row < ROOF_ROWS; row++) {
      const s = row * rowLength;
      const [v0, v1] = [row / 8, (row + 1) / 8];
      const base = row ? 0.08 : 0;
      parts.roof.quad([at(0, s, 0.12), at(1, s, 0.12), at(1, s + rowLength, 0.08), at(0, s + rowLength, 0.08)],
        [[0, v0], [columns, v0], [columns, v1], [0, v1]], tint);
      parts.roof.quad([at(0, s, base), at(1, s, base), at(1, s, 0.12), at(0, s, 0.12)],
        [[0, v0], [columns, v0], [columns, v0 + 0.01], [0, v0 + 0.01]], tint.clone().multiplyScalar(0.55));
    }
    // The underside, which also casts the roof's shadow.
    parts.trim.quad([at(1, 0, 0), at(0, 0, 0), at(0, slopeLength, 0), at(1, slopeLength, 0)],
      [[0, 0], [0, 0], [0, 0], [0, 0]], new Color('#b5b0a4'));

    // Boards along the sloping edges, then the gutter and its pipes.
    const thickness = new Vector3(0.04, 0, 0);
    for (const end of [x - along.x / 2 - 0.04, x + along.x / 2]) {
      const start = at(0, side > 0 ? slopeLength : 0, -0.08).setX(end);
      const run = climb.clone().multiplyScalar(-side * slopeLength); // always toward +z
      parts.trim.block(start, thickness, out.clone().multiplyScalar(0.21), run, new Color(TRIM));
    }
    const outward = new Vector3(0, 0, side);
    const metal = new Color(METAL);
    parts.trim.block(at(0, 0, 0).add(vertical(-0.04)), right, vertical(0.11), outward.clone().multiplyScalar(0.11), metal);
    for (const end of [-1, 1]) {
      const pipe = new Vector3(x + end * (w / 2 - 0.16) - side * 0.04, 0, z + side * (d / 2 + 0.05));
      parts.trim.block(pipe, new Vector3(side * 0.08, 0, 0), vertical(h - 0.22), outward.clone().multiplyScalar(0.08), metal);
      const elbow = pipe.clone().setY(h - 0.3);
      parts.trim.block(elbow, new Vector3(side * 0.08, 0, 0), vertical(0.08), outward.clone().multiplyScalar(EAVES), metal);
    }
  }
}

function addRidgeAndChimney(parts, house) {
  const { x, z, w, d, h, roof, chimney } = house;
  const ridge = h + (d / 2) * PITCH;
  const out = (depth) => new Vector3(0, 0, depth);
  const across = (width) => new Vector3(width, 0, 0);
  parts.roof.block(new Vector3(x - w / 2 - VERGE, ridge + 0.03, z - 0.12), across(w + VERGE * 2),
    vertical(0.13), out(0.24), new Color(roof).multiplyScalar(0.85), ROOF_TILE);

  const [cx, cz] = [x + chimney, z - 0.35];
  parts.brick.block(new Vector3(cx - 0.5, ridge - 0.5, cz), across(1), vertical(1.4), out(0.7),
    new Color('#d8c8c0'), WALL_TILE.brick);
  parts.trim.block(new Vector3(cx - 0.57, ridge + 0.9, cz - 0.07), across(1.14), vertical(0.1), out(0.84), new Color(STONE));
  for (const offset of [-0.35, 0.09]) {
    parts.trim.block(new Vector3(cx + offset, ridge + 1, cz + 0.22), across(0.26), vertical(0.35), out(0.26), new Color('#a9623f'));
  }
}

// Returns the visible meshes, and one plain box per house for the tools to hit. The boxes
// are never drawn. They keep the walls flat for cleaning, and quick to test against.
export function createHouses() {
  const textures = createHouseTextures();
  const parts = Object.fromEntries(
    ['brick', 'plaster', 'roof', 'openings', 'trim'].map((name) => [name, new Builder()]),
  );
  for (const house of HOUSES) {
    for (const face of houseFaces(house)) addWall(parts, house, face);
    addRoof(parts, house);
    addRidgeAndChimney(parts, house);
  }

  const meshes = Object.entries(parts).map(([name, part]) => {
    const material = new THREE.MeshLambertMaterial({ map: textures[name] ?? null, vertexColors: true });
    const mesh = new THREE.Mesh(part.build(), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  });

  const colliders = HOUSES.map(({ x, z, w, d, h }) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    box.position.set(x, h / 2, z);
    box.updateMatrixWorld();
    return box;
  });
  return { meshes, colliders };
}

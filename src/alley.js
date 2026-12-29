// Tall city buildings with flat roofs, and the clutter behind them: steel doors, shutters,
// fire escapes, pipes and washing lines. Units are metres. src/places/backAlley.js says what
// stands where. As in street.js, everything that shares a material is merged into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createHouseTextures, OPENING_CELLS } from './houseTextures.js';
import { EAST, NORTH, SOUTH, WEST } from './places/facing.js';
import { addCrate, groundGeometry, Parts, wallGeometry } from './street.js';
import {
  createAsphaltTexture, createDecalTexture, createPavingTexture, createPropTexture,
  createWallTexture, DECALS,
} from './streetTextures.js';

const UP = new THREE.Vector3(0, 1, 0);
const SIDES = [SOUTH, NORTH, EAST, WEST];
const RECESS = 0.16; // how deep doors and windows sit in the wall
const PLINTH = 0.3;
const WALL_TILE = { brick: 2.7, plaster: 4 }; // metres covered by one tile of the texture
const FLOOR = 2.9; // from one floor to the next
const FIRST_FLOOR = 3.6;
const WINDOW = { w: 1.1, y0: 0.3, y1: 1.7 }; // above its floor
const DOCK = { h: 0.9, d: 1.4 };

const METAL = '#596168';
const DARK = '#33383c';
const STONE = '#c9c5b8';

// What can be in a wall at street level. `fill` draws what is in the hole.
const OPENINGS = {
  door: { w: 1.1, y0: 0, y1: 2.2, fill: fillDoor },
  barred: { w: 1.2, y0: 1.3, y1: 2.1, fill: fillBarred },
  shutter: { w: 2.8, y0: 0, y1: 2.7, fill: fillShutter },
  dock: { w: 3, y0: DOCK.h, y1: 3.1, fill: fillShutter }, // with a loading platform in front
};

// Things that stand on the ground: their size, and what draws them there.
const PROPS = {
  crate: { w: 1, h: 1, d: 1, add: (parts, x, z) => addCrate(parts, x, z, 1, '#f2e4cf') },
  'small-crate': { w: 0.7, h: 0.7, d: 0.7, add: (parts, x, z) => addCrate(parts, x, z, 0.7, '#ffffff') },
  pallets: { w: 1.2, h: 0.75, d: 0.9, add: addPallets },
  'air-conditioner': { w: 1, h: 0.95, d: 0.5, add: addAirConditioner },
  drum: { w: 0.6, h: 0.9, d: 0.6, add: addDrum },
};

// ---- Where things are. Nothing here draws, so tests can use it. ----

// One side of a building, seen from outside: `origin` is its bottom left corner and `right`
// runs along it. An opening's `at` is a position in the world along that side.
function createFace({ minX, maxX, minZ, maxZ, h, openings = [], windows = [] }, side) {
  const normal = new THREE.Vector3(...side);
  const right = new THREE.Vector3().crossVectors(UP, normal);
  const outward = normal.clone().sub(right); // from the middle to the bottom left corner
  const origin = new THREE.Vector3(outward.x > 0 ? maxX : minX, 0, outward.z > 0 ? maxZ : minZ);
  const width = normal.x ? maxZ - minZ : maxX - minX;
  const along = (at) => (normal.x ? (at - origin.z) * right.z : (at - origin.x) * right.x);

  const holes = [];
  for (const [kind, facing, at] of openings) {
    if (facing !== side) continue;
    const { w, y0, y1 } = OPENINGS[kind];
    holes.push({ kind, u0: along(at) - w / 2, u1: along(at) + w / 2, y0, y1 });
  }
  for (const [facing, ...columns] of windows) {
    if (facing !== side) continue;
    for (let floor = FIRST_FLOOR; floor + WINDOW.y1 < h - 0.6; floor += FLOOR) {
      for (const at of columns) {
        holes.push({
          kind: 'window', u0: along(at) - WINDOW.w / 2, u1: along(at) + WINDOW.w / 2,
          y0: floor + WINDOW.y0, y1: floor + WINDOW.y1,
        });
      }
    }
  }
  return { normal, right, origin, width, along, openings: holes };
}

export const buildingFaces = (building) => SIDES.map((side) => createFace(building, side));

// Everything the player bumps into and the tools hit, apart from the bins.
export function alleyObstacles({ buildings, props, walls, gates }) {
  const block = (minX, maxX, minZ, maxZ, h) => ({ minX, maxX, minZ, maxZ, h });
  const around = (x, z, w, d, h) => block(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h);
  const docks = buildings.flatMap(({ openings = [], maxZ }) => openings
    .filter(([kind]) => kind === 'dock')
    .map(([, , at]) => around(at, maxZ + DOCK.d / 2, OPENINGS.dock.w + 0.6, DOCK.d, DOCK.h)));
  return [
    ...buildings.map(({ minX, maxX, minZ, maxZ, h }) => block(minX, maxX, minZ, maxZ, h)),
    ...docks,
    ...props.map(([kind, x, z]) => around(x, z, PROPS[kind].w, PROPS[kind].d, PROPS[kind].h)),
    ...[...walls, ...gates].map(({ x, z, length, turned }) =>
      (turned ? around(x, z, 0.5, length, 3) : around(x, z, length, 0.5, 3))),
  ];
}

// ---- Walls ----

// Flat four-sided pieces with one material.
class Quads {
  positions = [];
  uvs = [];
  colors = [];
  index = [];

  // Corners run counterclockwise from the bottom left, seen from outside.
  add(corners, uvs, bottom, top = bottom) {
    const first = this.positions.length / 3;
    corners.forEach((corner, i) => {
      this.positions.push(...corner);
      this.uvs.push(...uvs[i]);
      this.colors.push(...(i < 2 ? bottom : top));
    });
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.index);
    geometry.computeVertexNormals();
    return geometry;
  }
}

// Draws boxes on a wall. `u` runs along it, `y` up and `out` away from it.
function onFace(parts, { right, normal, origin }) {
  const matrix = new THREE.Matrix4().makeBasis(right, UP, normal).setPosition(origin);
  const add = (geometry, quarter, tint) => parts.add(geometry.applyMatrix4(matrix), quarter, tint);
  const box = (u0, u1, y0, y1, out0, out1, quarter, tint) => add(
    new THREE.BoxGeometry(u1 - u0, y1 - y0, out1 - out0)
      .translate((u0 + u1) / 2, (y0 + y1) / 2, (out0 + out1) / 2), quarter, tint);
  return { add, box };
}

function fillDoor({ box }, { u0, u1, y0, y1 }) {
  const paint = '#5d6f68';
  box(u0, u1, y0, y1, -RECESS, -RECESS + 0.04, 'metal', paint);
  box(u0 + 0.06, u1 - 0.06, y0 + 0.05, y0 + 0.35, -RECESS, -RECESS + 0.055, 'metal', '#8b9094'); // kick plate
  for (const y of [0.55, 1.25]) box(u0 + 0.16, u1 - 0.16, y, y + 0.55, -RECESS, -RECESS + 0.055, 'metal', '#566861');
  box(u1 - 0.18, u1 - 0.12, 0.95, 1.2, -RECESS, -RECESS + 0.11, 'metal', '#b9bcbe'); // handle
  for (const [a, b] of [[u0 - 0.07, u0], [u1, u1 + 0.07]]) box(a, b, y0, y1 + 0.07, -0.02, 0.025, 'metal', DARK);
  box(u0, u1, y1, y1 + 0.07, -0.02, 0.025, 'metal', DARK);
  // A lamp over the door.
  const middle = (u0 + u1) / 2;
  box(middle - 0.05, middle + 0.05, y1 + 0.32, y1 + 0.42, 0, 0.16, 'metal', DARK);
  box(middle - 0.17, middle + 0.17, y1 + 0.36, y1 + 0.42, 0.04, 0.3, 'metal', DARK);
  box(middle - 0.12, middle + 0.12, y1 + 0.27, y1 + 0.36, 0.08, 0.26, 'metal', new THREE.Color('#fff3cf').multiplyScalar(1.8));
}

function fillBarred({ box }, { u0, u1, y0, y1 }) {
  for (let u = u0 + 0.12; u < u1; u += 0.16) box(u - 0.012, u + 0.012, y0, y1, -0.04, -0.015, 'metal', DARK);
  for (const y of [y0 + 0.12, y1 - 0.14]) box(u0, u1, y, y + 0.025, -0.045, -0.01, 'metal', DARK);
}

function fillShutter({ box }, { u0, u1, y0, y1 }, parts) {
  const slat = 0.13;
  for (let y = y0; y < y1 - 0.01; y += slat) {
    box(u0, u1, y, Math.min(y + slat - 0.02, y1), -RECESS, -RECESS + 0.05, 'metal', parts.vary('#93a0a3', 0.08));
  }
  box(u0, u1, y0, y1, -RECESS - 0.02, -RECESS + 0.02, 'metal', '#5b6467'); // seen between the slats
  for (const [a, b] of [[u0, u0 + 0.07], [u1 - 0.07, u1]]) box(a, b, y0, y1, -RECESS, -0.02, 'metal', METAL);
  box(u0 - 0.1, u1 + 0.1, y1, y1 + 0.3, 0, 0.22, 'metal', '#7d888b'); // the roll
}

const ascending = (values) => [...new Set(values)].sort((a, b) => a - b);

function addWall(quads, parts, building, face) {
  const { h, wall } = building;
  const { origin, right, normal, width, openings } = face;
  const tile = WALL_TILE[wall];
  const tint = new THREE.Color(building.tint);
  const at = (u, y, out = 0) =>
    origin.clone().addScaledVector(right, u).addScaledVector(UP, y).addScaledVector(normal, out);
  const uv = (u, y) => [u / tile, y / tile];
  const dim = (light) => tint.clone().multiplyScalar(light);
  const shade = (y) => dim(1 - 0.38 * Math.max(0, 1 - y / 1.1)); // splash dirt near the ground
  const { box } = onFace(parts, face);

  // The wall is a grid of pieces, minus those that fall inside an opening.
  const us = ascending([0, width, ...openings.flatMap(({ u0, u1 }) => [u0, u1])]);
  const ys = ascending([0, 1.1, h, ...openings.flatMap(({ y0, y1 }) => [y0, y1])]);
  for (let j = 0; j < ys.length - 1; j++) {
    for (let i = 0; i < us.length - 1; i++) {
      const [u0, u1, y0, y1] = [us[i], us[i + 1], ys[j], ys[j + 1]];
      if (openings.some((o) => u0 >= o.u0 && u1 <= o.u1 && y0 >= o.y0 && y1 <= o.y1)) continue;
      quads[wall].add([at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1)],
        [uv(u0, y0), uv(u1, y0), uv(u1, y1), uv(u0, y1)], shade(y0), shade(y1));
    }
  }

  openings.forEach(({ kind, u0, u1, y0, y1 }, i) => {
    // The sides of the hole. Its top is darkest, because no light comes from below.
    for (const [ua, ya, ub, yb, light] of [[u0, y1, u0, y0, 0.75], [u1, y1, u0, y1, 0.5], [u1, y0, u1, y1, 0.75], [u0, y0, u1, y0, 0.9]]) {
      const length = Math.hypot(ub - ua, yb - ya) / tile;
      const depth = RECESS / tile;
      quads[wall].add([at(ua, ya), at(ub, yb), at(ub, yb, -RECESS), at(ua, ya, -RECESS)],
        [[0, 0], [0, length], [depth, length], [depth, 0]], dim(light));
    }
    if (kind === 'window' || kind === 'barred') {
      const [left, bottom, wide, high] = OPENING_CELLS[`window${(i * 5 + Math.round(origin.x + 40)) % 3}`];
      quads.openings.add([at(u0, y0, -RECESS), at(u1, y0, -RECESS), at(u1, y1, -RECESS), at(u0, y1, -RECESS)],
        [[left, bottom], [left + wide, bottom], [left + wide, bottom + high], [left, bottom + high]],
        new THREE.Color('#ffffff'));
      box(u0 - 0.08, u1 + 0.08, y0 - 0.08, y0, 0, 0.09, 'concrete', STONE);
      box(u0 - 0.1, u1 + 0.1, y1, y1 + 0.18, 0, 0.025, 'concrete', STONE);
    }
    OPENINGS[kind]?.fill(onFace(parts, face), { u0, u1, y0, y1 }, parts);
  });

  // The plinth, with gaps where an opening reaches the ground, and the edge of the roof.
  let from = 0;
  for (const { u0, u1 } of [...openings.filter(({ y0 }) => y0 === 0).sort((a, b) => a.u0 - b.u0), { u0: width, u1: width }]) {
    box(from, u0, 0, PLINTH, 0, 0.04, 'concrete', '#8f8d86');
    from = u1;
  }
  box(-0.06, width + 0.06, h - 0.5, h - 0.42, 0, 0.06, 'concrete', STONE);
  box(-0.1, width + 0.1, h, h + 0.12, -0.3, 0.1, 'concrete', STONE);
}

// ---- Things on the ground ----

function addPallets(parts, x, z) {
  for (let i = 0; i < 5; i++) {
    const y = i * 0.15;
    const shift = (parts.random() - 0.5) * 0.08;
    for (const dz of [-0.38, 0, 0.38]) parts.box(1.14, 0.08, 0.09, x + shift, y + 0.05, z + dz, 'wood', parts.vary('#cdbfa6', 0.2));
    for (let j = 0; j < 7; j++) {
      parts.box(0.12, 0.022, 0.86, x + shift - 0.51 + j * 0.17, y + 0.101, z, 'wood', parts.vary('#e4d6bd', 0.3));
    }
  }
}

function addAirConditioner(parts, x, z) {
  const front = -Math.sign(z);
  parts.box(1, 0.06, 0.5, x, 0.03, z, 'concrete', '#a5a29a');
  parts.box(0.94, 0.85, 0.42, x, 0.5, z, 'metal', '#d5d6cf');
  const fan = new THREE.CylinderGeometry(0.32, 0.32, 0.02, 20).rotateX(Math.PI / 2);
  parts.add(fan.translate(x - 0.1, 0.5, z + front * 0.215), 'metal', '#2b2f32');
  for (let i = -4; i <= 4; i++) parts.box(0.68, 0.014, 0.014, x - 0.1, 0.5 + i * 0.075, z + front * 0.235, 'metal', '#b7bab8');
  parts.box(0.14, 0.3, 0.02, x + 0.36, 0.62, z + front * 0.215, 'metal', '#a9aca8');
}

function addDrum(parts, x, z) {
  const tube = (radius, height, y, tint) =>
    parts.add(new THREE.CylinderGeometry(radius, radius, height, 16).translate(x, y, z), 'metal', tint);
  tube(0.28, 0.88, 0.44, '#476a86');
  for (const y of [0.02, 0.3, 0.6, 0.88]) tube(0.295, 0.03, y, '#3b586f');
}

function addDock(parts, x, z) {
  const w = OPENINGS.dock.w + 0.6;
  parts.box(w, DOCK.h, DOCK.d, x, DOCK.h / 2, z + DOCK.d / 2, 'concrete', '#bdb9ae');
  parts.box(w, 0.1, 0.05, x, DOCK.h - 0.06, z + DOCK.d + 0.02, 'metal', '#c9a23c');
  for (const side of [-1, 1]) parts.box(0.25, 0.45, 0.12, x + side * 1.1, DOCK.h - 0.35, z + DOCK.d + 0.05, 'metal', '#23262a');
}

function addGate(parts, { x, z, length, turned }) {
  const box = (along, w, h, d, y, tint) => (turned
    ? parts.box(d, h, w, x, y, z + along, 'metal', tint)
    : parts.box(w, h, d, x + along, y, z, 'metal', tint));
  for (const along of [-length / 2 + 0.1, 0, length / 2 - 0.1]) box(along, 0.12, 2.9, 0.12, 1.45, METAL);
  for (const y of [0.2, 1.5, 2.75]) box(0, length, 0.08, 0.08, y, METAL);
  for (let along = -length / 2 + 0.2; along < length / 2 - 0.1; along += 0.2) box(along, 0.185, 2.75, 0.03, 1.4, parts.vary('#5b7480', 0.12));
}

// ---- Things on the walls and above the alley ----

function addFireEscape(parts, building, face, at) {
  const { add, box } = onFace(parts, face);
  const iron = '#3f464b';
  const [u0, u1] = [face.along(at) - 1.9, face.along(at) + 1.9];
  const depth = 1.05;
  const floors = [];
  for (let y = FIRST_FLOOR; y + WINDOW.y1 < building.h - 0.6; y += FLOOR) floors.push(y);
  floors.forEach((y, level) => {
    for (let out = 0.05; out < depth; out += 0.1) box(u0, u1, y - 0.03, y, out, out + 0.045, 'metal', iron);
    for (const u of [u0, u1 - 0.05]) {
      box(u, u + 0.05, y - 0.09, y - 0.03, 0, depth, 'metal', iron);
      for (const rail of [0.5, 0.95]) box(u, u + 0.03, y + rail, y + rail + 0.03, 0, depth, 'metal', iron);
      add(new THREE.BoxGeometry(0.04, 1.3, 0.04).rotateX(0.8).translate(u + 0.025, y - 0.5, 0.45), 'metal', iron); // brace
    }
    for (const rail of [0.5, 0.95]) box(u0, u1, y + rail, y + rail + 0.03, depth - 0.03, depth, 'metal', iron);
    for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 12) box(u - 0.01, u + 0.01, y, y + 0.95, depth - 0.025, depth - 0.005, 'metal', iron);
    if (level === floors.length - 1) return;
    // Stairs to the next floor.
    const [from, to] = [u0 + 0.5, u1 - 0.4];
    const slope = Math.atan2(FLOOR, to - from);
    for (const out of [0.45, 0.95]) {
      add(new THREE.BoxGeometry(Math.hypot(FLOOR, to - from), 0.12, 0.03).rotateZ(slope)
        .translate((from + to) / 2, y + FLOOR / 2, out), 'metal', iron);
    }
    for (let step = 1; step < 12; step++) {
      const u = from + ((to - from) * step) / 12;
      box(u - 0.1, u + 0.1, y + (FLOOR * step) / 12, y + (FLOOR * step) / 12 + 0.025, 0.45, 0.95, 'metal', iron);
    }
  });
  // The ladder that hangs under the lowest floor.
  for (const u of [u0 + 0.12, u0 + 0.52]) box(u, u + 0.035, 2.75, 4.5, depth, depth + 0.035, 'metal', iron);
  for (let y = 2.9; y < 4.5; y += 0.28) box(u0 + 0.12, u0 + 0.55, y, y + 0.025, depth, depth + 0.03, 'metal', iron);
}

function addPipe(parts, building, face, at) {
  const { add, box } = onFace(parts, face);
  const u = face.along(at);
  add(new THREE.CylinderGeometry(0.055, 0.055, building.h - 0.5, 10).translate(u, building.h / 2, 0.09), 'metal', '#6d6a62');
  for (let y = 0.6; y < building.h - 0.6; y += 2) box(u - 0.09, u + 0.09, y, y + 0.05, 0, 0.16, 'metal', DARK);
  box(u - 0.14, u + 0.14, building.h - 0.42, building.h - 0.16, 0.01, 0.2, 'metal', '#6d6a62');
}

const LAUNDRY = ['#e8e4da', '#7f9fb8', '#c9746a', '#e3c77c', '#f2efe8', '#7d9a78', '#d9d5cb'];

// Clothes as flat pieces, [across, down, width, height], from the line they hang on.
const CLOTHES = [
  [[0, 0, 0.44, 0.66], [-0.27, 0.02, 0.2, 0.24], [0.27, 0.02, 0.2, 0.24]], // a shirt
  [[0, 0, 0.7, 0.95]], // a sheet
  [[0, 0, 0.36, 0.24], [-0.1, 0.2, 0.15, 0.72], [0.1, 0.2, 0.15, 0.72]], // trousers
  [[0, 0, 0.36, 0.6]], // a towel
];

// A line across the alley, along z. With `laundry`, clothes hang from it.
function addLine(parts, { x, y, minZ, maxZ, laundry }) {
  const sag = laundry ? 0.22 : 0.5;
  const heightAt = (t) => y - sag * 4 * t * (1 - t);
  const points = Array.from({ length: 9 }, (_, i) =>
    new THREE.Vector3(x, heightAt(i / 8), minZ + ((maxZ - minZ) * i) / 8));
  parts.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 12, laundry ? 0.008 : 0.018, 4), 'metal', laundry ? '#d8d6cf' : '#22262a');
  if (!laundry) return;
  const pieces = LAUNDRY.length;
  for (let i = 0; i < pieces; i++) {
    const t = (i + 1) / (pieces + 1);
    const color = new THREE.Color(LAUNDRY[(i + Math.round(Math.abs(x))) % pieces]).multiplyScalar(1.25);
    const swing = (parts.random() - 0.5) * 0.3;
    for (const [across, down, w, h] of CLOTHES[Math.floor(parts.random() * CLOTHES.length)]) {
      const cloth = new THREE.BoxGeometry(0.015, h, w).translate(0, -down - h / 2, across).rotateZ(swing);
      parts.add(cloth.translate(x, heightAt(t), minZ + (maxZ - minZ) * t), 'concrete', color);
    }
  }
}

// Things fixed to a wall.
const FIXTURES = { 'fire-escape': addFireEscape, pipe: addPipe };

// A flat picture just above the ground.
function decal([name, x, z, w, d, turn = 0]) {
  const [left, top, wide, high] = DECALS[name];
  const geometry = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(turn).translate(x, 0.012, z);
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (left + uv.getX(i) * wide) / 1024, (top + (1 - uv.getY(i)) * high) / 1024);
  }
  return geometry;
}

// Adds an alley along x, `width` long. Its road lies between `road.minZ` and `road.maxZ`,
// and paving covers the rest from `minZ` to `maxZ`.
export function addAlley({ scene, boxes, solids, layout }) {
  const { width, minZ, maxZ, road, buildings, fixtures, lines, props, walls, gates, decals } = layout;

  function addMesh(geometry, material, castShadow = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  // Tools hit simple shapes that are never drawn. That is quick, and keeps the walls flat.
  function addCollider(geometry, x, y, z) {
    const mesh = new THREE.Mesh(geometry);
    mesh.position.set(x, y, z);
    mesh.updateMatrixWorld();
    solids.push(mesh);
  }

  for (const { minX, maxX, minZ: z0, maxZ: z1, h } of alleyObstacles(layout)) {
    addCollider(new THREE.BoxGeometry(maxX - minX, h, z1 - z0), (minX + maxX) / 2, h / 2, (z0 + z1) / 2);
    boxes.push({ minX, maxX, minZ: z0, maxZ: z1 });
  }
  addCollider(new THREE.PlaneGeometry(width, maxZ - minZ).rotateX(-Math.PI / 2), 0, 0, (minZ + maxZ) / 2);

  const parts = new Parts();
  const quads = { brick: new Quads(), plaster: new Quads(), openings: new Quads() };
  for (const building of buildings) {
    for (const face of buildingFaces(building)) addWall(quads, parts, building, face);
    for (const [kind, , at] of building.openings ?? []) if (kind === 'dock') addDock(parts, at, building.maxZ);
  }
  for (const [kind, id, side, at] of fixtures) {
    const building = buildings.find((candidate) => candidate.id === id);
    FIXTURES[kind](parts, building, createFace(building, side), at);
  }
  for (const line of lines) addLine(parts, line);
  for (const [kind, x, z] of props) PROPS[kind].add(parts, x, z);
  for (const gate of gates) addGate(parts, gate);

  const textures = createHouseTextures();
  for (const [name, part] of Object.entries(quads)) {
    addMesh(part.build(), new THREE.MeshLambertMaterial({ map: textures[name], vertexColors: true }));
  }
  addMesh(mergeGeometries(parts.list), new THREE.MeshLambertMaterial({ map: createPropTexture(), vertexColors: true }));
  addMesh(mergeGeometries(walls.map(({ x, z, length, turned }) => wallGeometry(length, turned).translate(x, 0, z))),
    new THREE.MeshLambertMaterial({ map: createWallTexture() }));

  // Water runs down the middle of the road, so it is darkest there.
  const middle = (road.minZ + road.maxZ) / 2;
  const roadTone = (z) => 1.02 - 0.22 * Math.max(0, 1 - Math.abs(z - middle) / 0.8);
  addMesh(groundGeometry(width, road.minZ, road.maxZ, boxes, roadTone),
    new THREE.MeshLambertMaterial({ map: createAsphaltTexture(), vertexColors: true }), false);
  addMesh(mergeGeometries([
    groundGeometry(width, minZ, road.minZ, boxes, () => 0.92),
    groundGeometry(width, road.maxZ, maxZ, boxes, () => 0.92),
  ]), new THREE.MeshLambertMaterial({ map: createPavingTexture(), vertexColors: true }), false);
  addMesh(mergeGeometries(decals.map(decal)), new THREE.MeshLambertMaterial({
    map: createDecalTexture(), transparent: true, depthWrite: false,
  }), false).renderOrder = -1; // under the stains
}

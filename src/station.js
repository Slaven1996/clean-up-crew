// An underground station: a platform between two tracks, and a ticket hall at its east end.
// What stands in it is listed in src/places/subwayStation.js. Everything that shares a
// material is merged into one mesh, because every separate mesh costs a draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EAST, NORTH, SOUTH, WEST } from './places/facing.js';
import {
  createConcreteTexture, createPicturesTexture, createSlabTexture, createTileTexture,
  pictureArea, PICTURES,
} from './stationTextures.js';
import { groundGeometry, Parts } from './street.js';
import { createPropTexture } from './streetTextures.js';

export const HALF_LENGTH = 23; // the station runs from -HALF_LENGTH to HALF_LENGTH along x
export const HALL_FROM = 11; // where the tracks end and the ticket hall begins
export const PLATFORM_EDGE = 5.5; // the hall's side walls are here too
export const TRACK_WALL = 9.5; // the walls behind the tracks
export const TRAIN_SIDE = -5.65; // the side of the train that faces the platform

const CEILING = 4;
const PIT = -1.1; // the bottom of the tracks
const TRACK = (PLATFORM_EDGE + TRACK_WALL) / 2; // the middle of a track
const TUNNEL = { inset: 0.25, height: 3.5, length: 12 };
const STAIRS = { half: 2.5, steps: 24, rise: 0.17, run: 0.3 };
const CAR = { length: 16.5, gap: 0.5, width: 3.2, top: 2.8, bottom: -0.2 };
const LIGHT_ROWS = [-4.1, 0, 4.1];
const PANEL = 4; // metres covered by one tile of the repeating textures

const COLUMN = 0.6;
const BENCH = { w: 2.2, h: 0.9, d: 1.1 };
const GATE = { w: 1.3, h: 1.05, d: 0.3 };
const BOOTH = { w: 3.2, h: 2.7, d: 1.8 };
const BARRIER = { x: 22.3, h: 1.45, d: 0.12 };
const MACHINES = {
  tickets: { w: 1, h: 1.9, d: 0.7, tint: '#2a7562' },
  snacks: { w: 1, h: 1.9, d: 0.8, tint: '#a83a31' },
};

const smooth = (from, to, value) => THREE.MathUtils.smoothstep(value, from, to);
const glow = (distance, width) => Math.exp(-((distance / width) ** 2));

// Everything that stands on the floor, as upright boxes. It blocks the player and the tools.
export function stationObstacles({ columns, benches, gates, machines, booth }) {
  return [
    ...columns.map(([x, z]) => ({ x, z, w: COLUMN, h: CEILING, d: COLUMN })),
    ...benches.map(([x, z]) => ({ x, z, ...BENCH })),
    ...gates.map((z) => ({ x: HALL_FROM, z, ...GATE })),
    ...machines.map(({ kind, x, z, facing }) => {
      const { w, h, d } = MACHINES[kind];
      return facing[0] ? { x, z, w: d, h, d: w } : { x, z, w, h, d };
    }),
    { ...booth, ...BOOTH },
    { x: BARRIER.x, z: 0, w: BARRIER.d, h: BARRIER.h, d: STAIRS.half * 2 },
  ];
}

// The flat surfaces that a stain can be on. One that faces north or south is at z = `line`
// and runs from x = `from` to `to`. One that faces east or west is at x = `line`.
export function stationWalls({ trainNose }) {
  return [
    { facing: EAST, line: -HALF_LENGTH, from: -PLATFORM_EDGE, to: PLATFORM_EDGE },
    { facing: WEST, line: HALF_LENGTH, from: -PLATFORM_EDGE, to: -STAIRS.half },
    { facing: WEST, line: HALF_LENGTH, from: STAIRS.half, to: PLATFORM_EDGE },
    { facing: SOUTH, line: -PLATFORM_EDGE, from: HALL_FROM, to: HALF_LENGTH },
    { facing: NORTH, line: PLATFORM_EDGE, from: HALL_FROM, to: HALF_LENGTH },
    { facing: SOUTH, line: -TRACK_WALL, from: -HALF_LENGTH, to: HALL_FROM },
    { facing: NORTH, line: TRACK_WALL, from: -HALF_LENGTH, to: HALL_FROM },
    ...trainCars(trainNose).map(([from, to]) => ({ facing: SOUTH, line: TRAIN_SIDE, from, to, train: true })),
  ];
}

// Where each car starts and ends. The last one is partly in the tunnel.
function trainCars(nose) {
  const cars = [];
  for (let to = nose; to > -HALF_LENGTH; to -= CAR.length + CAR.gap) cars.push([to - CAR.length, to]);
  return cars;
}

const turnTo = ([x, , z]) => Math.atan2(x, z);

// Stores how light every corner of a surface is, from `shade(x, y, z)`.
function shaded(geometry, shade) {
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    colors.fill(shade(position.getX(i), position.getY(i), position.getZ(i)), i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// An upright surface, given like the ones in stationWalls.
function wall({ facing, line, from, to }, bottom, top, shade) {
  const length = to - from;
  const geometry = new THREE.PlaneGeometry(length, top - bottom, Math.ceil(length), Math.ceil((top - bottom) * 2))
    .rotateY(turnTo(facing));
  const middle = (from + to) / 2;
  geometry.translate(facing[0] ? line : middle, (bottom + top) / 2, facing[0] ? middle : line);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const along = facing[0] ? -position.getZ(i) * facing[0] : position.getX(i) * facing[2];
    uv.setXY(i, along / PANEL, position.getY(i) / PANEL);
  }
  return shaded(geometry, shade);
}

// A level surface that faces up, or down if `down` is true.
function level(minX, maxX, minZ, maxZ, y, down, shade) {
  const [width, depth] = [maxX - minX, maxZ - minZ];
  const geometry = new THREE.PlaneGeometry(width, depth, Math.ceil(width), Math.ceil(depth * 2))
    .rotateX(down ? Math.PI / 2 : -Math.PI / 2).translate((minX + maxX) / 2, y, (minZ + maxZ) / 2);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / PANEL, position.getZ(i) / PANEL);
  return shaded(geometry, shade);
}

// One picture. `at` is its middle, and `light` above 1 makes it look lit from inside.
function picture({ name, at, facing, light = 1 }) {
  const { u0, u1, v0, v1 } = pictureArea(name);
  const geometry = new THREE.PlaneGeometry(...PICTURES[name].size);
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? u1 : u0, uv.getY(i) ? v1 : v0);
  if (facing[1]) geometry.rotateX(-Math.PI / 2);
  else geometry.rotateY(turnTo(facing));
  return shaded(geometry.translate(...at), () => light);
}

const wallShade = (x, y) => (0.66 + 0.34 * smooth(0, 1, y)) * (1 - 0.25 * smooth(2.9, CEILING, y));
const pitShade = () => 0.34;

// The light from the lamps on the floor.
function floorTone(z) {
  const lamps = LIGHT_ROWS.reduce((sum, row) => sum + glow(z - row, 1.1), 0);
  return 0.86 + 0.22 * lamps;
}

const ceilingShade = (x, y, z) => 0.72 + 0.5 * LIGHT_ROWS.reduce((sum, row) => sum + glow(z - row, 0.7), 0);

function createTiles(station) {
  const tiles = stationWalls(station).filter(({ train }) => !train).map((side) => wall(side, 0, CEILING, wallShade));
  const half = COLUMN / 2;
  for (const [x, z] of station.columns) {
    for (const facing of [NORTH, SOUTH]) tiles.push(wall({ facing, line: z + facing[2] * half, from: x - half, to: x + half }, 0, CEILING, wallShade));
    for (const facing of [EAST, WEST]) tiles.push(wall({ facing, line: x + facing[0] * half, from: z - half, to: z + half }, 0, CEILING, wallShade));
  }
  const top = HALF_LENGTH + STAIRS.steps * STAIRS.run + 1.5;
  for (const facing of [NORTH, SOUTH]) {
    tiles.push(wall({ facing, line: -facing[2] * STAIRS.half, from: HALF_LENGTH, to: top }, 0, CEILING * 2.2, () => 0.85));
  }
  return tiles;
}

function createConcrete({ columns }) {
  const pieces = [level(-HALF_LENGTH, HALF_LENGTH, -TRACK_WALL, TRACK_WALL, CEILING, true, ceilingShade)];

  // Beams from wall to wall, above the columns.
  for (const x of new Set(columns.map(([x]) => x))) {
    const bottom = CEILING - 0.35;
    pieces.push(level(x - 0.25, x + 0.25, -TRACK_WALL, TRACK_WALL, bottom, true, () => 0.8));
    for (const facing of [EAST, WEST]) {
      pieces.push(wall({ facing, line: x + facing[0] * 0.25, from: -TRACK_WALL, to: TRACK_WALL }, bottom, CEILING, () => 0.74));
    }
  }

  for (const side of [-1, 1]) {
    const [inner, outer] = [PLATFORM_EDGE * side, TRACK_WALL * side];
    const [minZ, maxZ] = [Math.min(inner, outer), Math.max(inner, outer)];
    const [away, back] = side > 0 ? [SOUTH, NORTH] : [NORTH, SOUTH];
    pieces.push(
      level(-HALF_LENGTH, HALL_FROM, minZ, maxZ, PIT, false, pitShade),
      wall({ facing: away, line: inner, from: -HALF_LENGTH, to: HALL_FROM }, PIT, 0, (x, y) => 0.3 + 0.25 * smooth(PIT, 0, y)),
      wall({ facing: back, line: outer, from: -HALF_LENGTH, to: HALL_FROM }, PIT, 0, pitShade),
    );
    for (const [x, facing] of [[-HALF_LENGTH, EAST], [HALL_FROM, WEST]]) pieces.push(...createTunnel(x, facing, minZ, maxZ));
  }

  // The ceiling above the stairs climbs with them.
  const { half, steps, rise, run } = STAIRS;
  const length = steps * run + 1.5;
  const slope = level(HALF_LENGTH, HALF_LENGTH + length, -half, half, 0, true, () => 0.8);
  const { position } = slope.attributes;
  for (let i = 0; i < position.count; i++) position.setY(i, CEILING + (position.getX(i) - HALF_LENGTH) * (rise / run));
  pieces.push(slope);
  return pieces;
}

// Where a track leaves the station: a frame around an opening, and a tunnel that gets darker.
function createTunnel(x, facing, minZ, maxZ) {
  const { inset, height, length } = TUNNEL;
  const [from, to] = [minZ + inset, maxZ - inset];
  const end = x - facing[0] * length;
  const [minX, maxX] = [Math.min(x, end), Math.max(x, end)];
  const dark = (at) => 0.32 * (1 - smooth(0, length * 0.8, Math.abs(at - x)));
  const frame = (x, y) => 0.45 + 0.35 * smooth(PIT, 1, y);
  return [
    wall({ facing, line: x, from: minZ, to: from }, PIT, CEILING, frame),
    wall({ facing, line: x, from: to, to: maxZ }, PIT, CEILING, frame),
    wall({ facing, line: x, from, to }, height, CEILING, frame),
    wall({ facing: SOUTH, line: from, from: minX, to: maxX }, PIT, height, dark),
    wall({ facing: NORTH, line: to, from: minX, to: maxX }, PIT, height, dark),
    wall({ facing, line: end, from, to }, PIT, height, () => 0),
    level(minX, maxX, from, to, height, true, dark),
    level(minX, maxX, from, to, PIT, false, dark),
  ];
}

function addTracks(parts) {
  const [from, to] = [-HALF_LENGTH - TUNNEL.length, HALL_FROM + TUNNEL.length];
  const [length, middle] = [to - from, (from + to) / 2];
  for (const side of [-1, 1]) {
    for (let x = -HALF_LENGTH - 1; x < HALL_FROM + 2; x += 0.75) {
      parts.box(0.24, 0.1, 2.5, x, PIT + 0.05, side * TRACK, 'wood', parts.vary('#6d5f50', 0.3));
    }
    for (const rail of [-0.72, 0.72]) {
      parts.box(length, 0.14, 0.03, middle, PIT + 0.17, side * TRACK + rail, 'metal', '#5d5148');
      parts.box(length, 0.03, 0.07, middle, PIT + 0.255, side * TRACK + rail, 'metal', '#e2e6e8');
    }
    parts.box(length, 0.12, 0.2, middle, PIT + 0.3, side * (TRACK + 1.4), 'metal', '#b98f2c');
  }
}

// The pale stones along both edges of the platform.
function addPlatformEdges(parts) {
  for (const side of [-1, 1]) {
    for (let x = -HALF_LENGTH + 0.5; x < HALL_FROM; x++) {
      parts.box(0.985, 0.146, 0.3, x, -0.067, side * (PLATFORM_EDGE - 0.1), 'concrete', parts.vary('#fffdf4', 0.12).multiplyScalar(1.3));
    }
  }
}

function addTrain(parts, cars) {
  const near = -TRAIN_SIDE;
  const far = near + CAR.width;
  const outline = new THREE.Shape();
  outline.moveTo(near, CAR.bottom);
  outline.lineTo(near, CAR.top);
  outline.bezierCurveTo(near + 0.1, CAR.top + 0.45, far - 0.1, CAR.top + 0.45, far, CAR.top);
  outline.lineTo(far, CAR.bottom);
  outline.closePath();
  for (const [from, to] of cars) {
    const body = new THREE.ExtrudeGeometry(outline, { depth: to - from, bevelEnabled: false, curveSegments: 10 });
    parts.add(body.rotateY(Math.PI / 2).translate(from, 0, 0), 'metal', '#d5dadb');
    parts.box(to - from, 0.05, 0.05, (from + to) / 2, CAR.top + 0.03, TRAIN_SIDE + 0.02, 'metal', '#2b3034'); // gutter
    for (const x of [from + 2.6, to - 2.6]) {
      parts.box(2.4, 0.5, 2.2, x, PIT + 0.65, -TRACK, 'metal', '#2b2f32');
      for (const wheel of [-0.8, 0.8]) {
        parts.add(new THREE.CylinderGeometry(0.4, 0.4, 1.6, 14).rotateX(Math.PI / 2).translate(x + wheel, PIT + 0.66, -TRACK), 'metal', '#3c4145');
      }
    }
  }
  const [, nose] = cars[0];
  parts.box(0.4, 0.25, 0.5, nose + 0.2, -0.35, -TRACK, 'metal', '#2b3034'); // coupling
}

function addBench(parts, [x, z]) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      parts.box(BENCH.w, 0.035, 0.09, x, 0.45, z + side * (0.13 + i * 0.105), 'wood', parts.vary('#e7bd8a', 0.15));
    }
    for (let i = 0; i < 3; i++) {
      parts.box(BENCH.w, 0.09, 0.03, x, 0.58 + i * 0.12, z + side * 0.06, 'wood', parts.vary('#e7bd8a', 0.15));
    }
  }
  for (const end of [-0.85, 0.85]) {
    parts.box(0.06, 0.05, 0.96, x + end, 0.41, z, 'metal', '#3a4146');
    parts.box(0.06, 0.45, 0.06, x + end, 0.63, z, 'metal', '#3a4146');
    for (const side of [-0.4, 0.4]) parts.box(0.06, 0.4, 0.06, x + end, 0.2, z + side, 'metal', '#3a4146');
  }
}

function addGate(parts, z) {
  const { w, h, d } = GATE;
  parts.box(w, h - 0.08, d, HALL_FROM, (h - 0.08) / 2, z, 'metal', '#cfd4d6');
  parts.box(w + 0.02, 0.08, d + 0.02, HALL_FROM, h - 0.04, z, 'metal', '#2b3034');
  parts.box(w - 0.3, 0.5, d + 0.01, HALL_FROM, 0.45, z, 'metal', '#2a7562');
  for (const end of [-1, 1]) {
    parts.box(0.02, 0.09, 0.16, HALL_FROM + end * (w / 2 + 0.005), 0.82, z, 'metal', new THREE.Color('#4fe08a').multiplyScalar(1.6));
  }
}

function addMachine(parts, pictures, { kind, x, z, facing }) {
  const { w, h, d, tint } = MACHINES[kind];
  const [across, along] = facing[0] ? [d, w] : [w, d];
  parts.box(across, h - 0.06, along, x, 0.03 + h / 2, z, 'metal', tint);
  parts.box(across - 0.06, 0.06, along - 0.06, x, 0.03, z, 'metal', '#1b2023');
  const out = d / 2 + 0.008;
  pictures.push({ name: kind, at: [x + facing[0] * out, 0.05 + h / 2, z + facing[2] * out], facing, light: 1.25 });
}

// The information booth, with its back to the south wall.
function addBooth(parts, pictures, { x, z }) {
  const { w, h, d } = BOOTH;
  const front = z - d / 2;
  parts.box(w, h, d - 0.04, x, h / 2, z, 'wood', '#a5734b');
  parts.box(w + 0.1, 0.14, d + 0.1, x, h, z, 'wood', '#6e4a2e');
  parts.box(w, 0.06, 0.3, x, 1, front - 0.08, 'wood', '#d8a877');
  for (let i = 0; i < 4; i++) parts.box(0.68, 0.7, 0.03, x + (i - 1.5) * 0.77, 0.52, front + 0.01, 'wood', '#8a5c3a');
  pictures.push({ name: 'booth', at: [x, 1.8, front + 0.01], facing: NORTH, light: 1.35 });
}

function addStairs(parts, pictures) {
  const { half, steps, rise, run } = STAIRS;
  for (let i = 0; i < steps; i++) {
    const x = HALF_LENGTH + (i + 0.5) * run;
    parts.box(run + 0.02, rise, half * 2, x, (i + 0.5) * rise, 0, 'concrete', parts.vary('#e6e2d6', 0.1));
    parts.box(0.05, 0.012, half * 2, x - run / 2 + 0.03, (i + 1) * rise + 0.004, 0, 'metal', '#d9b64a');
  }
  const [length, height] = [steps * run, steps * rise];
  for (const z of [-half + 0.12, 0, half - 0.12]) {
    parts.add(new THREE.CylinderGeometry(0.03, 0.03, Math.hypot(length, height), 8)
      .rotateZ(-Math.atan2(length, height)).translate(HALF_LENGTH + length / 2, height / 2 + 1, z), 'metal', '#dfe3e5');
    parts.box(0.05, 1, 0.05, HALF_LENGTH + 0.05, 0.5, z, 'metal', '#dfe3e5'); // post
  }
  const [, tall] = PICTURES.daylight.size;
  pictures.push({ name: 'daylight', at: [HALF_LENGTH + length + 1.4, height + tall / 2, 0], facing: WEST, light: 1.7 });

  // The barrier in front of them.
  const { x, h } = BARRIER;
  for (const z of [-half + 0.1, -1, 1, half - 0.1]) {
    parts.box(0.06, h, 0.06, x, h / 2, z, 'metal', '#d9a92c');
    parts.box(0.5, 0.04, 0.08, x, 0.02, z, 'metal', '#2b3034');
  }
  for (const y of [0.35, 1.2]) parts.box(0.04, 0.05, half * 2 - 0.2, x, y, 0, 'metal', '#d9a92c');
  pictures.push({ name: 'closed', at: [x - 0.045, 1.08, 0], facing: WEST });
}

function addLamps(parts) {
  const lens = new THREE.Color('#fff6dc').multiplyScalar(5); // looks lit, though it faces down
  for (const z of LIGHT_ROWS) {
    for (let x = -HALF_LENGTH + 1.9; x < HALF_LENGTH - 1; x += 3) {
      parts.box(1.7, 0.08, 0.26, x, CEILING - 0.12, z, 'metal', '#e8ebec');
      parts.box(1.6, 0.03, 0.18, x, CEILING - 0.17, z, 'metal', lens);
    }
  }
}

function addPipes(parts) {
  const length = HALL_FROM + HALF_LENGTH;
  for (const [y, radius, tint] of [[3.62, 0.07, '#a9b0b2'], [3.44, 0.04, '#b5623c']]) {
    parts.add(new THREE.CylinderGeometry(radius, radius, length, 8).rotateZ(Math.PI / 2)
      .translate((HALL_FROM - HALF_LENGTH) / 2, y, TRACK_WALL - 0.12), 'metal', tint);
  }
}

// A sign that hangs across the platform and can be read from both sides.
function addHangingSign(parts, pictures, { names: [toEast, toWest], x, z }) {
  const y = 2.95;
  const [w, h] = PICTURES[toEast].size; // both sides are the same size
  parts.box(0.1, h + 0.06, w + 0.06, x, y, z, 'metal', '#2b3034');
  for (const side of [-1, 1]) parts.box(0.03, CEILING - y, 0.03, x, (CEILING + y) / 2, z + side * w * 0.4, 'metal', '#596168');
  pictures.push(
    { name: toEast, at: [x + 0.056, y, z], facing: EAST, light: 1.3 },
    { name: toWest, at: [x - 0.056, y, z], facing: WEST, light: 1.3 },
  );
}

// Adds the station to the scene. `boxes` is what the player bumps into and `solids` is what
// a tool can hit.
export function addStation({ scene, boxes, solids, station }) {
  function addMesh(geometries, material, castShadow) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // Tools hit simple invisible shapes, which is much faster than testing every part.
  function addCollider(minX, maxX, minY, maxY, minZ, maxZ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, maxY - minY, maxZ - minZ));
    mesh.position.set((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
    mesh.visible = false;
    scene.add(mesh);
    solids.push(mesh);
    return mesh;
  }

  const cars = trainCars(station.trainNose);
  for (const { x, z, w, h, d } of stationObstacles(station)) {
    const box = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
    boxes.push(box);
    addCollider(box.minX, box.maxX, 0, h, box.minZ, box.maxZ);
  }
  for (const { facing, line, from, to, train } of stationWalls(station)) {
    const behind = line - (facing[0] || facing[2]) * (train ? CAR.width : 0.5);
    const [low, high] = [Math.min(line, behind), Math.max(line, behind)];
    const [minX, maxX, minZ, maxZ] = facing[0] ? [low, high, from, to] : [from, to, low, high];
    if (!train) boxes.push({ minX, maxX, minZ, maxZ });
    addCollider(minX, maxX, PIT, train ? CAR.top + 0.2 : CEILING, minZ, maxZ);
  }

  // Shaded now, because the edge of the platform should not look darker.
  const floor = groundGeometry(HALF_LENGTH * 2, -PLATFORM_EDGE, PLATFORM_EDGE, boxes, floorTone);

  for (const side of [-1, 1]) {
    const [near, far] = [side * (PLATFORM_EDGE + 0.1), side * TRACK_WALL];
    boxes.push({ minX: -HALF_LENGTH, maxX: HALL_FROM, minZ: Math.min(near, far), maxZ: Math.max(near, far) });
  }
  addCollider(-HALF_LENGTH, HALF_LENGTH, PIT, 0, -PLATFORM_EDGE, PLATFORM_EDGE);
  addCollider(-HALF_LENGTH, HALL_FROM, PIT - 0.5, PIT, -TRACK_WALL, TRACK_WALL);
  addCollider(-HALF_LENGTH, HALF_LENGTH, CEILING, CEILING + 0.5, -TRACK_WALL, TRACK_WALL);
  const { half, steps, rise, run } = STAIRS;
  const ramp = addCollider(-0.1, 9, -0.1, 0, -half, half);
  ramp.position.set(HALF_LENGTH + (steps * run) / 2, (steps * rise) / 2, 0);
  ramp.rotation.z = Math.atan2(rise, run);
  ramp.updateMatrixWorld();

  const standing = new Parts();
  const overhead = new Parts(); // throws no shadow, or the lamps would darken the floor
  const pictures = [...station.pictures];
  addTracks(standing);
  addPlatformEdges(standing);
  addTrain(standing, cars);
  for (const bench of station.benches) addBench(standing, bench);
  for (const gate of station.gates) addGate(standing, gate);
  for (const machine of station.machines) addMachine(standing, pictures, machine);
  addBooth(standing, pictures, station.booth);
  addStairs(standing, pictures);
  for (const [x, z] of station.columns) {
    standing.box(COLUMN + 0.06, 0.12, COLUMN + 0.06, x, 0.06, z, 'concrete', '#6f7a72');
    overhead.box(COLUMN + 0.1, 0.12, COLUMN + 0.1, x, CEILING - 0.4, z, 'concrete', '#ffffff');
  }
  addLamps(overhead);
  addPipes(overhead);
  for (const sign of station.hangingSigns) addHangingSign(overhead, pictures, sign);

  for (const [from, to] of cars) {
    const [length] = PICTURES.trainSide.size;
    for (let x = from + length / 2; x < to; x += length) {
      pictures.push({ name: 'trainSide', at: [x, (CAR.top + CAR.bottom) / 2, TRAIN_SIDE + 0.008], facing: SOUTH });
    }
  }
  pictures.push({ name: 'trainFront', at: [station.trainNose + 0.01, (CAR.top + CAR.bottom) / 2, TRAIN_SIDE - CAR.width / 2], facing: EAST });
  const [bump] = PICTURES.tactile.size;
  for (const side of [-1, 1]) {
    for (let x = -HALF_LENGTH + bump / 2; x < HALL_FROM - 0.7; x += bump) {
      pictures.push({ name: 'tactile', at: [x, 0.008, side * (PLATFORM_EDGE - 0.55)], facing: [0, 1, 0] });
    }
  }

  const lambert = (map) => new THREE.MeshLambertMaterial({ map, vertexColors: true });
  addMesh([floor], lambert(createSlabTexture()), false);
  addMesh(createTiles(station), lambert(createTileTexture()), true);
  addMesh(createConcrete(station), lambert(createConcreteTexture()), false);
  addMesh(pictures.map(picture), lambert(createPicturesTexture()), false);
  const props = lambert(createPropTexture());
  addMesh(standing.list, props, true);
  addMesh(overhead.list, props, false);
}

// The road, sidewalks, boundary wall and street furniture. All small parts are merged
// into a few meshes, because every separate mesh costs a draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from './random.js';
import {
  createAsphaltTexture, createDecalTexture, createPavingTexture, createPropTexture,
  createWallTexture, DECALS, PROP_QUARTERS,
} from './streetTextures.js';

const ROAD_HALF = 4;
const WALL_HEIGHT = 3;
const PANEL = 4; // metres covered by one tile of the ground and wall textures
const GRID = 0.5; // the ground's shading is stored at points this far apart

const smooth = (from, to, value) => THREE.MathUtils.smoothstep(value, from, to);

// Metres from a point to the nearest box, 0 inside one.
function distanceToBoxes(x, z, boxes) {
  let nearest = Infinity;
  for (const { minX, maxX, minZ, maxZ } of boxes) {
    nearest = Math.min(nearest, Math.hypot(Math.max(minX - x, 0, x - maxX), Math.max(minZ - z, 0, z - maxZ)));
  }
  return nearest;
}

// A flat strip of ground whose corners carry soft shading: darker beside walls, plus
// whatever `tone` adds. This also hides that the texture repeats.
export function groundGeometry(width, minZ, maxZ, boxes, tone) {
  const depth = maxZ - minZ;
  const geometry = new THREE.PlaneGeometry(width, depth, width / GRID, depth / GRID)
    .rotateX(-Math.PI / 2).translate(0, 0, (minZ + maxZ) / 2);
  const { position, uv } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    uv.setXY(i, x / PANEL, z / PANEL);
    const contact = 0.55 + 0.45 * smooth(-0.3, 1.3, distanceToBoxes(x, z, boxes));
    const drift = 1 + 0.05 * Math.sin(x * 0.53 + z * 0.31) + 0.04 * Math.sin(x * 0.21 - z * 0.87 + 2);
    const shade = contact * drift * tone(z);
    colors.set([shade, shade * 0.995, shade * 0.98], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Dirty gutters, and two darker tracks per lane where tyres run.
function roadTone(z) {
  const fromCentre = Math.abs(z);
  const gutter = 1 - 0.3 * smooth(3.1, 3.9, fromCentre);
  const tracks = Math.max(0, 1 - Math.abs(Math.abs(fromCentre - 2) - 0.8) / 0.6);
  return gutter * (1.04 - 0.13 * tracks);
}

// Flat pictures lying just above the road.
function decalGeometry(name, x, z, width, depth, turn = 0) {
  const [left, top, w, h] = DECALS[name];
  const geometry = new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).rotateY(turn).translate(x, 0.012, z);
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (left + uv.getX(i) * w) / 1024, (top + (1 - uv.getY(i)) * h) / 1024);
  }
  return geometry;
}

function createDecals(length) {
  const parts = [];
  for (let x = 2 - length / 2; x < length / 2; x += 4) parts.push(decalGeometry('dash', x, 0, 2, 0.156));
  parts.push(
    decalGeometry('manhole', 4, 1.9, 0.8, 0.8),
    decalGeometry('manhole', -12, -2, 0.8, 0.8, 1),
    decalGeometry('patch', 9.5, -2.2, 2.2, 1.8),
    decalGeometry('patch', -5.5, 2.6, 1.7, 1.5, Math.PI),
    decalGeometry('crack', -13.5, 0.9, 4.5, 1.7, 0.2),
    decalGeometry('crack', 3.5, -2.4, 4.5, 1.7, 2.9),
    decalGeometry('crack', 15.5, -0.9, 4.2, 1.6, 1.2),
  );
  for (const x of [-9, 11]) {
    for (const side of [-1, 1]) parts.push(decalGeometry('drain', x, side * 3.62, 0.8, 0.4));
  }
  return mergeGeometries(parts);
}

// Collects the parts of the props. Every part uses one quarter of the props texture,
// tinted with a color, and is darker near the ground.
export class Parts {
  constructor() {
    this.list = [];
    this.random = createRandom(9);
  }

  add(source, quarter, tint) {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.computeVertexNormals(); // flat faces
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const size = max.clone().sub(min);
    const { position, normal } = geometry.attributes;
    const [quarterX, quarterY] = PROP_QUARTERS[quarter];
    const color = new THREE.Color(tint);
    const uvs = new Float32Array(position.count * 2);
    const colors = new Float32Array(position.count * 3);
    const shift = [this.random(), this.random()];

    for (let i = 0; i < position.count; i++) {
      // Lay the picture flat on whichever side of the part this triangle faces.
      const first = i - (i % 3);
      const facing = [normal.getX(first), normal.getY(first), normal.getZ(first)].map(Math.abs);
      const main = facing.indexOf(Math.max(...facing));
      let [across, up] = [['z', 'y'], ['x', 'z'], ['x', 'y']][main];
      if (quarter === 'wood' && size[up] > size[across]) [across, up] = [up, across]; // grain runs lengthwise
      const place = (axis, offset) => {
        const covered = Math.min(1, size[axis]);
        const t = size[axis] ? (position.getComponent(i, 'xyz'.indexOf(axis)) - min[axis]) / size[axis] : 0;
        return 0.02 + 0.96 * (offset * (1 - covered) + t * covered); // stay clear of the next quarter
      };
      uvs[i * 2] = (quarterX + place(across, shift[0])) / 2;
      uvs[i * 2 + 1] = (quarterY + 1 - place(up, shift[1])) / 2;
      const shade = 0.68 + 0.32 * smooth(0, 0.5, position.getY(i));
      colors.set([color.r * shade, color.g * shade, color.b * shade], i * 3);
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.list.push(geometry);
  }

  box(w, h, d, x, y, z, quarter, tint) {
    this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), quarter, tint);
  }

  // A slightly different shade each time, so that repeated parts don't look copied.
  vary(tint, amount) {
    return new THREE.Color(tint).multiplyScalar(1 - this.random() * amount);
  }
}

function addCurbs(parts, length) {
  for (const side of [-1, 1]) {
    for (let x = 0.5 - length / 2; x < length / 2; x++) {
      const stone = new THREE.BoxGeometry(0.985, 0.09, 0.22);
      const { position } = stone.attributes;
      for (let i = 0; i < position.count; i++) {
        // Slope the side that faces the road.
        if (position.getY(i) > 0 && position.getZ(i) * side < 0) position.setZ(i, position.getZ(i) + side * 0.045);
      }
      stone.translate(x, 0.035 + parts.random() * 0.008, side * ROAD_HALF);
      parts.add(stone, 'concrete', parts.vary('#ffffff', 0.16));
    }
  }
}

function addWallTrim(parts, halfWidth, halfDepth) {
  const trim = (length, place) => {
    for (let at = -length / 2; at <= length / 2; at += PANEL) {
      place(at, 0.34, WALL_HEIGHT - 0.02, 0.62, (WALL_HEIGHT - 0.02) / 2); // post
      if (at < length / 2) place(at + PANEL / 2, PANEL - 0.015, 0.14, 0.72, WALL_HEIGHT + 0.05); // coping
    }
  };
  for (const side of [-1, 1]) {
    trim(halfWidth * 2, (x, w, h, d, y) =>
      parts.box(w, h, d, x, y, side * halfDepth, 'concrete', parts.vary('#e4e2da', 0.12)));
    trim(halfDepth * 2, (z, w, h, d, y) =>
      parts.box(d, h, w, side * halfWidth, y, z, 'concrete', parts.vary('#e4e2da', 0.12)));
  }
}

export function addLamp(parts, x, z) {
  const metal = '#596168';
  const toRoad = -Math.sign(z);
  const tube = (top, bottom, height, y) =>
    parts.add(new THREE.CylinderGeometry(top, bottom, height, 10).translate(x, y + height / 2, z), 'metal', metal);
  parts.box(0.34, 0.04, 0.34, x, 0.02, z, 'metal', metal);
  tube(0.1, 0.12, 0.5, 0.04);
  tube(0.075, 0.1, 0.06, 0.54);
  tube(0.05, 0.075, 3.9, 0.6);
  parts.box(0.07, 0.2, 0.02, x, 0.3, z + toRoad * 0.108, 'metal', '#454b51');
  const arm = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(x, 4.45, z),
    new THREE.Vector3(x, 4.85, z + toRoad * 0.15),
    new THREE.Vector3(x, 4.88, z + toRoad * 1),
  );
  parts.add(new THREE.TubeGeometry(arm, 8, 0.04, 8), 'metal', metal);
  const head = new THREE.BoxGeometry(0.28, 0.12, 0.62);
  const { position } = head.attributes;
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > 0) position.setXYZ(i, position.getX(i) * 0.6, position.getY(i), position.getZ(i) * 0.8);
  }
  parts.add(head.translate(x, 4.88, z + toRoad * 1.2), 'metal', metal);
  const lens = new THREE.Color('#fff3cf').multiplyScalar(2.4); // looks lit, though it faces down
  parts.box(0.2, 0.03, 0.44, x, 4.81, z + toRoad * 1.22, 'metal', lens);
}

export function addCrate(parts, x, z, size, tint) {
  const half = size / 2;
  const board = 0.03;
  parts.box(size - board * 2, size - board, size - board * 2, x, half - board / 2, z, 'wood', '#4a3a28');
  const rows = 5;
  const step = size / rows;
  for (let i = 0; i < rows; i++) {
    const at = (i + 0.5) * step;
    const plank = step - 0.018;
    for (const side of [-1, 1]) {
      const out = side * (half - board);
      parts.box(size - board * 2, plank, board, x, at, z + out, 'wood', parts.vary(tint, 0.25));
      parts.box(board, plank, size - board * 2, x + out, at, z, 'wood', parts.vary(tint, 0.25));
    }
    parts.box(plank, board, size - board, x - half + at, size - board, z, 'wood', parts.vary(tint, 0.25));
  }
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      parts.box(0.1, size, 0.1, x + a * (half - 0.05), half, z + b * (half - 0.05), 'wood', parts.vary(tint, 0.15));
    }
  }
}

export function wallGeometry(length, turned) {
  const geometry = new THREE.BoxGeometry(length, WALL_HEIGHT, 0.5);
  const { uv, normal } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const across = Math.abs(normal.getZ(i)) > 0.5 ? length : 0.5;
    uv.setXY(i, (uv.getX(i) * across) / PANEL, 1 - uv.getY(i));
  }
  geometry.translate(0, WALL_HEIGHT / 2, 0);
  return turned ? geometry.rotateY(Math.PI / 2) : geometry;
}

// Adds the street to the scene. `boxes` is what the player bumps into and `solids` is
// what a tool can hit. Call it after the houses, so the ground is shaded around them.
export function addStreet({ scene, boxes, solids, halfWidth, halfDepth }) {
  const width = halfWidth * 2;
  const depth = halfDepth * 2;

  function addMesh(geometry, material, castShadow) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  // Tools hit simple invisible shapes, which is much faster than testing every part.
  function addCollider(geometry, x, y, z) {
    const mesh = new THREE.Mesh(geometry);
    mesh.position.set(x, y, z);
    mesh.visible = false;
    scene.add(mesh);
    solids.push(mesh);
  }

  function addObstacle({ x, z, w, h, d }) {
    addCollider(new THREE.BoxGeometry(w, h, d), x, h / 2, z);
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  const parts = new Parts();
  for (const side of [-1, 1]) {
    addObstacle({ x: 0, z: side * halfDepth, w: width, h: WALL_HEIGHT, d: 0.5 });
    addObstacle({ x: side * halfWidth, z: 0, w: 0.5, h: WALL_HEIGHT, d: depth });
  }
  addWallTrim(parts, halfWidth, halfDepth);

  for (const [x, z, size, tint] of [[0.8, 15, 1.1, '#f2e4cf'], [2, 15.2, 0.8, '#ffffff']]) {
    addObstacle({ x, z, w: size, h: size, d: size });
    addCrate(parts, x, z, size, tint);
  }
  for (const [x, z] of [[-3.5, -4.9], [4.5, 4.9]]) {
    addObstacle({ x, z, w: 0.16, h: 4.6, d: 0.16 });
    addLamp(parts, x, z);
  }
  addCurbs(parts, width);

  const props = new THREE.MeshLambertMaterial({ map: createPropTexture(), vertexColors: true });
  addMesh(mergeGeometries(parts.list), props, true);

  const walls = [-1, 1].flatMap((side) => [
    wallGeometry(width, false).translate(0, 0, side * halfDepth),
    wallGeometry(depth, true).translate(side * halfWidth, 0, 0),
  ]);
  addMesh(mergeGeometries(walls), new THREE.MeshLambertMaterial({ map: createWallTexture() }), true);

  const paving = new THREE.MeshLambertMaterial({ map: createPavingTexture(), vertexColors: true });
  addMesh(mergeGeometries([
    groundGeometry(width, -halfDepth, -ROAD_HALF, boxes, () => 1),
    groundGeometry(width, ROAD_HALF, halfDepth, boxes, () => 1),
  ]), paving, false);
  const asphalt = new THREE.MeshLambertMaterial({ map: createAsphaltTexture(), vertexColors: true });
  addMesh(groundGeometry(width, -ROAD_HALF, ROAD_HALF, boxes, roadTone), asphalt, false);
  addCollider(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), 0, 0, 0);

  const decals = addMesh(createDecals(width), new THREE.MeshLambertMaterial({
    map: createDecalTexture(), transparent: true, depthWrite: false,
  }), false);
  decals.renderOrder = -1; // under the stains
}

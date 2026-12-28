// The string mop: a painted metal pole, a clamp and a head of cotton yarn. Everything
// is merged into two meshes, so the whole mop costs two draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from './random.js';
import { createScuffTexture, createYarnTexture } from './mopTextures.js';

const HEAD_Z = -1.3; // where the pole meets the head
const STRANDS = 84;
const STRAND_SEGMENTS = 8;
const STRAND_SIDES = 5;

function tint(geometry, color) {
  const { r, g, b } = new THREE.Color(color);
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  return geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

// Repeats the texture so that it isn't stretched.
function repeat(geometry, x, y) {
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * x, uv.getY(i) * y);
  return geometry;
}

// A round part along the z axis. `front` is the radius at the end nearest the head.
function round(color, front, back, length, z, sides = 16) {
  const geometry = new THREE.CylinderGeometry(back, front, length, sides);
  return tint(repeat(geometry, 1, length * 5).rotateX(Math.PI / 2).translate(0, 0, z), color);
}

// A ribbed rubber sleeve over the end of the pole.
function createGrip(color, start, length) {
  const ribs = 12;
  const profile = [new THREE.Vector2(0.0145, 0)];
  for (let i = 0; i <= ribs * 4; i++) {
    const height = [0.0168, 0.0183, 0.0183, 0.0168][i % 4];
    profile.push(new THREE.Vector2(height, (i / (ribs * 4)) * length));
  }
  return tint(repeat(new THREE.LatheGeometry(profile, 14), 1, length * 5)
    .rotateX(Math.PI / 2).translate(0, 0, start), color);
}

function createHardware() {
  const blue = '#3d97c2';
  const plastic = '#33708f';
  const steel = '#b9c0c2';
  const rubber = '#343a3e';

  // The clamp is a rounded bar, extruded front to back.
  const outline = new THREE.Shape();
  outline.absarc(-0.085, 0, 0.02, Math.PI / 2, Math.PI * 1.5);
  outline.absarc(0.085, 0, 0.02, -Math.PI / 2, Math.PI / 2);
  const clamp = new THREE.ExtrudeGeometry(outline, {
    depth: 0.03, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 6,
  }).translate(0, 0, HEAD_Z - 0.015);
  repeat(clamp, 5, 5);

  const parts = [
    round(blue, 0.0145, 0.0145, 1.38, -0.53, 20),
    createGrip(rubber, -0.1, 0.3),
    round(steel, 0.0165, 0.0165, 0.012, -1.115),
    // The socket the pole screws into, with ribs for grip.
    round(plastic, 0.03, 0.019, 0.15, -1.2),
    ...[-1.15, -1.175, -1.2].map((z, i) => round(plastic, 0.0245 + i * 0.002, 0.0235 + i * 0.002, 0.008, z)),
    tint(clamp, plastic),
    // A steel bolt at each end holds the jaws together.
    ...[-0.082, 0.082].map((x) => round(steel, 0.009, 0.009, 0.05, HEAD_Z, 6).translate(x, 0, 0)),
  ];
  const geometry = mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
  return new THREE.Mesh(geometry, new THREE.MeshPhongMaterial({
    map: createScuffTexture(), vertexColors: true, specular: '#8d979e', shininess: 28,
  }));
}

// One length of yarn. It leaves the clamp, bends outward and hangs down.
function createStrand(random, index) {
  const jitter = (amount) => (random() - 0.5) * amount;
  const across = (index / (STRANDS - 1)) * 2 - 1; // -1 at the left end of the clamp, 1 at the right
  const side = (index % 4) / 1.5 - 1; // four rows, from the front of the clamp to the back
  const drop = 0.2 + random() * 0.065 - Math.abs(across) * 0.025;
  const start = new THREE.Vector3(across * 0.092, -0.008, HEAD_Z + side * 0.014);
  const end = new THREE.Vector3(across * 0.165 + jitter(0.05), -drop, HEAD_Z + side * 0.085 + jitter(0.035));
  const at = (sideways, down, wobble) => new THREE.Vector3(
    THREE.MathUtils.lerp(start.x, end.x, sideways) + jitter(wobble),
    THREE.MathUtils.lerp(start.y, end.y, down),
    THREE.MathUtils.lerp(start.z, end.z, sideways) + jitter(wobble),
  );
  const curve = new THREE.CatmullRomCurve3([start, at(0.5, 0.18, 0.008), at(0.85, 0.5, 0.018), at(1, 0.78, 0.022), end]);
  const geometry = new THREE.TubeGeometry(curve, STRAND_SEGMENTS, 0.0062 + random() * 0.0016, STRAND_SIDES);

  // Shade by hand what the lights can't: dark where the yarn is packed together near the
  // clamp and inside the head, gray and damp toward the tips.
  const { position, uv } = geometry.attributes;
  const dry = new THREE.Color('#efe8d6').multiplyScalar(0.82 + random() * 0.18);
  const damp = new THREE.Color('#8f9183').multiplyScalar(0.8 + random() * 0.25);
  const inner = 0.62 + 0.38 * Math.abs(side);
  const color = new THREE.Color();
  const colors = new Float32Array(position.count * 3);
  const point = new THREE.Vector3();
  const offset = random();
  for (let i = 0; i < position.count; i++) {
    const ring = Math.floor(i / (STRAND_SIDES + 1));
    const along = ring / STRAND_SEGMENTS;
    color.lerpColors(dry, damp, THREE.MathUtils.smoothstep(along, 0.45, 1));
    color.multiplyScalar(inner * (0.55 + 0.45 * THREE.MathUtils.smoothstep(along, 0, 0.3)));
    color.toArray(colors, i * 3);
    uv.setX(i, uv.getX(i) * 7 + offset);
    if (ring === STRAND_SEGMENTS) { // narrow the tip
      point.fromBufferAttribute(position, i).lerp(end, 0.45);
      position.setXYZ(i, point.x, point.y, point.z);
    }
  }
  return geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function createYarn() {
  const random = createRandom(31);
  const strands = Array.from({ length: STRANDS }, (_, index) => createStrand(random, index));
  return new THREE.Mesh(
    mergeGeometries(strands),
    new THREE.MeshLambertMaterial({ map: createYarnTexture(), vertexColors: true }),
  );
}

export function createMop() {
  const group = new THREE.Group();
  group.add(createHardware(), createYarn());
  group.position.set(0.42, -0.3, -0.55);
  group.rotation.set(-0.2, 0.22, 0);
  return group;
}

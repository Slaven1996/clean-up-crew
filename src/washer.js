// The pressure washer: a spray gun with a steel lance and a quick-change nozzle.
//
// It uses matcaps: small pictures of a lit ball that already contain the lighting and
// reflections. That works because the tool never turns far from the camera, and it is
// cheaper to draw than real lights. Each material is one mesh, so the gun is three draw calls.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from './random.js';

// Where the water leaves the gun, which points along -z.
const NOZZLE_TIP = [0, 0.01, -0.83];
const BARREL_Y = NOZZLE_TIP[1];

const BODY = { back: -0.15, front: 0.17, bottom: -0.05, top: 0.062 };

function toTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

// --- Matcaps -------------------------------------------------------------------

const mix = (a, b, t) => a + (b - a) * t;
const smooth = THREE.MathUtils.smoothstep;
const SUN = new THREE.Vector3(-2, 4, 3).normalize();
const HALFWAY = SUN.clone().add(new THREE.Vector3(0, 0, 1)).normalize();

// `shade` gets the direction a point on the ball faces and returns its color, 0 to 255.
function createMatcap(shade) {
  const size = 128;
  const [canvas, ctx] = createCanvas(size, size);
  const image = ctx.createImageData(size, size);
  const normal = new THREE.Vector3();
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) / size * 2 - 1;
    const y = 1 - (Math.floor(i / size) + 0.5) / size * 2;
    const r = Math.max(1, Math.hypot(x, y));
    normal.set(x / r, y / r, Math.sqrt(Math.max(0, 1 - (x * x + y * y) / (r * r))));
    image.data.set([...shade(normal), 255], i * 4);
  }
  ctx.putImageData(image, 0, 0);
  return toTexture(canvas);
}

// Colored plastic or rubber: soft light, a white highlight and a pale sheen at the edges.
function plasticMatcap(color, { gloss, shine, sheen }) {
  const base = new THREE.Color(color);
  const rgb = [base.r, base.g, base.b].map((c) => 255 * THREE.MathUtils.clamp(c ** (1 / 2.2), 0, 1));
  return createMatcap((n) => {
    const light = 0.61 + 0.18 * n.y + 0.36 * Math.max(0, n.dot(SUN));
    const highlight = Math.max(0, n.dot(HALFWAY)) ** gloss * shine;
    const edge = (1 - n.z) ** 3 * sheen * smooth(n.y, -0.5, 0.8);
    return rgb.map((c, i) => c * light + 255 * highlight + [185, 211, 222][i] * edge);
  });
}

// Polished metal mirrors the street: bright sky above, a dark band at the horizon, warm ground.
function metalMatcap() {
  return createMatcap((n) => {
    const up = 2 * n.z * n.y; // height of the mirrored direction
    const sky = smooth(up, 0.02, 0.2);
    const highlight = Math.max(0, n.dot(HALFWAY)) ** 60 * 90;
    const ground = mix(118, 62, smooth(up, -0.5, 0));
    const above = mix(236, 158, smooth(up, 0.15, 1));
    const side = 1 - 0.25 * Math.abs(n.x);
    return [0.98, 1, 1.03].map((tint) => mix(ground, above, sky) * tint * side + highlight);
  });
}

// --- Surface detail --------------------------------------------------------------

function scratches(ctx, random, count, length, color) {
  const { width, height } = ctx.canvas;
  ctx.strokeStyle = color;
  for (let i = 0; i < count; i++) {
    const x = random() * width;
    const y = random() * height;
    ctx.lineWidth = 0.5 + random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (random() - 0.3) * length, y + (random() - 0.5) * length * 0.3);
    ctx.stroke();
  }
}

// The side of the housing, back to front: vents, a label, a seam, scuffs and grime.
function createHousingTexture() {
  const [canvas, ctx] = createCanvas(1024, 358);
  const random = createRandom(31);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1024, 358);

  const grime = ctx.createLinearGradient(0, 170, 0, 358);
  grime.addColorStop(0, 'rgba(70,52,22,0)');
  grime.addColorStop(1, 'rgba(60,45,22,0.55)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 0, 1024, 358);

  // The camera sees the left side, where the front of the gun is on the left.
  ctx.save();
  ctx.translate(1024, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = '#20262b';
  ctx.beginPath();
  ctx.roundRect(330, 118, 390, 112, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.font = '700 54px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('CREW 160', 352, 160);
  ctx.font = '500 27px "Arial Narrow", Arial, sans-serif';
  ctx.fillText('HIGH PRESSURE  160 BAR', 352, 205);
  ctx.strokeStyle = '#ffb000'; // warning triangle
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(665, 132);
  ctx.lineTo(698, 184);
  ctx.lineTo(632, 184);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#ffb000';
  ctx.fillRect(662, 150, 6, 17);
  ctx.fillRect(662, 171, 6, 6);
  ctx.fillStyle = 'rgba(25,20,5,0.8)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.roundRect(775 + i * 27, 125, 12, 92, 6);
    ctx.fill();
  }
  ctx.restore();

  scratches(ctx, random, 60, 60, 'rgba(70,50,10,0.28)');
  scratches(ctx, random, 40, 40, 'rgba(255,255,255,0.4)');
  return toTexture(canvas);
}

// Fine lines around the lance, water marks and a few dark specks.
function createMetalTexture() {
  const [canvas, ctx] = createCanvas(128, 512);
  const random = createRandom(32);
  ctx.fillStyle = '#f4f4f4';
  ctx.fillRect(0, 0, 128, 512);
  for (let y = 0; y < 512; y++) {
    ctx.fillStyle = `rgba(20,24,28,${random() * 0.14})`;
    ctx.fillRect(0, y, 128, 1);
  }
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(60,50,38,${0.08 + random() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(random() * 128, random() * 512, 2 + random() * 7, 2 + random() * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas);
}

// --- Shapes ------------------------------------------------------------------------

// Gives every corner of a part one color, so parts can share a mesh and a material.
function tint(geometry, color) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const { r, g, b } = new THREE.Color(color);
  const colors = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return flat;
}

// A round part around the barrel. Each step is [distance in front of the grip, radius].
function turned(steps, color, segments = 20) {
  const points = steps.map(([forward, radius]) => new THREE.Vector2(radius, forward));
  const geometry = new THREE.LatheGeometry(points, segments).rotateX(-Math.PI / 2).translate(0, BARREL_Y, 0);
  return tint(toCreasedNormals(geometry, 0.6), color);
}

// A side outline, given as (distance forward, height), made `width` thick with round edges.
function molded(shape, width, bevel, color) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 6,
  });
  geometry.translate(0, 0, bevel - width / 2);
  // The housing texture is projected from the side.
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i,
      (position.getX(i) - BODY.back) / (BODY.front - BODY.back),
      (position.getY(i) - BODY.bottom) / (BODY.top - BODY.bottom));
  }
  geometry.rotateY(Math.PI / 2);
  return tint(toCreasedNormals(geometry, 0.7), color);
}

function housingShape() {
  const { back, front, bottom, top } = BODY;
  const shape = new THREE.Shape();
  shape.moveTo(back + 0.02, bottom + 0.012);
  shape.quadraticCurveTo(back, bottom + 0.03, back, 0.01);
  shape.quadraticCurveTo(back + 0.004, top - 0.012, back + 0.05, top - 0.003);
  shape.quadraticCurveTo(-0.02, top + 0.003, 0.06, top - 0.012);
  shape.lineTo(front, 0.042);
  shape.lineTo(front, -0.022);
  shape.lineTo(0.09, -0.034);
  shape.quadraticCurveTo(0.03, bottom, -0.04, bottom);
  shape.closePath();
  return shape;
}

function gripShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.035, -0.03);
  shape.lineTo(-0.125, -0.03);
  shape.quadraticCurveTo(-0.15, -0.12, -0.172, -0.23);
  shape.lineTo(-0.105, -0.24);
  shape.quadraticCurveTo(-0.075, -0.13, -0.035, -0.03);
  return shape;
}

function guardShape() {
  const shape = new THREE.Shape();
  shape.moveTo(0.1, -0.03);
  shape.quadraticCurveTo(0.09, -0.2, -0.09, -0.215);
  shape.lineTo(-0.095, -0.2);
  shape.quadraticCurveTo(0.07, -0.18, 0.082, -0.03);
  shape.closePath();
  return shape;
}

function triggerShape() {
  const shape = new THREE.Shape();
  shape.moveTo(0.02, -0.03);
  shape.quadraticCurveTo(-0.02, -0.09, -0.02, -0.16);
  shape.lineTo(-0.035, -0.16);
  shape.quadraticCurveTo(-0.04, -0.09, -0.015, -0.03);
  shape.closePath();
  return shape;
}

// The black hand guard, with ribs to hold on to.
function sleeveSteps() {
  const steps = [[0.155, 0.001], [0.155, 0.029], [0.178, 0.029], [0.182, 0.025]];
  for (let i = 0; i < 8; i++) {
    const start = 0.188 + i * 0.019;
    steps.push([start, 0.025], [start + 0.003, 0.029], [start + 0.012, 0.029], [start + 0.015, 0.025]);
  }
  return [...steps, [0.345, 0.027], [0.36, 0.022], [0.364, 0.013]];
}

function screw(forward, height) {
  const side = -0.0335; // just proud of the left side
  return tint(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 10)
    .rotateZ(Math.PI / 2).translate(side, height, -forward), '#8d9296');
}

export function createWasher() {
  const plastic = [molded(housingShape(), 0.064, 0.013, '#ffffff')];
  const rubber = [
    molded(gripShape(), 0.046, 0.012, '#ffffff'),
    molded(guardShape(), 0.024, 0.004, '#ffffff'),
    molded(triggerShape(), 0.02, 0.004, '#ffffff'),
    turned(sleeveSteps(), '#ffffff'),
    turned([[0.755, 0.0155], [0.76, 0.0215], [0.785, 0.0215], [0.79, 0.0165]], '#ffffff'),
    // The hole that the water comes out of.
    turned([[0.8301, 0.0055], [0.8301, 0.0001]], '#000000', 12),
  ];
  const metal = [
    turned([[0.355, 0.0125], [0.69, 0.0125]], '#ffffff'),
    // Brass coupling, then the steel nozzle.
    turned([[0.68, 0.0125], [0.68, 0.018], [0.684, 0.02], [0.706, 0.02], [0.71, 0.017], [0.718, 0.017],
      [0.722, 0.0205], [0.746, 0.0205], [0.75, 0.018], [0.757, 0.015]], '#e2ab4c'),
    turned([[0.785, 0.0165], [0.8, 0.0155], [0.822, 0.0115], [0.83, 0.0095], [0.83, 0.005]], '#dfe5e8'),
    screw(0.128, 0.03), screw(0.128, -0.01), screw(-0.121, 0.012),
  ];

  const group = new THREE.Group();
  const add = (parts, material) => group.add(new THREE.Mesh(mergeGeometries(parts), material));
  const matcap = (options) => new THREE.MeshMatcapMaterial({ vertexColors: true, ...options });
  add(plastic, matcap({
    matcap: plasticMatcap('#f2b90f', { gloss: 40, shine: 0.5, sheen: 0.35 }),
    map: createHousingTexture(),
  }));
  add(rubber, matcap({ matcap: plasticMatcap('#33393e', { gloss: 14, shine: 0.16, sheen: 0.4 }) }));
  add(metal, matcap({ matcap: metalMatcap(), map: createMetalTexture() }));

  // Marks the tip for anything that has to start there, such as the water.
  const nozzle = new THREE.Object3D();
  nozzle.name = 'nozzle';
  nozzle.position.set(...NOZZLE_TIP);
  group.add(nozzle);

  group.position.set(0.3, -0.27, -0.6);
  group.rotation.set(0.06, 0.16, 0);
  return group;
}

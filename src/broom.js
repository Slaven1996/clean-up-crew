// A worn push broom: a lacquered pole in a steel socket, a painted wooden head and
// rows of straw tufts. It is merged into two meshes, so it costs two draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createRandom } from './random.js';
import { createCanvas, toTexture } from './textures.js';

const HEAD = { width: 0.46, height: 0.05, depth: 0.105 };
const HEAD_Z = -1.3; // where the pole meets the head
const HEAD_TILT = 0.62; // the pole leans back from the head by this angle
const TUFTS = { columns: 21, rows: 4, bristles: 8 };
const BRISTLE_LENGTH = 0.155;

// One 512 pixel texture holds all the materials. Each entry is x, y, width, height.
const REGIONS = {
  pole: [0, 0, 256, 512],
  paint: [256, 0, 256, 256],
  steel: [256, 256, 128, 256],
  straw: [384, 256, 128, 256],
};

function createBroomTexture() {
  const [canvas, ctx] = createCanvas(512);
  const random = createRandom(31);

  // Runs `draw` with (0, 0) at the region's corner and nothing leaking out of it.
  const region = (name, base, draw) => {
    const [x, y, width, height] = REGIONS[name];
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.translate(x, y);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    draw(width, height);
    ctx.restore();
  };
  // Wood grain: long, slightly wavy lines from top to bottom.
  const grain = (width, height, count, colors) => {
    for (let i = 0; i < count; i++) {
      const x = random() * width;
      const sway = (random() - 0.5) * 16;
      ctx.strokeStyle = colors[i % colors.length];
      ctx.lineWidth = 0.6 + random() * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + sway, height * 0.3, x - sway, height * 0.7, x + sway / 2, height);
      ctx.stroke();
    }
  };

  region('pole', '#bd8a50', (width, height) => {
    grain(width, height, 110, ['rgba(110,64,24,0.3)', 'rgba(232,190,128,0.3)', 'rgba(82,44,16,0.22)']);
    for (const [x, y] of [[70, 215], [178, 90], [130, 400]]) {
      ctx.fillStyle = 'rgba(78,42,16,0.65)';
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(92,52,22,0.45)';
      ctx.lineWidth = 2;
      for (const ring of [1.6, 2.2]) {
        ctx.beginPath();
        ctx.ellipse(x, y, 7 * ring, 13 * ring, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Dirt rubbed in by hands, and scuffs down by the socket (the bottom of the canvas).
    const dirt = ctx.createLinearGradient(0, 0, 0, height);
    dirt.addColorStop(0, 'rgba(58,36,20,0.4)');
    dirt.addColorStop(0.45, 'rgba(58,36,20,0)');
    dirt.addColorStop(0.8, 'rgba(58,36,20,0)');
    dirt.addColorStop(1, 'rgba(48,34,24,0.55)');
    ctx.fillStyle = dirt;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = random() < 0.5 ? 'rgba(240,214,170,0.4)' : 'rgba(60,36,18,0.35)';
      ctx.fillRect(random() * width, height * (0.5 + random() * 0.5), 3 + random() * 16, 1 + random() * 2);
    }
  });

  region('paint', '#96382a', (width, height) => {
    ctx.save();
    ctx.translate(width, 0);
    ctx.rotate(Math.PI / 2); // the grain runs along the head
    grain(height, width, 60, ['rgba(60,14,8,0.25)', 'rgba(214,110,84,0.16)']);
    ctx.restore();
    // Paint chipped down to the wood, mostly along the edges.
    for (let i = 0; i < 190; i++) {
      const edge = i < 150;
      const x = random() * width;
      const y = edge ? (random() < 0.5 ? random() ** 2 * 26 : height - random() ** 2 * 26) : random() * height;
      ctx.fillStyle = ['#b98d5c', '#a47746', '#6f2418'][i % 3];
      ctx.beginPath();
      ctx.ellipse(x, y, 1.5 + random() * (edge ? 9 : 4), 1 + random() * 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = 'rgba(196,172,136,0.22)'; // dust
      ctx.fillRect(random() * width, random() * height, 1 + random() * 3, 1 + random() * 2);
    }
  });

  region('steel', '#959da1', (width, height) => {
    // Bands around the tube, standing in for reflections.
    const shine = ctx.createLinearGradient(0, 0, width, 0);
    ['#6d757a', '#c9d0d3', '#868e93', '#596166', '#b4bcc0', '#6d757a']
      .forEach((color, i, all) => shine.addColorStop(i / (all.length - 1), color));
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 3 ? 'rgba(235,240,242,0.2)' : 'rgba(122,70,34,0.3)'; // scratches and rust
      ctx.fillRect(random() * width, random() * height, 2 + random() * 14, 1 + random() * 2);
    }
  });

  region('straw', '#e9e4da', (width, height) => {
    grain(width, height, 70, ['rgba(120,100,70,0.3)', 'rgba(255,255,255,0.4)']);
  });

  return toTexture(canvas);
}

// Points a geometry at its part of the texture and gives every corner a shade.
// `shade` takes a position and returns a color. The default leaves the texture as it is.
function dress(geometry, name, shade = () => WHITE) {
  const result = geometry.index ? geometry.toNonIndexed() : geometry;
  const [x, y, width, height] = REGIONS[name];
  const margin = 4; // keeps neighbors from bleeding in when the texture is seen from far away
  const { position, uv } = result.attributes;
  const colors = new Float32Array(position.count * 3);
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i,
      (x + margin + uv.getX(i) * (width - margin * 2)) / 512,
      1 - (y + margin + (1 - uv.getY(i)) * (height - margin * 2)) / 512);
    shade(point.fromBufferAttribute(position, i)).toArray(colors, i * 3);
  }
  result.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return result;
}
const WHITE = new THREE.Color(1, 1, 1);

// A tube between two points.
function tube(from, to, radiusFrom, radiusTo, sides = 12) {
  const along = to.clone().sub(from);
  const turn = new THREE.Quaternion().setFromUnitVectors(THREE.Object3D.DEFAULT_UP, along.clone().normalize());
  return new THREE.CylinderGeometry(radiusTo, radiusFrom, along.length(), sides)
    .applyQuaternion(turn)
    .translate(...from.clone().add(to).multiplyScalar(0.5));
}

function createHeadBlock() {
  const geometry = new RoundedBoxGeometry(HEAD.width, HEAD.height, HEAD.depth, 3, 0.012);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    // Narrower on top, and slimmer toward both ends.
    const end = Math.abs(position.getX(i)) / (HEAD.width / 2);
    const top = position.getY(i) / HEAD.height + 0.5;
    position.setZ(i, position.getZ(i) * (1 - top * 0.22) * (1 - end ** 4 * 0.14));
    position.setY(i, position.getY(i) - top * end ** 3 * 0.009);
  }
  geometry.computeVertexNormals();
  const shade = new THREE.Color();
  return dress(geometry, 'paint', ({ y }) => shade.setScalar(0.62 + 0.38 * THREE.MathUtils.smoothstep(y, -0.025, 0.01)));
}

// Every bristle is its own thin, bent sliver, planted in tufts that fan outward.
function createBristles() {
  const random = createRandom(32);
  const { columns, rows, bristles } = TUFTS;
  const sliver = new THREE.CylinderGeometry(0.0026, 0.0017, 1, 3, 2, true).translate(0, -0.5, 0).toNonIndexed();
  const root = new THREE.Color('#5d3f1c');
  const tips = ['#d8b061', '#c4964a', '#e3c27c', '#ab7d3a'].map((color) => new THREE.Color(color));
  const dust = new THREE.Color('#87694a');
  const shade = new THREE.Color();
  const parts = [];

  for (let i = 0; i < columns * rows * bristles; i++) {
    const tuft = Math.floor(i / bristles);
    const across = ((tuft % columns) / (columns - 1)) * 2 - 1;
    const deep = (Math.floor(tuft / columns) / (rows - 1)) * 2 - 1;
    const angle = random() * Math.PI * 2;
    const spread = Math.sqrt(random());
    const x = across * (HEAD.width / 2 - 0.02) + Math.cos(angle) * spread * 0.006;
    const z = deep * (HEAD.depth / 2 - 0.018) + Math.sin(angle) * spread * 0.006;
    const leanX = across * 0.022 + Math.cos(angle) * spread * 0.014 + (random() - 0.5) * 0.012;
    const leanZ = deep * 0.022 + Math.sin(angle) * spread * 0.012 + (random() - 0.5) * 0.012;
    const length = BRISTLE_LENGTH * (0.9 + random() * 0.14);
    const tip = tips[Math.floor(random() * tips.length)];

    const geometry = sliver.clone();
    const { position } = geometry.attributes;
    for (let v = 0; v < position.count; v++) {
      const down = -position.getY(v);
      const bend = down * down; // the tips splay more than the roots
      position.setXYZ(v,
        x + position.getX(v) + leanX * bend,
        -HEAD.height / 2 + 0.004 - down * length,
        z + position.getZ(v) + leanZ * bend);
    }
    parts.push(dress(geometry, 'straw', ({ y }) => {
      const down = (-y - HEAD.height / 2) / BRISTLE_LENGTH;
      return shade.copy(root).lerp(tip, THREE.MathUtils.smoothstep(down, -0.1, 0.6))
        .lerp(dust, THREE.MathUtils.smoothstep(down, 0.75, 1) * 0.6);
    }));
  }
  return mergeGeometries(parts);
}

export function createBroom() {
  const at = (x, y, z) => new THREE.Vector3(x, y, z);
  // Everything here is in the head's own space: x along the head, bristles down.
  const alongPole = (distance, x = 0) =>
    at(x, Math.sin(HEAD_TILT) * distance, Math.cos(HEAD_TILT) * distance);
  const steel = (geometry) => dress(geometry, 'steel');

  const hard = [
    createHeadBlock(),
    dress(tube(alongPole(1.5), alongPole(0.06), 0.0165, 0.0185, 16), 'pole'),
    steel(tube(alongPole(0.02), alongPole(0.15), 0.027, 0.0215, 16)), // socket
    steel(tube(alongPole(0.143), alongPole(0.153), 0.0245, 0.0245, 16)), // its rolled rim
    steel(tube(alongPole(0.205), alongPole(0.225), 0.0225, 0.0225, 16)), // clamp for the braces
  ];
  for (const side of [-1, 1]) {
    const foot = at(side * 0.15, HEAD.height / 2 - 0.002, 0);
    hard.push(
      steel(tube(foot, alongPole(0.215, side * 0.02), 0.0045, 0.0045, 8)), // brace
      steel(new RoundedBoxGeometry(0.04, 0.005, 0.026, 1, 0.002).translate(...foot)),
      steel(new THREE.CylinderGeometry(0.006, 0.007, 0.007, 6).translate(side * 0.162, HEAD.height / 2 + 0.003, 0)), // bolt
    );
  }

  const map = createBroomTexture();
  const group = new THREE.Group();
  const model = new THREE.Group();
  model.add(
    new THREE.Mesh(mergeGeometries(hard), new THREE.MeshPhongMaterial({
      map, vertexColors: true, specular: '#4a4640', shininess: 38,
    })),
    new THREE.Mesh(createBristles(), new THREE.MeshLambertMaterial({ map, vertexColors: true })),
  );
  model.rotation.x = HEAD_TILT; // lays the pole along the z axis
  model.position.z = HEAD_Z;
  group.add(model);
  group.position.set(0.42, -0.3, -0.55);
  group.rotation.set(-0.2, 0.22, 0);
  return group;
}

// The city beyond the wall: nearby houses and trees, then apartment blocks, then
// skyscrapers. The player never gets there, so it has no collisions or shadows, its
// lighting is worked out once at load, and all of it is a single draw call.
import * as THREE from 'three';
import { createRandom } from './random.js';
import { createSkylineTexture, SKYLINE_ATLAS } from './skylineTexture.js';

const SUN = new THREE.Vector3(-14, 24, 13).normalize(); // same direction as in world.js
const DOWNTOWN = new THREE.Vector2(170, -75); // straight ahead when the game starts
const GROUND = -0.2; // just below the level's own ground
const STREET_HALF = 10; // kept free of buildings, so the street seems to carry on

const HOUSE_WALLS = ['#d9cdb4', '#c98f74', '#c9ccc6', '#b7a58c', '#d8c08f', '#a9b6b8'];
const HOUSE_ROOFS = ['#59616b', '#7a4a3c', '#4d4a48', '#6b5747'];
const BLOCK_WALLS = ['#c98d72', '#d3c3a4', '#b5b3ab', '#a87763', '#c9b79a'];
const TOWER_WALLS = ['#ffffff', '#dfe9ee', '#e9dfcf', '#c6d3da', '#d7d2c8'];
const TREES = ['#6f8a4a', '#5f7d47', '#7f9152'];

// Collects triangles for one shared geometry.
class Builder {
  positions = [];
  uvs = [];
  tints = [];
  hazes = [];

  vertex(point, u, v, color, normal) {
    // Air makes distant things pale, most of all near the ground.
    const distance = Math.hypot(point.x, point.z);
    const air = 1 - Math.exp(-distance / 330);
    const low = 0.45 * Math.exp(-Math.max(point.y, 0) / 25) * Math.min(distance / 200, 1);
    const light = 0.66 + 0.5 * Math.max(normal.dot(SUN), 0) + 0.06 * normal.y;
    this.positions.push(point.x, point.y, point.z);
    this.uvs.push(u, v);
    this.tints.push(color.r * light, color.g * light, color.b * light);
    this.hazes.push(air + (1 - air) * low);
  }

  // Corners run counter-clockwise from the bottom left. Three corners make a triangle.
  face(corners, [u0, v0, u1, v1], color) {
    const normal = new THREE.Vector3()
      .crossVectors(corners[1].clone().sub(corners[0]), corners[2].clone().sub(corners[0]))
      .normalize();
    const uv = corners.length === 3
      ? [[u0, v0], [u1, v0], [(u0 + u1) / 2, v1]]
      : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const i of corners.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) {
      this.vertex(corners[i], ...uv[i], color, normal);
    }
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    const add = (name, values, size) =>
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
    add('position', this.positions, 3);
    add('uv', this.uvs, 2);
    add('tint', this.tints, 3);
    add('haze', this.hazes, 1);
    return geometry;
  }
}

// The part of a facade picture that shows whole windows at their real size.
function facadeUv(cell, width, height, random) {
  const columns = Math.min(Math.max(Math.round(width / cell.bay), 1), cell.columns);
  const floors = Math.min(Math.max(Math.round(height / cell.floor), 1), cell.floors);
  const first = Math.floor(random() * (cell.columns - columns + 1));
  const { u0, v0, u1, v1 } = cell;
  const column = (u1 - u0) / cell.columns;
  return [u0 + first * column, v0, u0 + (first + columns) * column, v0 + (floors / cell.floors) * (v1 - v0)];
}

export function createSkylineGeometry() {
  const random = createRandom(77);
  const between = (min, max) => min + random() * (max - min);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const pickColor = (list) => new THREE.Color(pick(list)).multiplyScalar(between(0.88, 1.05));
  const builder = new Builder();
  const { plain, roof, house, leaves } = SKYLINE_ATLAS;
  const whole = ({ u0, v0, u1, v1 }) => [u0, v0, u1, v1];
  const concrete = new THREE.Color('#a3a6a6');

  // A box, optionally with its corners cut off or narrowing towards the top.
  function prism({ x, z, w, d, y0 = GROUND, y1, cut = 0, taper = 1, cell = plain, color, top = concrete }) {
    const [a, b] = [w / 2, d / 2];
    const outline = cut
      ? [[-a + cut, b], [a - cut, b], [a, b - cut], [a, -b + cut], [a - cut, -b], [-a + cut, -b], [-a, -b + cut], [-a, b - cut]]
      : [[-a, b], [a, b], [a, -b], [-a, -b]];
    const at = ([px, pz], y, scale) => new THREE.Vector3(x + px * scale, y, z + pz * scale);
    outline.forEach((from, i) => {
      const to = outline[(i + 1) % outline.length];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const uv = cell === plain ? whole(plain) : facadeUv(cell, length, y1 - y0, random);
      builder.face([at(from, y0, 1), at(to, y0, 1), at(to, y1, taper), at(from, y1, taper)], uv, color);
    });
    const lid = outline.map((point) => at(point, y1, taper));
    for (let i = 1; i < lid.length - 1; i++) builder.face([lid[0], lid[i], lid[i + 1]], whole(plain), top);
  }

  function addHouse(x, z, alongX) {
    const length = between(8, 11);
    const depth = between(7, 8.5);
    const height = between(5.6, 7.2);
    const rise = between(2.2, 3.2);
    const color = pickColor(HOUSE_WALLS);
    const tiles = pickColor(HOUSE_ROOFS);
    const [w, d] = alongX ? [length, depth] : [depth, length];
    prism({ x, z, w, d, y1: height, cell: house, color });

    // `along` follows the ridge and `across` goes from eave to eave.
    const at = (along, across, y) => alongX
      ? new THREE.Vector3(x + along, y, z + across)
      : new THREE.Vector3(x + across, y, z - along);
    const l = length / 2;
    const e = depth / 2 + 0.4;
    const drop = height - (0.4 * rise * 2) / depth; // eaves hang a little below the wall top
    for (const side of [-1, 1]) {
      const end = l + 0.4;
      builder.face([
        at(-end * side, e * side, drop), at(end * side, e * side, drop),
        at(end * side, 0, height + rise), at(-end * side, 0, height + rise),
      ], whole(roof), tiles);
      builder.face([
        at(l * side, (depth / 2) * side, height), at(l * side, (-depth / 2) * side, height),
        at(l * side, 0, height + rise),
      ], whole(plain), color);
    }
    const chimney = at(between(-0.3, 0.3) * length, depth * 0.2, 0);
    prism({ x: chimney.x, z: chimney.z, w: 0.8, d: 0.8, y0: height, y1: height + rise + 0.7, color: pickColor(['#8d5b48', '#9b8f82']) });
  }

  function addTree(x, z) {
    const color = pickColor(TREES);
    const height = between(5, 8);
    const crown = new THREE.IcosahedronGeometry(1, 1).attributes.position;
    // Bumps depend on the direction alone, so triangles that share a corner stay joined.
    const turn = between(0, 6);
    const points = Array.from({ length: crown.count }, (_, i) => {
      const point = new THREE.Vector3().fromBufferAttribute(crown, i);
      const bump = 1 + 0.17 * Math.sin(point.x * 5 + turn) * Math.cos(point.z * 4 + point.y * 5 + turn);
      return point.multiplyScalar(bump);
    });
    const { u0, v0, u1, v1 } = leaves;
    for (const point of points) {
      const normal = point.clone().normalize();
      const u = u0 + (normal.x * 0.5 + 0.5) * (u1 - u0);
      const v = v0 + (normal.y * 0.5 + 0.5) * (v1 - v0);
      const place = new THREE.Vector3(x + point.x * height * 0.36, height * 0.62 + point.y * height * 0.38, z + point.z * height * 0.36);
      builder.vertex(place, u, v, color, normal);
    }
    prism({ x, z, w: 0.4, d: 0.4, y1: height * 0.4, color: new THREE.Color('#5a4a3a') });
  }

  function addApartments(x, z) {
    const w = between(15, 21);
    const d = between(13, 19);
    const height = between(4, 8) * SKYLINE_ATLAS.apartments.floor;
    const color = pickColor(BLOCK_WALLS);
    prism({ x, z, w, d, y1: height, cell: SKYLINE_ATLAS.apartments, color });
    prism({ x, z, w: w + 0.7, d: d + 0.7, y0: height, y1: height + 0.9, color: concrete }); // cornice
    prism({ x: x + between(-4, 4), z: z + between(-3, 3), w: 4, d: 3.5, y0: height + 0.9, y1: height + 3.6, color: concrete });
  }

  function addSkyscraper(x, z, height) {
    const cell = pick(SKYLINE_ATLAS.towers);
    const color = pickColor(TOWER_WALLS);
    const w = between(17, 25);
    const d = between(17, 25);
    const shape = random();
    let roofY = height;
    let size = 0.5; // how much of the footprint is left at the top
    if (shape < 0.35) {
      // Steps back as it rises.
      const steps = [[1, 0, 0.55], [0.78, 0.55, 0.85], [0.52, 0.85, 1]];
      for (const [scale, from, to] of steps) {
        prism({ x, z, w: w * scale, d: d * scale, y0: from ? from * height : GROUND, y1: to * height, cell, color });
      }
      size = 0.3;
    } else if (shape < 0.6) {
      prism({ x, z, w, d, y1: height, cut: 4, cell, color });
    } else if (shape < 0.75) {
      prism({ x, z, w, d, y1: height * 0.88, cell, color });
      prism({ x, z, w, d, y0: height * 0.88, y1: height, taper: 0.25, color: pickColor(['#8fa3ad', '#7d8f8c']) });
      size = 0.12;
    } else {
      prism({ x, z, w, d, y1: height, cell, color });
    }
    const hut = Math.max(height * 0.04, 2.5);
    prism({ x, z, w: w * size, d: d * size, y0: roofY, y1: (roofY += hut), color: concrete });
    if (height > 75) {
      prism({ x, z, w: 1.3, d: 1.3, y0: roofY, y1: roofY + height * 0.2, taper: 0.3, color: new THREE.Color('#8b949a') });
    }
  }

  // Ground, in rings because the haze is only worked out at each corner.
  const grass = new THREE.Color('#8f9581');
  const rings = [0, 40, 90, 160, 280];
  const spokes = 16;
  const onRing = (radius, i) => {
    const angle = (i / spokes) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * radius, GROUND, -Math.sin(angle) * radius);
  };
  for (let r = 1; r < rings.length; r++) {
    for (let i = 0; i < spokes; i++) {
      const outer = [onRing(rings[r], i), onRing(rings[r], i + 1)];
      const inner = rings[r - 1] ? [onRing(rings[r - 1], i + 1), onRing(rings[r - 1], i)] : [onRing(0, 0)];
      builder.face([...outer, ...inner], whole(plain), grass);
    }
  }

  // Two rows of houses on each side, with trees in the gardens between them.
  for (const side of [-1, 1]) {
    for (const [row, offset] of [[30, 0], [45, 7]]) {
      for (let x = -52 + offset; x <= 52; x += 14) addHouse(x + between(-1, 1), side * (row + between(-1, 1)), true);
    }
    for (const row of [33, 48]) {
      for (const z of [-16.5, 16.5]) addHouse(side * (row + between(-1, 1)), z + between(-1, 1), false);
    }
    for (let x = -48; x <= 48; x += 12) addTree(x + between(-3, 3), side * between(36.5, 38.5));
    for (const z of [-11, 11]) {
      for (const x of [25.5, 41, 57]) addTree(side * (x + between(-1, 1)), z + between(-0.5, 0.5));
    }
  }

  for (let x = -104; x <= 104; x += 26) {
    for (let z = -104; z <= 104; z += 26) {
      if (Math.max(Math.abs(x), Math.abs(z)) < 70 || Math.abs(z) < STREET_HALF) continue;
      if (random() < 0.8) addApartments(x + between(-2, 2), z + between(-2, 2));
    }
  }

  for (let x = -252; x <= 252; x += 36) {
    for (let z = -252; z <= 252; z += 36) {
      const distance = Math.hypot(x, z);
      if (Math.max(Math.abs(x), Math.abs(z)) < 130 || distance > 262) continue;
      const nearDowntown = Math.exp(-((x - DOWNTOWN.x) ** 2 + (z - DOWNTOWN.y) ** 2) / 8000);
      if (random() > 0.45 + nearDowntown * 0.5) continue;
      addSkyscraper(x + between(-5, 5), z + between(-5, 5), between(32, 58) + nearDowntown * between(15, 62));
    }
  }

  return builder.build();
}

// `haze` is the color of the sky at the horizon.
export function createSkyline(haze) {
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: createSkylineTexture() }, hazeColor: { value: haze } },
    vertexShader: /* glsl */ `
      attribute vec3 tint;
      attribute float haze;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vHaze;
      varying vec2 vGround;
      void main() {
        vGround = position.xz;
        vUv = uv;
        vTint = tint;
        vHaze = haze;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 hazeColor;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vHaze;
      varying vec2 vGround;
      void main() {
        #ifdef COAST
          if (vGround.y < (abs(vGround.x) > HEADLAND_FROM ? COAST - HEADLAND_OUT : COAST)) discard; // as in coastAt
        #endif
        gl_FragColor = vec4(mix(texture2D(map, vUv).rgb * vTint, hazeColor, vHaze), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(createSkylineGeometry(), material);
  mesh.name = 'skyline';
  // Drawn after the street, so the GPU skips every pixel that the street already covers.
  mesh.renderOrder = 1;
  mesh.matrixAutoUpdate = false;
  return mesh;
}

// Past this distance to either side the coast lies further out, because a straight one would
// cut through a row of skyscrapers.
export const HEADLAND = { from: 120, out: 11 };

// Where the sea begins at `x`, for a coast at `z`.
export const coastAt = (x, z) => (Math.abs(x) > HEADLAND.from ? z - HEADLAND.out : z);

// Removes everything north of `z`, so that a place at the coast looks out on open sea. Without
// `z` the city is whole again.
export function cutSkyline({ material }, z) {
  if (material.defines.COAST === z?.toFixed(1)) return;
  material.defines = z === undefined ? {} : {
    COAST: z.toFixed(1),
    HEADLAND_FROM: HEADLAND.from.toFixed(1),
    HEADLAND_OUT: HEADLAND.out.toFixed(1),
  };
  material.needsUpdate = true;
}

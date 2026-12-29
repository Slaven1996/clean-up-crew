// Clouds, and the birds and airplanes that fly by. Everything here is at most three
// draw calls: the clouds are drawn into a texture once, and the wings flap on the GPU.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRandom } from '../random.js';

const CLOUD_TEXTURE_SIZE = 2048;
const CLOUD_DRIFT = 0.0025; // radians per second
const BIRDS = 13;

// Draws the material behind everything else, however far away the camera can see.
function drawAtFarPlane(material, depth) {
  material.fog = false;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      gl_Position.z = gl_Position.w * ${depth};`,
    );
  };
  material.customProgramCacheKey = () => `far-plane ${depth}`;
  return material;
}

// The whole sky seen from below: straight up is the middle, the horizon is the rim.
const cloudShader = {
  vertexShader: `
    varying vec2 disc;
    void main() {
      disc = position.xy;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }`,
  fragmentShader: `
    varying vec2 disc;
    uniform vec3 horizon;
    uniform vec3 zenith;
    uniform vec3 sun;

    const int STEPS = 28;

    float hash(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.zyx + 31.32);
      return fract((p.x + p.y) * p.z);
    }

    float noise(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      vec2 e = vec2(0.0, 1.0);
      return mix(
        mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
        mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y),
        f.z);
    }

    // How thick the cloud is at a point. y runs from 0 at the flat base to 1 at the top.
    float cloud(vec3 p) {
      vec3 q = vec3(p.x, p.y * 0.55, p.z) * 1.5 + 40.0;
      float shape = noise(q) * 0.56 + noise(q * 2.1) * 0.25;
      shape += noise(q * 4.6) * 0.12 + noise(q * 9.7) * 0.07;
      float cover = 0.52 + 0.2 * p.y * p.y + 0.35 * (1.0 - smoothstep(0.0, 0.12, p.y));
      return clamp((shape - cover) * 9.0, 0.0, 1.0);
    }

    void main() {
      float angle = min(length(disc), 1.0) * 1.5707963;
      vec3 ray = vec3(normalize(disc + 1e-5) * sin(angle), cos(angle)).xzy;
      vec3 color = mix(horizon, zenith, pow(ray.y, 0.6));

      // Step through the cloud layer from its base to its top.
      float visible = 1.0;
      vec3 light = vec3(0.0);
      if (ray.y > 0.03) {
        vec2 across = ray.xz / (ray.y + 0.09);
        float jitter = hash(vec3(gl_FragCoord.xy, 7.0));
        for (int i = 0; i < STEPS; i++) {
          float y = (float(i) + jitter) / float(STEPS);
          vec3 p = vec3(across * (2.2 + y * 0.75), y).xzy;
          float density = cloud(p);
          if (density > 0.0) {
            float shade = cloud(p + sun * 0.14) + cloud(p + sun * 0.34);
            vec3 lit = mix(vec3(0.42, 0.5, 0.6), vec3(1.0, 0.98, 0.94), exp(-shade * 1.1) * (0.55 + 0.45 * y));
            float alpha = 1.0 - exp(-density * 9.0 / float(STEPS));
            light += lit * alpha * visible;
            visible *= 1.0 - alpha;
          }
          if (visible < 0.01) break;
        }
      }
      float haze = smoothstep(0.04, 0.3, ray.y);
      color = mix(color, color * visible + light, haze);
      // A little noise hides the steps between the texture's 256 shades.
      color += (hash(vec3(gl_FragCoord.xy, 3.0)) - 0.5) * color / 128.0;
      gl_FragColor = vec4(color, 1.0);
    }`,
};

function drawClouds(renderer, horizon) {
  const target = new THREE.WebGLRenderTarget(CLOUD_TEXTURE_SIZE, CLOUD_TEXTURE_SIZE, {
    colorSpace: THREE.SRGBColorSpace,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: 4,
  });
  const material = new THREE.ShaderMaterial({
    ...cloudShader,
    uniforms: {
      horizon: { value: horizon },
      zenith: { value: new THREE.Color('#4a8cc6') },
      sun: { value: new THREE.Vector3(-14, 24, 13).normalize() }, // as in world.js
    },
    depthTest: false,
  });
  const square = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  square.frustumCulled = false;
  renderer.setRenderTarget(target);
  renderer.render(square, new THREE.Camera());
  renderer.setRenderTarget(null);
  square.geometry.dispose();
  material.dispose();
  return target.texture;
}

function createDome(map) {
  const geometry = new THREE.SphereGeometry(1, 48, 32);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const around = Math.hypot(x, z) || 1;
    // Everything below the horizon gets the horizon's color.
    const out = Math.min(Math.acos(THREE.MathUtils.clamp(position.getY(i), -1, 1)) / Math.PI, 0.5);
    uv.setXY(i, 0.5 + (x / around) * out, 0.5 + (z / around) * out);
  }
  const material = new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, depthWrite: false });
  const dome = new THREE.Mesh(geometry, drawAtFarPlane(material, '1.0'));
  // After the street, so that only the sky you can see costs anything.
  dome.renderOrder = 10;
  dome.frustumCulled = false;
  return dome;
}

// Gives a part one color and drops what the parts don't share, so they can be merged.
function paint(geometry, color) {
  const part = geometry.index ? geometry.toNonIndexed() : geometry;
  part.deleteAttribute('uv');
  const { r, g, b } = new THREE.Color(color);
  const colors = Array.from({ length: part.attributes.position.count }, () => [r, g, b]).flat();
  part.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return part;
}

// A flat shape with some thickness: [x, z] corners, seen from above.
function slab(corners, thickness) {
  const shape = new THREE.Shape(corners.map(([x, z]) => new THREE.Vector2(x, -z)));
  return new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
    .rotateX(-Math.PI / 2);
}

const mirror = (corners) => corners.map(([x, z]) => [-x, z]).reverse();

// A pigeon, a little larger than life, facing +z.
function createBirdGeometry() {
  const inner = [[0.03, 0.13], [0.22, 0.17], [0.22, -0.04], [0.03, -0.1]];
  const outer = [[0.22, 0.17], [0.36, 0.11], [0.5, -0.1], [0.34, -0.06], [0.22, -0.04]];
  const tail = [[0.03, -0.14], [0.09, -0.34], [-0.09, -0.34], [-0.03, -0.14]];
  const flat = (corners, color) => paint(
    new THREE.ShapeGeometry(new THREE.Shape(corners.map(([x, z]) => new THREE.Vector2(x, -z))))
      .rotateX(-Math.PI / 2), color);
  return mergeGeometries([
    paint(new THREE.SphereGeometry(1, 7, 5).scale(0.07, 0.065, 0.2), '#596069'),
    paint(new THREE.SphereGeometry(0.048, 6, 4).translate(0, 0.03, 0.2), '#3a4a4c'),
    flat(tail, '#474d55'),
    flat(inner, '#8d949c'), flat(mirror(inner), '#8d949c'),
    flat(outer, '#4a5058'), flat(mirror(outer), '#4a5058'),
  ]);
}

function createFlock() {
  const time = { value: 0 };
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.DoubleSide, transparent: true, forceSinglePass: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = time;
    shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      // Each bird flaps at its own pace, and glides now and then.
      float id = float(gl_InstanceID);
      float effort = smoothstep(-0.7, 0.1, sin(time * 0.9 + id * 2.4));
      float angle = 0.18 + effort * 0.75 * sin(time * (15.0 + mod(id, 4.0)) + id * 1.7);
      float reach = max(abs(position.x) - 0.03, 0.0);
      transformed.x -= sign(position.x) * reach * (1.0 - cos(angle));
      transformed.y += reach * sin(angle) * (0.7 + reach);`,
    );
  };
  const flock = new THREE.InstancedMesh(createBirdGeometry(), material, BIRDS);
  const random = createRandom(31);
  const place = new THREE.Matrix4();
  for (let i = 0; i < BIRDS; i++) {
    const angle = i * 2.4; // spreads them out evenly
    const spread = 1.3 * Math.sqrt(i);
    place.makeRotationY((random() - 0.5) * 0.3);
    place.setPosition(Math.cos(angle) * spread, (random() - 0.5) * 2.2, Math.sin(angle) * spread * 1.3);
    flock.setMatrixAt(i, place);
  }
  flock.frustumCulled = false;
  return { flock, time };
}

// An airliner in metres, facing +z.
function createPlaneGeometry() {
  const profile = [
    [0, -21], [0.5, -20.5], [1.3, -15], [2, -9], [2, 12], [1.75, 15], [1.1, 17.4], [0.4, 18.6], [0, 18.8],
  ];
  const wing = [[1.5, 6], [6.5, 1.5], [18, -6.5], [18, -8.3], [7, -3.6], [1.5, -3.6]];
  const tailplane = [[0.4, -15.5], [6.6, -19.6], [6.6, -21], [0.4, -19.6]];
  const fin = slab([[0, -14], [6.6, -19.6], [6.6, -21.6], [0, -20]], 0.35)
    .rotateZ(Math.PI / 2).translate(0.17, 1.2, 0);
  const engine = (x) => paint(
    new THREE.CylinderGeometry(1.05, 0.75, 4, 10).rotateX(Math.PI / 2).translate(x, -1.7, 3.8), '#7c858e');
  // Wings rise towards the tips.
  const lift = (geometry) => {
    const { position } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      position.setY(i, position.getY(i) + Math.abs(position.getX(i)) * 0.09);
    }
    geometry.computeVertexNormals();
    return geometry;
  };
  return mergeGeometries([
    paint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 14).rotateX(Math.PI / 2), '#f2f4f5'),
    ...[wing, mirror(wing)].map((c) => paint(lift(slab(c, 0.4).translate(0, -1, 0)), '#aeb6bd')),
    ...[tailplane, mirror(tailplane)].map((c) => paint(lift(slab(c, 0.25).translate(0, 0.6, 0)), '#aeb6bd')),
    paint(fin, '#c8452f'),
    engine(6.2), engine(-6.2),
  ]);
}

// Repeats a straight flight past the player: across the sky, a pause, then another one
// from a new direction. `start` is how far along the first flight already is.
export class FlyBy {
  constructor(object, { speed, length, height, aside, wait, start = 0, random = Math.random }) {
    Object.assign(this, { object, speed, length, height, aside, wait, random });
    this.heading = 0;
    this.offset = aside;
    this.travelled = start * length;
    this.pause = 0;
  }

  update(dt, center) {
    const { object, random } = this;
    if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause > 0) return;
      this.travelled = 0;
      this.heading = random() * Math.PI * 2;
      this.offset = this.aside * (random() < 0.5 ? -1 : 1) * (0.7 + random() * 0.6);
    }
    this.travelled += this.speed * dt;
    const progress = this.travelled / this.length;
    object.visible = progress < 1;
    if (!object.visible) {
      this.pause = this.wait[0] + random() * (this.wait[1] - this.wait[0]);
      return;
    }
    const along = this.travelled - this.length / 2;
    const sin = Math.sin(this.heading);
    const cos = Math.cos(this.heading);
    object.position.set(
      center.x + sin * along + cos * this.offset,
      this.height,
      center.z + cos * along - sin * this.offset,
    );
    object.rotation.y = this.heading;
    // Appears out of the haze and fades back into it.
    object.material.opacity = Math.min(1, progress * 7, (1 - progress) * 7);
  }
}

const TOWN_CENTER = new THREE.Vector3();

export function createSky({ scene, outdoors, renderer, camera }) {
  const dome = createDome(drawClouds(renderer, scene.fog.color));
  const { flock, time } = createFlock();
  const plane = new THREE.Mesh(
    createPlaneGeometry(),
    // Just in front of the clouds, and behind every building.
    drawAtFarPlane(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }), '0.999999'),
  );
  plane.frustumCulled = false;
  outdoors.add(dome, flock, plane);

  // Both are already in view when the game opens.
  const birds = new FlyBy(flock, { speed: 9, length: 130, height: 17, aside: 14, wait: [8, 20], start: 0.36 });
  const airplane = new FlyBy(plane, { speed: 95, length: 3000, height: 320, aside: 430, wait: [25, 55], start: 0.4 });

  return {
    update(dt) {
      time.value += dt;
      dome.rotation.y += CLOUD_DRIFT * dt;
      dome.position.copy(camera.position);
      birds.update(dt, TOWN_CENTER);
      airplane.update(dt, camera.position); // too far away for walking to matter
    },
  };
}

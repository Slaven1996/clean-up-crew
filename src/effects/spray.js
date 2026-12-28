// The pressure washer's water: a jet from the nozzle to whatever it hits, and the
// droplets and mist that bounce off. It is only for show; cleaning is in main.js.
// Two draw calls while spraying and none otherwise. The graphics card moves the
// droplets, so the game only writes to a droplet when it is born.
import * as THREE from 'three';

const SPLASHES = 224; // droplets and mist puffs alive at once; new ones replace the oldest
const DROPS_PER_SECOND = 300;
const PUFFS_PER_SECOND = 45;
const WATER_SPEED = 45; // metres per second, for the front and the tail of the jet
const LONGEST_LIFE = 0.75;

const WATER = new THREE.Color('#eef8fd');

const JET_VERTEX = /* glsl */ `
  uniform vec3 from;
  uniform vec3 to;
  uniform float endWidth;
  varying float vSide;
  varying float vWidth;
  varying float vAlong;

  void main() {
    vec3 path = to - from;
    vec3 point = from + path * position.y;
    vWidth = mix(0.012, endWidth, position.y);
    vSide = position.x * vWidth;
    vAlong = position.y * length(path);
    // A flat ribbon that always turns its face to the camera.
    point += normalize(cross(path, point - cameraPosition)) * vSide;
    vec4 view = viewMatrix * vec4(point, 1.0);
    view.xyz *= 0.98; // slightly closer, so the surface it hits doesn't cut it off
    gl_Position = projectionMatrix * view;
  }
`;

const JET_FRAGMENT = /* glsl */ `
  uniform vec3 color;
  uniform float time;
  uniform float front;
  uniform float tail;
  uniform float fadeFrom; // the jet fades out between these two distances
  uniform float fadeTo;
  varying float vSide;
  varying float vWidth;
  varying float vAlong;

  float hash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f *= f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(cell), hash(cell + vec2(1, 0)), f.x),
      mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    float across = vSide / vWidth;
    // Long streaks that rush away from the nozzle.
    float coarse = noise(vec2(across * 4.0 + 20.0, vAlong * 1.2 - time * 28.0));
    float fine = noise(vec2(across * 13.0 + 60.0, vAlong * 2.6 - time * 70.0));
    float streaks = smoothstep(0.3, 0.85, coarse * 0.5 + fine * 0.55);
    // Solid at the nozzle, broken into streaks further out.
    float broken = smoothstep(0.1, 2.0, vAlong);
    float edge = 1.0 - across * across;
    float core = exp(-across * across * 9.0);
    float alpha = mix(edge * 0.85, edge * (streaks * 0.75 + core * 0.22), broken);
    alpha *= smoothstep(tail - 0.4, tail, vAlong) * (1.0 - smoothstep(front - 0.4, front, vAlong));
    // Uneven, so that the jet frays into the splash instead of ending in a straight line.
    float ragged = (0.5 - coarse) * 0.6 + across * across * 0.5;
    alpha *= 1.0 - smoothstep(fadeFrom, fadeTo, vAlong + ragged * (fadeTo - fadeFrom));
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

const SPLASH_VERTEX = /* glsl */ `
  attribute vec4 birth;  // position, time
  attribute vec4 launch; // velocity, how long it lives
  attribute vec3 look;   // size, opacity, 1 for mist or 0 for a droplet
  uniform float time;
  varying vec2 vCorner;
  varying float vAlpha;
  varying float vMist;

  void main() {
    float age = time - birth.w;
    float life = age / launch.w;
    if (life < 0.0 || life >= 1.0) { // not alive: draw nothing
      gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
      return;
    }
    vMist = look.z;
    vCorner = position.xy;

    // Air slows it down while gravity pulls. Mist slows faster and barely falls.
    float drag = mix(1.6, 5.0, vMist);
    vec3 fall = vec3(0.0, -mix(9.8, 0.8, vMist), 0.0) / drag;
    float slowed = exp(-drag * age);
    vec3 point = birth.xyz + fall * age + (launch.xyz - fall) * (1.0 - slowed) / drag;
    vec3 velocity = fall + (launch.xyz - fall) * slowed;

    vec4 view = viewMatrix * vec4(point, 1.0);
    vec2 motion = (viewMatrix * vec4(velocity, 0.0)).xy;
    float speed = length(motion);
    vec2 along = speed > 0.001 ? motion / speed : vec2(0.0, 1.0);
    // Droplets stretch along their path. Mist spreads out.
    float width = look.x * mix(1.0, 0.35 + life * 1.1, vMist);
    float height = width + speed * 0.014 * (1.0 - vMist);
    // Smaller up close, where they would cover the view and be slow to draw.
    float shrink = clamp(-view.z / mix(2.5, 1.5, vMist), 0.1, 1.0);
    width *= shrink;
    height *= shrink;
    view.xy += vec2(along.y, -along.x) * position.x * width + along * position.y * height;
    // Slides mist towards the camera without moving it on screen, so that the wall or
    // ground behind it doesn't cut a hard line through it.
    view.xyz *= 1.0 - min(0.5, width * vMist / max(-view.z, 0.01));
    gl_Position = projectionMatrix * view;
    vAlpha = look.y * mix(1.0 - life * life, smoothstep(0.0, 0.15, life) * (1.0 - life), vMist);
  }
`;

const SPLASH_FRAGMENT = /* glsl */ `
  uniform vec3 color;
  varying vec2 vCorner;
  varying float vAlpha;
  varying float vMist;

  void main() {
    float inside = max(0.0, 1.0 - dot(vCorner, vCorner));
    gl_FragColor = vec4(color, vAlpha * mix(smoothstep(0.0, 0.5, inside), inside * inside, vMist));
    #include <colorspace_fragment>
  }
`;

const waterMaterial = (uniforms, vertexShader, fragmentShader) =>
  new THREE.ShaderMaterial({
    uniforms: { color: { value: WATER }, ...uniforms },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

function createJetGeometry() {
  const geometry = new THREE.PlaneGeometry(2, 1, 1, 12);
  return geometry.translate(0, 0.5, 0); // x: -1 to 1 across, y: 0 to 1 along the jet
}

// Turns a point in the hands' own scene into the point in front of the world's camera, in
// that camera's space, that covers the same pixel. The two have different fields of view.
export function handToEye(point, handCamera, camera) {
  const hand = handCamera.projectionMatrix.elements;
  const world = camera.projectionMatrix.elements;
  point.applyMatrix4(handCamera.matrixWorldInverse);
  point.x *= hand[0] / world[0];
  point.y *= hand[5] / world[5];
  return point;
}

const between = (low, high) => low + Math.random() * (high - low);

export class Spray {
  constructor(scene) {
    this.time = 0;
    this.front = 0;
    this.tail = 0;
    this.length = 0;
    this.next = 0;
    this.dropDebt = 0;
    this.puffDebt = 0;
    this.lastSplash = -Infinity;

    this.from = new THREE.Vector3();
    this.to = new THREE.Vector3();
    this.normal = new THREE.Vector3();
    this.point = new THREE.Vector3();
    this.velocity = new THREE.Vector3();

    this.jet = new THREE.Mesh(
      createJetGeometry(),
      waterMaterial(
        {
          from: { value: this.from },
          to: { value: this.to },
          endWidth: { value: 0 },
          time: { value: 0 },
          front: { value: 0 },
          tail: { value: 0 },
          fadeFrom: { value: 0 },
          fadeTo: { value: 0 },
        },
        JET_VERTEX,
        JET_FRAGMENT,
      ),
    );

    const geometry = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(2, 2);
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.attributes.position);
    geometry.instanceCount = SPLASHES;
    // One buffer for all three, so that there is only one upload per frame.
    this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(SPLASHES * 11), 11);
    this.buffer.setUsage(THREE.DynamicDrawUsage);
    const attribute = (name, size, offset) => {
      const data = new THREE.InterleavedBufferAttribute(this.buffer, size, offset);
      geometry.setAttribute(name, data);
      return data;
    };
    this.birth = attribute('birth', 4, 0);
    this.launch = attribute('launch', 4, 4);
    this.look = attribute('look', 3, 8);
    this.splash = new THREE.Mesh(
      geometry,
      waterMaterial({ time: { value: 0 } }, SPLASH_VERTEX, SPLASH_FRAGMENT),
    );

    for (const mesh of [this.jet, this.splash]) {
      mesh.frustumCulled = false; // the shaders place them, so three.js can't tell where they are
      mesh.renderOrder = 1; // after the stains, which are see-through too
      mesh.visible = false;
      scene.add(mesh);
    }
  }

  // Call once a frame while the trigger is held. `nozzle` is a point in front of the
  // camera, in the camera's own space. `hit` is what the raycaster found, if anything.
  aim(dt, { camera, nozzle, target, hit, radius }) {
    // Up close the nozzle would be inside the wall. Pulling it towards the camera
    // keeps it on the same pixel.
    const depth = this.point.copy(target).applyMatrix4(camera.matrixWorldInverse).z;
    this.from.copy(nozzle).multiplyScalar(Math.min(1, (depth * 0.6) / nozzle.z));
    this.from.applyMatrix4(camera.matrixWorld);
    this.to.copy(target);
    this.length = this.from.distanceTo(this.to);

    if (!this.jet.visible || this.tail > 0) this.front = this.tail = 0; // a new squirt
    this.front = Math.min(this.front + WATER_SPEED * dt, this.length + 0.4);
    this.jet.visible = true;
    this.aimed = true;
    const { uniforms } = this.jet.material;
    uniforms.endWidth.value = Math.min(radius * 0.65, this.length * 0.2);
    uniforms.fadeFrom.value = this.length * (hit ? 0.7 : 0.35);
    uniforms.fadeTo.value = this.length;
    if (hit && this.front >= this.length) this.emitSplash(dt, hit, radius);
  }

  emitSplash(dt, hit, radius) {
    this.normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    this.dropDebt += dt * DROPS_PER_SECOND;
    this.puffDebt += dt * PUFFS_PER_SECOND;
    for (; this.dropDebt >= 1; this.dropDebt--) this.emit(dt, radius, false);
    for (; this.puffDebt >= 1; this.puffDebt--) this.emit(dt, radius, true);
    this.buffer.needsUpdate = true;
    this.lastSplash = this.time;
  }

  // Water hits the surface and shoots out sideways along it, and a little back off it.
  emit(dt, radius, mist) {
    const i = this.next;
    this.next = (i + 1) % SPLASHES;
    const { point, velocity, normal } = this;
    velocity.randomDirection().projectOnPlane(normal);
    point.copy(this.to).addScaledVector(velocity, radius * 0.6 * Math.random()).addScaledVector(normal, 0.03);
    velocity.multiplyScalar(mist ? between(0.5, 2) : between(0.6, 3.4));
    velocity.addScaledVector(normal, mist ? between(0.4, 1.8) : between(0.5, 2.8));
    this.birth.setXYZW(i, point.x, point.y, point.z, this.time - Math.random() * dt);
    this.launch.setXYZW(i, velocity.x, velocity.y, velocity.z, mist ? between(0.45, LONGEST_LIFE) : between(0.2, 0.55));
    if (mist) this.look.setXYZ(i, between(0.16, 0.34), between(0.16, 0.32), 1);
    else this.look.setXYZ(i, between(0.004, 0.011), between(0.5, 0.95), 0);
  }

  // Call every frame, after aim().
  update(dt) {
    if (!this.aimed && this.jet.visible) {
      // Trigger released: the last of the water flies on to the target.
      this.front = Math.min(this.front + WATER_SPEED * dt, this.length + 0.4);
      this.tail += WATER_SPEED * dt;
      if (this.tail > this.length) this.jet.visible = false;
    }
    this.aimed = false;
    this.time += dt;
    this.splash.visible = this.time - this.lastSplash < LONGEST_LIFE;

    const { uniforms } = this.jet.material;
    uniforms.time.value = this.time % 100; // large numbers would make the streaks blocky
    uniforms.front.value = this.front;
    uniforms.tail.value = this.tail;
    this.splash.material.uniforms.time.value = this.time;
  }
}

// The water from the pressure washer. It starts at the washer's nozzle.
export function createSpray({ scene, camera, handheld }) {
  const spray = new Spray(scene);
  const tip = handheld.models.washer.getObjectByName('nozzle');
  const nozzle = new THREE.Vector3();
  const farthest = new THREE.Vector3();

  return {
    update(dt, { tool, hit }) {
      if (tool?.id === 'washer') {
        handToEye(tip.getWorldPosition(nozzle), handheld.camera, camera);
        const target = hit?.point ?? camera.localToWorld(farthest.set(0, 0, -tool.range));
        spray.aim(dt, { camera, nozzle, target, hit, radius: tool.radius });
      }
      spray.update(dt);
    },
  };
}

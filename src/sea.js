// Open water up to the horizon. It is one flat square: the waves, the reflected sky and the
// shade beside whatever floats in it are all worked out per pixel.
import * as THREE from 'three';

export const SEA_LEVEL = -1.2;
const REACH = 400; // as far as the camera sees

const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }`;

const fragmentShader = /* glsl */ `
  uniform float time;
  uniform vec3 deep;
  uniform vec3 horizon;
  uniform vec3 zenith;
  uniform vec4 shades[SHADES]; // minX, maxX, minZ, maxZ
  varying vec3 vWorld;

  // The slope of one set of waves that all run the same way.
  vec2 wave(vec2 p, vec2 way, float size, float steep, float speed) {
    return way * cos(dot(p, way) * 6.2832 / size + time * speed) * steep;
  }

  void main() {
    vec3 toEye = cameraPosition - vWorld;
    float away = length(toEye);
    toEye /= away;

    // Bending the waves keeps them from looking like a pattern.
    vec2 p = vWorld.xz;
    p += 0.7 * vec2(sin(p.y * 0.31 + time * 0.2), sin(p.x * 0.23 - time * 0.17));
    vec2 slope = wave(p, vec2(0.96, 0.28), 5.3, 0.05, 0.9)
      + wave(p, vec2(-0.42, 0.91), 3.1, 0.05, 1.3)
      + wave(p, vec2(0.71, -0.7), 1.7, 0.055, 1.8)
      + wave(p, vec2(-0.86, -0.51), 0.93, 0.05, 2.4)
      + wave(p, vec2(0.2, 0.98), 0.47, 0.045, 3.3)
      + wave(p, vec2(0.9, -0.43), 0.29, 0.03, 4.1);
    slope /= 1.0 + away * 0.025; // far waves are smaller than a pixel
    vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));

    float facing = max(dot(normal, toEye), 0.0);
    float mirror = 0.03 + 0.97 * pow(1.0 - facing, 5.0);
    float up = max(reflect(-toEye, normal).y, 0.0);
    vec3 color = mix(deep * (1.0 + slope.x * 3.0), mix(horizon, zenith, pow(up, 0.6)), mirror);

    for (int i = 0; i < SHADES; i++) {
      vec4 box = shades[i];
      vec2 outside = max(max(box.xz - vWorld.xz, vWorld.xz - box.yw), 0.0);
      color *= 0.5 + 0.5 * smoothstep(0.0, 3.0, length(outside + slope * 4.0));
    }
    color = mix(horizon, color, exp(-away * away / 40000.0));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// Fills everything north of `coast` with water. `shades` are the boxes, as { minX, maxX, minZ,
// maxZ }, that the water is darker around. `haze` is the color of the sky at the horizon.
export function addSea({ scene, coast, haze, shades }) {
  const time = { value: 0 };
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(REACH * 2, REACH).rotateX(-Math.PI / 2).translate(0, SEA_LEVEL, coast - REACH / 2),
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      defines: { SHADES: shades.length },
      uniforms: {
        time,
        deep: { value: new THREE.Color('#2c5a62') },
        horizon: { value: new THREE.Color(haze) },
        zenith: { value: new THREE.Color('#4a8cc6') }, // as in effects/sky.js
        shades: { value: shades.map(({ minX, maxX, minZ, maxZ }) => new THREE.Vector4(minX, maxX, minZ, maxZ)) },
      },
    }),
  );
  sea.onBeforeRender = () => {
    time.value = performance.now() / 1000;
  };
  scene.add(sea);
}

import * as THREE from 'three';
import { CLEAN_ENOUGH, StainMask } from './stainMask.js';
import { createStainTexture } from './stainTextures.js';

const MASK_SIZE = 32;
const LIFT = 0.03; // metres in front of the surface, so the two don't flicker
const FADE_SECONDS = 0.4; // how long the last traces take to go once a stain is clean

const UP = [0, 1, 0];
const NORTH = [0, 0, -1];
const SOUTH = [0, 0, 1];
const EAST = [1, 0, 0];
const WEST = [-1, 0, 0];

// `at` is a point on a surface and `facing` is the direction that surface faces.
// To add a stain, add a line.
export const STAINS = [
  { kind: 'grime', at: [-8.3, 1.7, -8], facing: SOUTH, size: 2.4 },
  { kind: 'grime', at: [-5.5, 1.8, -11], facing: EAST, size: 2.8 },
  { kind: 'grime', at: [6.4, 1.6, -8], facing: SOUTH, size: 2.4 },
  { kind: 'grime', at: [-9.5, 1.7, 8], facing: NORTH, size: 2.4 },
  { kind: 'grime', at: [5.5, 1.9, 11], facing: WEST, size: 2.8 },
  { kind: 'dirt', at: [-8.5, 0, 1.8], facing: UP, size: 2.2 },
  { kind: 'dirt', at: [9, 0, -5.8], facing: UP, size: 2 },
  { kind: 'dirt', at: [0.5, 0, 9.5], facing: UP, size: 2.4 },
  { kind: 'dirt', at: [14, 0, 2], facing: UP, size: 2.4 },
  { kind: 'spill', at: [-1.5, 0, -1.8], facing: UP, size: 2.4 },
  { kind: 'spill', at: [-1.2, 0, -11.2], facing: UP, size: 2.2 },
  { kind: 'spill', at: [7.5, 0, 5.8], facing: UP, size: 2 },
];

// Full strength until the stain gets this thin.
const SOLID_THICKNESS = 0.25;

// Averages how visible the stain is down to one number per mask cell.
function readCoverage({ data, width }) {
  const cell = width / MASK_SIZE;
  const coverage = new Float32Array(MASK_SIZE * MASK_SIZE);
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      const thickness = data[(y * width + x) * 4 + 3] / 255;
      const visible = Math.min(1, thickness / SOLID_THICKNESS);
      coverage[Math.floor(y / cell) * MASK_SIZE + Math.floor(x / cell)] += (visible * 255) / (cell * cell);
    }
  }
  return coverage;
}

// Scrubbing takes the same depth off everywhere, so thin film goes first and the
// thickest crust goes last, instead of the whole stain fading evenly.
const WEAR = `
  float remaining = texture2D(alphaMap, vAlphaMapUv).g * opacity;
  float thickness = diffuseColor.a / opacity - (1.0 - remaining) * 0.8;
  diffuseColor.a = 0.96 * smoothstep(0.0, ${SOLID_THICKNESS}, thickness) * smoothstep(0.0, 0.2, remaining);
`;

// Spills mirror the sky at a low angle, and the sun where it reaches them.
const WET = `
  #ifdef WET
    vec3 toEye = normalize(vViewPosition);
    float grazing = pow(1.0 - saturate(dot(normal, toEye)), 4.0);
    outgoingLight = mix(outgoingLight, vec3(0.62, 0.76, 0.82), 0.03 + 0.3 * grazing);
    vec3 halfway = normalize(toEye + directionalLights[0].direction);
    outgoingLight += reflectedLight.directDiffuse.g * 8.0 * pow(saturate(dot(normal, halfway)), 300.0);
  #endif
`;

function addWear(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <alphamap_fragment>', WEAR)
    .replace('#include <opaque_fragment>', `${WET}\n#include <opaque_fragment>`);
}

class Stain {
  constructor({ kind, at, facing, size }, seed) {
    this.kind = kind;
    this.size = size;
    this.clean = false;

    const map = createStainTexture(kind, seed);
    this.mask = new StainMask(MASK_SIZE, readCoverage(map.image));

    this.pixels = new Uint8Array(MASK_SIZE * MASK_SIZE * 4).fill(255);
    this.maskTexture = new THREE.DataTexture(this.pixels, MASK_SIZE, MASK_SIZE);
    this.maskTexture.magFilter = this.maskTexture.minFilter = THREE.LinearFilter;
    this.maskTexture.needsUpdate = true;

    const material = new THREE.MeshLambertMaterial({
      map,
      alphaMap: this.maskTexture,
      transparent: true,
      depthWrite: false,
    });
    material.onBeforeCompile = addWear;
    if (kind === 'spill') material.defines = { WET: '' };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
    const normal = new THREE.Vector3(...facing);
    this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    this.mesh.position.set(...at).addScaledVector(normal, LIFT);
    this.mesh.receiveShadow = true;
    this.mesh.updateMatrixWorld();
  }

  // Where a world point falls on this stain, or null if a brush there misses it.
  locate(point, radius) {
    const local = this.mesh.worldToLocal(point.clone());
    const reach = this.size / 2 + radius;
    if (Math.abs(local.z) > 0.15 || Math.abs(local.x) > reach || Math.abs(local.y) > reach) {
      return null;
    }
    return { u: local.x / this.size + 0.5, v: local.y / this.size + 0.5 };
  }

  scrub({ u, v }, radius, amount) {
    if (!this.mask.scrub(u, v, radius / this.size, amount)) return;
    if (this.mask.progress >= CLEAN_ENOUGH) this.clean = true;
    this.upload();
  }

  // Fades out the last traces of a clean stain.
  update(dt) {
    if (!this.clean || !this.mesh.visible) return;
    const { material } = this.mesh;
    material.opacity = Math.max(0, material.opacity - dt / FADE_SECONDS);
    if (material.opacity === 0) this.mesh.visible = false;
  }

  reset() {
    this.mask.reset();
    this.clean = false;
    this.mesh.visible = true;
    this.mesh.material.opacity = 1;
    this.upload();
  }

  upload() {
    this.mask.remaining.forEach((value, i) => {
      this.pixels[i * 4 + 1] = value * 255; // alpha maps are read from the green channel
    });
    this.maskTexture.needsUpdate = true;
  }
}

export function createStains(scene) {
  const stains = STAINS.map((config, i) => new Stain(config, 100 + i));
  for (const stain of stains) scene.add(stain.mesh);
  return stains;
}

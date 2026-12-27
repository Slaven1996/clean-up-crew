import * as THREE from 'three';
import { CLEAN_ENOUGH, StainMask } from './stainMask.js';
import { createStainTexture } from './textures.js';

const MASK_SIZE = 32;
const LIFT = 0.03; // metres in front of the surface, so the two don't flicker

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

// Averages the stain picture's opacity down to one number per mask cell.
// Row 0 of the mask is the bottom of the picture, to match texture coordinates.
function readCoverage(canvas) {
  const { data, width } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  const cell = width / MASK_SIZE;
  const coverage = new Float32Array(MASK_SIZE * MASK_SIZE);
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      const row = MASK_SIZE - 1 - Math.floor(y / cell);
      const col = Math.floor(x / cell);
      coverage[row * MASK_SIZE + col] += data[(y * width + x) * 4 + 3] / (cell * cell);
    }
  }
  return coverage;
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

    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshLambertMaterial({
        map,
        alphaMap: this.maskTexture,
        transparent: true,
        depthWrite: false,
      }),
    );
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
    if (this.mask.progress >= CLEAN_ENOUGH) {
      this.clean = true;
      this.mesh.visible = false;
    }
    this.upload();
  }

  reset() {
    this.mask.reset();
    this.clean = false;
    this.mesh.visible = true;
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

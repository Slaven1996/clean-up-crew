// The level: one street, the houses along it, a wall around the block. Units are metres.
import * as THREE from 'three';
import { createHouses } from './houses.js';
import { createSkyline } from './skyline.js';
import { addStreet } from './street.js';

const HALF_WIDTH = 20;
const HALF_DEPTH = 18;

export const SPAWN = { x: -15, z: 1.5, lookAt: [2, 1.6, -4] };

// Stretches texture coordinates so that one texture tile covers `tile` metres.
function boxGeometry(w, h, d, tile) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.attributes.uv;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = faces[Math.floor(i / 4)];
    uv.setXY(i, (uv.getX(i) * u) / tile, (uv.getY(i) * v) / tile);
  }
  return geometry;
}

export function createWorld() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b9d3de');
  scene.fog = new THREE.Fog('#b9d3de', 35, 80);

  const boxes = []; // what the player bumps into
  const solids = []; // what a tool can hit

  function addMesh(geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  function addBox({ x, z, w, h, d, material, tile = 2 }) {
    solids.push(addMesh(boxGeometry(w, h, d, tile), material, x, h / 2, z));
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  const houses = createHouses();
  scene.add(...houses.meshes);
  for (const collider of houses.colliders) {
    solids.push(collider);
    const { min, max } = new THREE.Box3().setFromObject(collider);
    boxes.push({ minX: min.x, maxX: max.x, minZ: min.z, maxZ: max.z });
  }

  // Street furniture
  addBox({ x: -1.2, z: -14, w: 2.4, h: 1.4, d: 1.3, material: new THREE.MeshLambertMaterial({ color: '#3f6a55' }) });
  addStreet({ scene, boxes, solids, halfWidth: HALF_WIDTH, halfDepth: HALF_DEPTH });

  scene.add(createSkyline(scene.fog.color));

  scene.add(new THREE.HemisphereLight('#dcecf5', '#8d8778', 2.1));
  const sun = new THREE.DirectionalLight('#fff0d2', 2.6);
  sun.position.set(-14, 24, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 70 });
  scene.add(sun);

  return { scene, boxes, solids };
}

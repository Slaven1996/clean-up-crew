// The level: one street, four houses, a wall around the block. Units are metres.
import * as THREE from 'three';
import { createSkyline } from './skyline.js';
import { addStreet } from './street.js';
import { createDoorTexture, createSurfaceTextures, createWindowTexture } from './textures.js';

const HALF_WIDTH = 20;
const HALF_DEPTH = 18;

export const SPAWN = { x: -15, z: 1.5, lookAt: [2, 1.6, -4] };

const HOUSES = [
  { x: -10, z: -12, w: 9, d: 8, h: 5, wall: 'brick' },
  { x: 8, z: -12, w: 10, d: 8, h: 4.4, wall: 'plaster' },
  { x: -8, z: 12, w: 10, d: 8, h: 4.4, wall: 'plaster' },
  { x: 10, z: 12, w: 9, d: 8, h: 5, wall: 'brick' },
];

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

function roofGeometry(w, d) {
  const overhang = 0.4;
  const half = d / 2 + overhang;
  const shape = new THREE.Shape([
    new THREE.Vector2(-half, 0),
    new THREE.Vector2(half, 0),
    new THREE.Vector2(0, 2),
  ]);
  const length = w + overhang * 2;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
  geometry.translate(0, 0, -length / 2);
  geometry.rotateY(Math.PI / 2);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
  return geometry;
}

export function createWorld() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b9d3de');
  scene.fog = new THREE.Fog('#b9d3de', 35, 80);

  const textures = createSurfaceTextures();
  const materials = Object.fromEntries(
    Object.entries(textures).map(([name, map]) => [name, new THREE.MeshLambertMaterial({ map })]),
  );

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

  const windowMaterial = new THREE.MeshLambertMaterial({ map: createWindowTexture() });
  const doorMaterial = new THREE.MeshLambertMaterial({ map: createDoorTexture() });
  for (const { x, z, w, d, h, wall: wallName } of HOUSES) {
    addBox({ x, z, w, d, h, material: materials[wallName] });
    addMesh(roofGeometry(w, d), materials.roof, x, h, z);

    const facing = -Math.sign(z); // fronts face the street
    const front = z + facing * (d / 2 + 0.012);
    const addFront = (width, height, material, offset, y) => {
      const mesh = addMesh(new THREE.PlaneGeometry(width, height), material, x + offset, y, front);
      mesh.rotation.y = facing > 0 ? 0 : Math.PI;
      mesh.castShadow = false;
    };
    addFront(1.2, 2.3, doorMaterial, 0, 1.15);
    for (const offset of [-3, 3]) addFront(1.2, 1.5, windowMaterial, offset, 2.3);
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

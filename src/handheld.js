// The tool in the player's hands. It has its own scene, drawn on top of the world,
// so it never pokes through a wall.
import * as THREE from 'three';

const paint = (color) => new THREE.MeshLambertMaterial({ color });

function part(group, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

// A cylinder lying along the z axis.
const rod = (radius, length) => new THREE.CylinderGeometry(radius, radius, length, 12).rotateX(Math.PI / 2);

function createWasher() {
  const group = new THREE.Group();
  const yellow = paint('#f2c21a');
  const dark = paint('#2a3036');
  const steel = paint('#aab4ba');
  part(group, new THREE.BoxGeometry(0.06, 0.08, 0.28), yellow, 0, 0, 0);
  part(group, new THREE.BoxGeometry(0.04, 0.18, 0.06), dark, 0, -0.14, 0.08).rotation.x = 0.3;
  part(group, rod(0.013, 0.6), steel, 0, 0.01, -0.45);
  part(group, rod(0.022, 0.1), dark, 0, 0.01, -0.78);
  group.position.set(0.3, -0.27, -0.6);
  group.rotation.set(0.06, 0.16, 0);
  return group;
}

function createPole(handleColor) {
  const group = new THREE.Group();
  part(group, rod(0.018, 1.5), paint(handleColor), 0, 0, -0.55);
  group.position.set(0.42, -0.3, -0.55);
  group.rotation.set(-0.2, 0.22, 0);
  return group;
}

function createBroom() {
  const group = createPole('#c08a4e');
  part(group, new THREE.BoxGeometry(0.42, 0.06, 0.09), paint('#a33b2c'), 0, 0, -1.3);
  const straw = [paint('#d9b45c'), paint('#c39d48')];
  for (let i = 0; i < 14; i++) {
    part(group, new THREE.BoxGeometry(0.026, 0.19, 0.08), straw[i % 2], -0.195 + i * 0.03, -0.12, -1.3);
  }
  return group;
}

function createMop() {
  const group = createPole('#3f86a8');
  part(group, new THREE.BoxGeometry(0.24, 0.06, 0.1), paint('#e9e6dc'), 0, 0, -1.3);
  const strings = [paint('#e6e2d3'), paint('#c9d3d2')];
  for (let i = 0; i < 18; i++) {
    const spread = (i - 8.5) / 8.5;
    const strand = part(group, new THREE.CapsuleGeometry(0.017, 0.2, 3, 6), strings[i % 2],
      spread * 0.17, -0.12, -1.3 + (i % 3) * 0.035);
    strand.rotation.z = spread * 0.5;
  }
  return group;
}

export class Handheld {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.05, 10);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#8d8778', 2.4));
    const light = new THREE.DirectionalLight('#fff0d2', 1.8);
    light.position.set(-2, 4, 3);
    this.scene.add(light);

    this.hands = new THREE.Group();
    this.scene.add(this.hands);
    this.models = { washer: createWasher(), broom: createBroom(), mop: createMop() };
    this.hands.add(...Object.values(this.models));
    this.time = 0;
    this.walk = 0;
  }

  select(id) {
    this.current = id;
    for (const [name, model] of Object.entries(this.models)) model.visible = name === id;
    this.hands.position.y = -0.35; // raised again in update()
  }

  update(dt, { using, walking }) {
    this.time += dt;
    if (walking) this.walk += dt * 9;
    const target = new THREE.Vector3(Math.cos(this.walk / 2) * 0.012, Math.abs(Math.sin(this.walk / 2)) * 0.014, 0);
    if (using && this.current === 'washer') {
      target.z = 0.03 + Math.random() * 0.012;
    } else if (using) {
      target.x += Math.sin(this.time * 11) * 0.16;
      target.z = Math.cos(this.time * 11) * 0.06;
    }
    this.hands.position.lerp(target, 1 - Math.exp(-18 * dt));
  }
}

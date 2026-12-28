// The tool in the player's hands. It has its own scene, drawn on top of the world,
// so it never pokes through a wall.
import * as THREE from 'three';
import { createBroom } from './broom.js';
import { createMop } from './mop.js';
import { createWasher } from './washer.js';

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

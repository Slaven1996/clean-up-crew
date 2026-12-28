import * as THREE from 'three';
import { createCanvas, toTexture } from '../textures.js';

const COUNT = 260;
const GRAVITY = 6;

function createDropletTexture() {
  const [canvas, ctx] = createCanvas(32);
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return toTexture(canvas);
}

// A fixed pool of droplets and dust. New ones replace the oldest.
class Particles {
  constructor(scene) {
    this.next = 0;
    this.items = Array.from({ length: COUNT }, () => ({
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      life: 0,
      gravity: 0,
    }));
    this.positions = new Float32Array(COUNT * 3).fill(-1000);
    this.colors = new Float32Array(COUNT * 3);
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.points = new THREE.Points(
      this.geometry,
      new THREE.PointsMaterial({
        size: 0.13,
        map: createDropletTexture(),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  emit(position, velocity, color, life, falls = true) {
    const i = this.next;
    this.next = (i + 1) % COUNT;
    const item = this.items[i];
    item.position.copy(position);
    item.velocity.copy(velocity);
    item.life = life;
    item.gravity = falls ? GRAVITY : 0;
    color.toArray(this.colors, i * 3);
    this.geometry.attributes.color.needsUpdate = true;
  }

  update(dt) {
    this.points.visible = this.items.some((item) => item.life > 0);
    if (!this.points.visible) return;
    this.items.forEach((item, i) => {
      if (item.life <= 0) return;
      item.life -= dt;
      item.velocity.y -= item.gravity * dt;
      item.position.addScaledVector(item.velocity, dt);
      if (item.life <= 0) item.position.y = -1000;
      item.position.toArray(this.positions, i * 3);
    });
    this.geometry.attributes.position.needsUpdate = true;
  }
}

const COLORS = {
  broom: new THREE.Color('#a98352'),
  mop: new THREE.Color('#d8efe6'),
};

export function createParticles({ scene }) {
  const particles = new Particles(scene);
  let debt = 0;

  function emit(dt, tool, hit) {
    debt += dt * 45;
    const color = COLORS[tool.id];
    const jitter = (amount) => new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * amount);

    for (; debt >= 1; debt--) {
      if (!hit) continue;
      const bounce = hit.face.normal.clone().multiplyScalar(0.8 + Math.random()).add(jitter(1.2));
      particles.emit(hit.point.clone().add(jitter(0.3)), bounce, color, 0.35);
    }
  }

  return {
    update(dt, { tool, hit }) {
      if (tool && tool.id !== 'washer') emit(dt, tool, hit); // the washer has its own spray
      particles.update(dt);
    },
  };
}

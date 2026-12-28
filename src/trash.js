// Litter to pick up, and the bins to drop it in.
import * as THREE from 'three';
import { CARRY_LIMIT, Carry } from './carry.js';
import { BIN_MODELS, createHatch, createSign, createTrashMaterials, LITTER_MODELS, merge } from './trashModels.js';

const REACH = 3;
const AIM = 0.28; // how far the crosshair may miss a piece of litter, in metres
const GONE = new THREE.Matrix4().makeScale(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

// To add litter, add a line: kind, x, z and the way it is turned.
const LITTER = [
  ['can', -12.5, 0.3, 0.6], ['paper', -11.4, 3.2, 1], ['cup', -13.6, -5.4, 2],
  ['pizza', -4.8, 5.3, 0.4], ['bottle', -5.2, -0.6, 1.2], ['can', -2.6, -6.6, 2.4],
  ['bag', -4.6, -13.2, 0], ['paper', 1.7, -9.4, 3], ['cup', 1.2, 2.9, 0.9],
  ['bottle', 3.2, -5.6, 2.6], ['can', 5.4, -2.4, 1.7], ['pizza', 11.6, -5.9, 2.7],
  ['paper', 10.4, 1.3, 0.2], ['cup', 15.8, 5.4, 1.4], ['bag', 16.6, 9.5, 1],
  ['bottle', 3.6, 8.6, 0.3], ['can', -1.4, 11.8, 2.1], ['paper', 3.8, 13.4, 1.9],
];

const BINS = [
  { kind: 'litter', x: -4.6, z: -4.9, turn: 0 },
  { kind: 'litter', x: 5.6, z: 4.9, turn: Math.PI },
  { kind: 'litter', x: 13.5, z: -4.9, turn: 0 },
  { kind: 'dumpster', x: -1.2, z: -14, turn: 0 },
  { kind: 'wheelie', x: -2.1, z: 15.8, turn: Math.PI },
  { kind: 'wheelie', x: -1.2, z: 15.8, turn: Math.PI },
];

// Painted drop-off spots around the dumpster and the wheelie bins.
const DROP_OFFS = [
  { x: -1.2, z: -13.8, w: 3.4, d: 2.6, sign: { x: 0.35, z: -14.3, turn: 0 } },
  { x: -1.65, z: 15.6, w: 2.4, d: 1.9, sign: { x: -2.75, z: 16, turn: Math.PI } },
];

export class Trash {
  constructor({ scene, boxes, solids }) {
    this.solids = solids;
    this.carry = new Carry(LITTER.length);
    this.flights = [];
    this.raycaster = new THREE.Raycaster();
    this.materials = createTrashMaterials();
    this.addLitter(scene);
    this.addBins(scene, boxes);
    this.reset();
  }

  addLitter(scene) {
    this.meshes = {};
    this.items = LITTER.map(([kind, x, z, turn]) => ({ kind, x, z, turn, name: LITTER_MODELS[kind].name }));
    for (const [kind, { create, clear }] of Object.entries(LITTER_MODELS)) {
      const items = this.items.filter((item) => item.kind === kind);
      const geometry = create();
      geometry.computeBoundingBox();
      const mesh = new THREE.InstancedMesh(geometry, clear ? this.materials.clear : this.materials.solid, items.length);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false; // spread over the whole block, so nearly always in view
      items.forEach((item, index) => {
        item.mesh = mesh;
        item.index = index;
        item.home = new THREE.Matrix4().makeRotationY(item.turn).setPosition(item.x, 0, item.z);
        item.center = new THREE.Vector3(item.x, geometry.boundingBox.max.y / 2, item.z);
      });
      this.meshes[kind] = mesh;
      scene.add(mesh);
    }
  }

  addBins(scene, boxes) {
    const parts = [];
    for (const { kind, x, z, turn } of BINS) {
      const { name, create, size: [w, h, d], mouth } = BIN_MODELS[kind];
      parts.push(create().rotateY(turn).translate(x, 0, z));
      boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
      // A plain box stands in for the model when aiming. It is never drawn.
      const target = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
      target.position.set(x, h / 2, z);
      target.updateMatrixWorld();
      target.userData.bin = { name, mouth: new THREE.Vector3(x, mouth, z) };
      this.solids.push(target);
    }
    const hatches = [];
    for (const { x, z, w, d, sign } of DROP_OFFS) {
      hatches.push(createHatch(w, d).translate(x, 0.015, z));
      parts.push(createSign().rotateY(sign.turn).translate(sign.x, 0, sign.z));
    }
    const bins = new THREE.Mesh(merge(parts), this.materials.solid);
    bins.castShadow = bins.receiveShadow = true;
    const paint = new THREE.Mesh(merge(hatches), this.materials.decal);
    paint.receiveShadow = true;
    scene.add(bins, paint);
  }

  reset() {
    this.carry.reset();
    this.flights.length = 0;
    this.target = null;
    for (const item of this.items) {
      item.taken = false;
      this.place(item, item.home);
    }
  }

  place(item, matrix) {
    item.mesh.setMatrixAt(item.index, matrix);
    item.mesh.instanceMatrix.needsUpdate = true;
  }

  // Works out what E would act on. `ray` is the line of sight, `hit` what it meets first.
  aim(ray, hit) {
    const bin = hit && hit.distance < REACH ? hit.object.userData.bin : null;
    this.target = null;
    if (bin && this.carry.held.length) {
      this.target = { bin };
      return;
    }
    let closest = AIM;
    let found = null;
    for (const item of this.items) {
      if (item.taken || item.center.distanceToSquared(ray.origin) > REACH ** 2) continue;
      const miss = ray.distanceToPoint(item.center);
      if (miss < closest) {
        closest = miss;
        found = item;
      }
    }
    if (found && this.inSight(ray.origin, found.center)) this.target = { item: found };
    else if (bin) this.target = { bin };
  }

  inSight(from, to) {
    this.raycaster.ray.origin.copy(from);
    this.raycaster.ray.direction.subVectors(to, from).normalize();
    this.raycaster.far = from.distanceTo(to) - 0.02;
    return this.raycaster.intersectObjects(this.solids, false).length === 0;
  }

  get prompt() {
    if (!this.target) return '';
    const { item, bin } = this.target;
    const held = this.carry.held.length;
    if (item) return this.carry.full ? `Hands full (${CARRY_LIMIT}). Find a bin` : `E: Pick up ${item.name}`;
    return held ? `E: Drop ${held} in the ${bin.name}` : `Bring trash to this ${bin.name}`;
  }

  // Picks up or drops whatever the player is aiming at. Returns true if it left the ground.
  use(camera) {
    if (!this.target) return false;
    const { item, bin } = this.target;
    this.target = null;
    const hands = camera.localToWorld(new THREE.Vector3(-0.35, -0.45, -0.6));
    if (item) {
      if (!this.carry.pickUp(item)) return false;
      item.taken = true;
      this.flights.push({ item, from: item.center.clone(), to: hands, time: 0, duration: 0.18, arc: 0.05 });
      return true;
    }
    this.carry.dropAll().forEach((held, i) => {
      // One that is still on its way to the hands turns around.
      this.flights = this.flights.filter((flight) => flight.item !== held);
      this.place(held, GONE);
      this.flights.push({
        item: held, from: hands, to: bin.mouth, time: i * -0.09, duration: 0.45, arc: 0.5, lands: true,
      });
    });
    return false;
  }

  update(dt) {
    if (!this.flights.length) return;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const spin = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    this.flights = this.flights.filter((flight) => {
      flight.time += dt;
      const t = flight.time / flight.duration;
      if (t < 0) return true;
      if (t >= 1) {
        this.place(flight.item, GONE);
        if (flight.lands) this.carry.land();
        return false;
      }
      position.lerpVectors(flight.from, flight.to, t);
      position.y += Math.sin(t * Math.PI) * flight.arc;
      spin.setFromAxisAngle(UP, flight.item.turn + t * 5);
      this.place(flight.item, matrix.compose(position, spin, scale.setScalar(1 - t * 0.35)));
      return true;
    });
  }
}

// The bag in the player's left hand. It fills up with what they carry.
export class HeldBag {
  constructor(hands, materials) {
    this.mesh = new THREE.Mesh(LITTER_MODELS.bag.create().translate(0, -0.45, 0), materials.solid);
    this.mesh.position.set(-0.46, -0.16, -0.95);
    this.mesh.visible = false;
    this.fill = 0;
    hands.add(this.mesh);
  }

  update(dt, count) {
    const wanted = count ? 0.35 + (count / CARRY_LIMIT) * 0.35 : 0;
    this.fill += (wanted - this.fill) * (1 - Math.exp(-14 * dt));
    this.mesh.visible = this.fill > 0.05;
    this.mesh.scale.set(this.fill, 0.35 + this.fill * 0.5, this.fill);
  }
}

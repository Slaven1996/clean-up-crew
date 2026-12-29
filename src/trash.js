// Litter to pick up, and the bins to drop it in. What lies where is up to the place.
import * as THREE from 'three';
import { Carry } from './carry.js';
import { BIN_MODELS, createHatch, createSign, createTrashMaterials, LITTER_MODELS, merge } from './trashModels.js';

const REACH = 3;
const AIM = 0.28; // how far the crosshair may miss a piece of litter, in metres
const GONE = new THREE.Matrix4().makeScale(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

let materials; // shared by every place, and by the bag in the player's hand
export const trashMaterials = () => (materials ??= createTrashMaterials());

// Adds a place's bins, and the painted drop-off spots around the large ones.
export function addBins({ scene, boxes, solids, bins, dropOffs }) {
  const materials = trashMaterials();
  const parts = [];
  for (const { kind, x, z, turn } of bins) {
    const { name, create, size: [w, h, d], mouth } = BIN_MODELS[kind];
    parts.push(create().rotateY(turn).translate(x, 0, z));
    boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    // A plain box stands in for the model when aiming. It is never drawn.
    const target = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    target.position.set(x, h / 2, z);
    target.updateMatrixWorld();
    target.userData.bin = { name, mouth: new THREE.Vector3(x, mouth, z) };
    solids.push(target);
  }
  const hatches = [];
  for (const { x, z, w, d, sign } of dropOffs) {
    hatches.push(createHatch(w, d).translate(x, 0.015, z));
    parts.push(createSign().rotateY(sign.turn).translate(sign.x, 0, sign.z));
  }
  const models = new THREE.Mesh(merge(parts), materials.solid);
  models.castShadow = models.receiveShadow = true;
  scene.add(models);
  if (!hatches.length) return;
  const paint = new THREE.Mesh(merge(hatches), materials.decal);
  paint.receiveShadow = true;
  scene.add(paint);
}

export class Trash {
  // `litter` is a list as described in src/places/index.js. `onBinned` is called with each
  // piece that lands in a bin, and where.
  constructor({ scene, solids, litter, limit, onBinned }) {
    this.solids = solids;
    this.carry = new Carry(limit);
    this.onBinned = onBinned;
    this.flights = [];
    this.raycaster = new THREE.Raycaster();
    this.materials = trashMaterials();
    this.target = null;
    this.addLitter(scene, litter);
  }

  addLitter(scene, litter) {
    this.items = litter.map(([kind, x, z, turn]) => ({ kind, x, z, turn, name: LITTER_MODELS[kind].name }));
    for (const [kind, { create, clear }] of Object.entries(LITTER_MODELS)) {
      const items = this.items.filter((item) => item.kind === kind);
      if (!items.length) continue;
      const geometry = create();
      geometry.computeBoundingBox();
      const mesh = new THREE.InstancedMesh(geometry, clear ? this.materials.clear : this.materials.solid, items.length);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false; // spread over the whole block, so nearly always in view
      items.forEach((item, index) => {
        item.mesh = mesh;
        item.index = index;
        item.home = new THREE.Matrix4().makeRotationY(item.turn).setPosition(item.x, 0, item.z);
        this.place(item, item.home);
        item.center = new THREE.Vector3(item.x, geometry.boundingBox.max.y / 2, item.z);
      });
      scene.add(mesh);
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
    if (item) return this.carry.full ? `Hands full (${this.carry.limit}). Find a bin` : `E: Pick up ${item.name}`;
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
        if (flight.lands) this.onBinned(flight.item, flight.to);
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
  constructor(hands) {
    this.mesh = new THREE.Mesh(LITTER_MODELS.bag.create().translate(0, -0.45, 0), trashMaterials().solid);
    this.mesh.position.set(-0.46, -0.16, -0.95);
    this.mesh.visible = false;
    this.fill = 0;
    hands.add(this.mesh);
  }

  update(dt, { held, limit }) {
    const wanted = held.length ? 0.35 + (held.length / limit) * 0.35 : 0;
    this.fill += (wanted - this.fill) * (1 - Math.exp(-14 * dt));
    this.mesh.visible = this.fill > 0.05;
    this.mesh.scale.set(this.fill, 0.35 + this.fill * 0.5, this.fill);
  }
}

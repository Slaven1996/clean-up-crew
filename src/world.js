// The scene that every place is built in: the light, the sky and the city around it. What
// stands in it comes from src/places/.
import * as THREE from 'three';
import { createSkyline, cutSkyline } from './skyline.js';
import { createStains } from './stains.js';
import { addBins, Trash, trashMaterials } from './trash.js';

// A place can change any of these with `surroundings`.
const SURROUNDINGS = {
  outdoors: true, // false hides the sky, the birds and the skyline
  coast: undefined, // a z: the city stops there, and everything north of it is open for a sea
  haze: { color: '#b9d3de', from: 35, to: 80 }, // what things far away fade to
  ambient: { sky: '#dcecf5', ground: '#8d8778', intensity: 2.1 },
  sun: { color: '#fff0d2', intensity: 2.6, position: [-14, 24, 13] },
};

// Frees the graphics memory of everything in a group, except what every place shares.
function clear(group) {
  const shared = new Set(Object.values(trashMaterials()));
  group.traverse((object) => {
    object.geometry?.dispose();
    if (object.isInstancedMesh) object.dispose();
    for (const material of [object.material ?? []].flat()) {
      if (shared.has(material)) continue;
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      material.dispose();
    }
  });
  group.clear();
}

export class World {
  constructor() {
    const { haze } = SURROUNDINGS;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(haze.color);
    this.scene.fog = new THREE.Fog(haze.color, haze.from, haze.to);

    this.outdoors = new THREE.Group();
    this.skyline = createSkyline(this.scene.fog.color);
    this.outdoors.add(this.skyline);
    this.ambient = new THREE.HemisphereLight();
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.04;
    Object.assign(this.sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 70 });

    this.scenery = new THREE.Group();
    this.mess = new THREE.Group();
    this.scene.add(this.outdoors, this.scenery, this.mess, this.ambient, this.sun);

    this.place = null;
    this.boxes = []; // what the player bumps into
    this.solids = []; // what a tool can hit
    this.stains = [];
    this.trash = null;
  }

  // Replaces the scenery. The mess comes separately, because one place can have many jobs.
  build(place) {
    if (place === this.place) return;
    clear(this.scenery);
    this.place = place;
    this.boxes = [];
    this.solids = [];
    const parts = { scene: this.scenery, boxes: this.boxes, solids: this.solids };
    place.build(parts);
    addBins({ ...parts, bins: place.bins, dropOffs: place.dropOffs });
    this.surround(place.surroundings);
  }

  surround(changes = {}) {
    const { outdoors, coast, haze, ambient, sun } = { ...SURROUNDINGS, ...changes };
    this.outdoors.visible = outdoors;
    cutSkyline(this.skyline, coast);
    this.scene.background.set(haze.color);
    this.scene.fog.color.set(haze.color);
    this.scene.fog.near = haze.from;
    this.scene.fog.far = haze.to;
    this.ambient.color.set(ambient.sky);
    this.ambient.groundColor.set(ambient.ground);
    this.ambient.intensity = ambient.intensity;
    this.sun.color.set(sun.color);
    this.sun.intensity = sun.intensity;
    this.sun.position.set(...sun.position);
  }

  // Replaces the stains and the litter.
  dirty({ stains, litter }, { limit, onBinned }) {
    clear(this.mess);
    this.stains = createStains(stains);
    for (const stain of this.stains) this.mess.add(stain.mesh);
    this.trash = new Trash({ scene: this.mess, solids: this.solids, litter, limit, onBinned });
  }
}

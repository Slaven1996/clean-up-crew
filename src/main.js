import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/700.css';
import './style.css';
import * as THREE from 'three';
import { UPGRADES } from './config/upgrades.js';
import { EFFECTS } from './effects/index.js';
import { bestToolFor, cleaningSpeed } from './game/cleaning.js';
import { Game } from './game/game.js';
import { Handheld } from './handheld.js';
import { createHud } from './hud.js';
import { Player } from './player.js';
import { mountScreens } from './screens/mount.js';
import { HeldBag } from './trash.js';
import { World } from './world.js';

// Reading localStorage throws when the browser blocks it.
function browserStorage() {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
// The shadows are drawn once, and again only when a job starts or trash is picked up.
renderer.shadowMap.autoUpdate = false;

const world = new World();
const { scene, outdoors } = world;
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 400);
const player = new Player(camera, canvas);
const game = new Game({ world, player, storage: browserStorage() });
const { events, progress } = game;
const handheld = new Handheld();
const heldBag = new HeldBag(handheld.hands);
const effects = EFFECTS.map((create) =>
  create({ scene, outdoors, renderer, camera, handheld, events, progress }));
const hud = createHud();
const screens = mountScreens(document.getElementById('screens'), { game, play });

const raycaster = new THREE.Raycaster();
const CENTER = new THREE.Vector2(0, 0);

let toolIndex = 0;
let using = false;
let seconds = 0;

const playing = () => player.controls.isLocked;
const currentTool = () => game.kit.tools[toolIndex];

function play() {
  player.controls.lock();
}

function selectTool(index) {
  toolIndex = index;
  handheld.select(currentTool().id);
  hud.setTool(currentTool());
}

events.on('job-started', () => {
  using = false;
  seconds = 0;
  renderer.shadowMap.needsUpdate = true;
  selectTool(0);
  hud.setProgress(game.job, world.trash.carry);
});
events.on('job-finished', () => {
  using = false;
  player.controls.unlock();
});

function clean(dt) {
  const tool = currentTool();
  const { stains, solids, trash } = world;
  raycaster.setFromCamera(CENTER, camera);
  raycaster.far = tool.range;
  const hit = raycaster.intersectObjects(solids, false)[0];

  let target = null;
  if (hit) {
    for (const stain of stains) {
      if (stain.clean) continue;
      const spot = stain.locate(hit.point, tool.radius);
      if (!spot) continue;
      if (using) {
        const amount = cleaningSpeed(tool, stain.kind, progress) * dt;
        if (amount && stain.scrub(spot, tool.radius, amount)) {
          game.job.stainCleaned(stain.kind, stain.mesh.position);
        }
      }
      if (!stain.clean) target ??= stain;
    }
  }

  trash.aim(raycaster.ray, hit);
  hud.setTarget(target, tool, progress);
  hud.setPrompt(trash.prompt);
  hud.setProgress(game.job, trash.carry);
  return hit;
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  for (const view of [camera, handheld.camera]) {
    view.aspect = innerWidth / innerHeight;
    view.updateProjectionMatrix();
  }
}

const timer = new THREE.Timer();
function frame(now) {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.05); // no huge steps after a stall
  const state = { playing: playing(), tool: null, hit: undefined };
  if (playing() && !game.job.finished) {
    if (using) state.tool = currentTool();
    seconds += dt;
    player.update(dt);
    camera.updateMatrixWorld();
    world.trash.update(dt);
    state.hit = clean(dt);
    handheld.update(dt, { using, walking: player.walking });
    heldBag.update(dt, world.trash.carry);
  }
  for (const stain of world.stains) stain.update(dt);
  for (const effect of effects) effect.update(dt, state);

  renderer.clear();
  renderer.render(scene, camera);
  if (playing()) {
    renderer.clearDepth();
    renderer.render(handheld.scene, handheld.camera);
  }
}

function formatTime(total) {
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(Math.floor(total % 60)).padStart(2, '0')}`;
}

document.getElementById('play').addEventListener('click', () => {
  if (game.job.finished) game.start(game.job.place, game.job.type);
  play();
});
player.controls.addEventListener('lock', () => hud.showPlaying(true));
player.controls.addEventListener('unlock', () => {
  using = false;
  player.keys.clear();
  const { finished, stainsLeft, stainsTotal, left, total } = game.job;
  hud.showOverlay(
    finished
      ? { title: 'Level complete', text: `All ${stainsTotal} stains cleaned and ${total.trash} pieces of trash binned in ${formatTime(seconds)}.`, button: 'Play again' }
      : { title: 'Paused', text: `${stainsLeft} of ${stainsTotal} stains and ${left.trash} of ${total.trash} pieces of trash left.`, button: 'Keep cleaning', controls: true },
  );
  screens.refresh();
});
addEventListener('mousedown', (event) => {
  if (event.button === 0 && playing()) using = true;
});
addEventListener('mouseup', (event) => {
  if (event.button === 0) using = false;
});
addEventListener('keydown', (event) => {
  const key = playing() && event.code.match(/^(?:Digit|Numpad)([1-9])$/);
  if (key && game.kit.tools[key[1] - 1]) selectTool(key[1] - 1);
  if (event.code === 'KeyE' && !event.repeat && playing() && world.trash.use(camera)) {
    renderer.shadowMap.needsUpdate = true;
  }
});
addEventListener('resize', resize);

resize();
game.start(game.startPlace());
hud.showOverlay({
  title: 'Clean-up crew',
  text: `This block has ${game.job.stainsTotal} stains and ${game.job.total.trash} pieces of trash. Get rid of all of them.`,
  button: 'Start cleaning',
  controls: true,
});
// Prepares every tool and the trash bag now, so that showing one never causes a stutter.
renderer.compile(handheld.scene, handheld.camera);
renderer.setAnimationLoop(frame);

// Lets a browser test and the benchmark place the player and skip ahead. Left out of the
// released build.
if (import.meta.env.DEV) {
  window.game = {
    game, camera, player, effects, renderer, progress,
    get stains() { return world.stains; },
    get trash() { return world.trash; },
    get solids() { return world.solids; },
    toolKey: (kind) => `Digit${game.kit.tools.findIndex(({ id }) => id === bestToolFor(kind).id) + 1}`,
    // Goes to a place by its id, open or not. Returns false if there is no such place.
    goTo(placeId) {
      const place = game.places.find(({ id }) => id === placeId);
      if (place) game.start(place);
      return Boolean(place);
    },
    // Only what the tough stains need, because the others change how fast cleaning goes.
    buyStainUpgrades() {
      for (const upgrade of UPGRADES.filter(({ changes }) => !changes)) {
        progress.earn(upgrade.steps[0].price);
        progress.buy(upgrade);
      }
    },
  };
}

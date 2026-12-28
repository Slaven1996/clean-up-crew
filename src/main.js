import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/700.css';
import './style.css';
import * as THREE from 'three';
import { EFFECTS } from './effects/index.js';
import { Handheld } from './handheld.js';
import { createHud } from './hud.js';
import { Player } from './player.js';
import { createStains } from './stains.js';
import { cleaningSpeed, TOOLS } from './tools.js';
import { HeldBag, Trash } from './trash.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
// The shadows are drawn once, and again only when a piece of trash is picked up.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const { scene, boxes, solids } = createWorld();
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 400);
const stains = createStains(scene);
const trash = new Trash({ scene, boxes, solids });
const player = new Player(camera, canvas, boxes);
const handheld = new Handheld();
const heldBag = new HeldBag(handheld.hands, trash.materials);
const effects = EFFECTS.map((create) => create({ scene, renderer, camera, handheld }));
const hud = createHud();

const raycaster = new THREE.Raycaster();
const CENTER = new THREE.Vector2(0, 0);

let tool = TOOLS[0];
let using = false;
let won = false;
let seconds = 0;

const playing = () => player.controls.isLocked;
const stainsLeft = () => stains.filter((stain) => !stain.clean).length;

function showProgress() {
  hud.setProgress(stainsLeft(), stains.length, trash.carry);
}

function selectTool(next) {
  tool = next;
  handheld.select(tool.id);
  hud.setTool(tool);
}

function win() {
  won = true;
  using = false;
  player.controls.unlock();
}

function restart() {
  won = false;
  seconds = 0;
  for (const stain of stains) stain.reset();
  trash.reset();
  renderer.shadowMap.needsUpdate = true;
  player.respawn();
  selectTool(TOOLS[0]);
  showProgress();
}

function clean(dt) {
  raycaster.setFromCamera(CENTER, camera);
  raycaster.far = tool.range;
  const hit = raycaster.intersectObjects(solids, false)[0];

  let target = null;
  if (hit) {
    for (const stain of stains) {
      if (stain.clean) continue;
      const spot = stain.locate(hit.point, tool.radius);
      if (!spot) continue;
      if (using) stain.scrub(spot, tool.radius, cleaningSpeed(tool, stain.kind) * dt);
      if (!stain.clean) target ??= stain;
    }
  }

  trash.aim(raycaster.ray, hit);
  hud.setTarget(target, tool);
  hud.setPrompt(trash.prompt);
  showProgress();
  if (stainsLeft() === 0 && trash.carry.left === 0) win();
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
  if (playing() && !won) {
    if (using) state.tool = tool;
    seconds += dt;
    player.update(dt);
    camera.updateMatrixWorld();
    trash.update(dt);
    state.hit = clean(dt);
    handheld.update(dt, { using, walking: player.walking });
    heldBag.update(dt, trash.carry.held.length);
  }
  for (const stain of stains) stain.update(dt);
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
  if (won) restart();
  player.controls.lock();
});
player.controls.addEventListener('lock', () => hud.showPlaying(true));
player.controls.addEventListener('unlock', () => {
  using = false;
  player.keys.clear();
  hud.showOverlay(
    won
      ? { title: 'Level complete', text: `All ${stains.length} stains cleaned and ${trash.carry.total} pieces of trash binned in ${formatTime(seconds)}.`, button: 'Play again' }
      : { title: 'Paused', text: `${stainsLeft()} of ${stains.length} stains and ${trash.carry.left} of ${trash.carry.total} pieces of trash left.`, button: 'Keep cleaning', controls: true },
  );
});
addEventListener('mousedown', (event) => {
  if (event.button === 0 && playing()) using = true;
});
addEventListener('mouseup', (event) => {
  if (event.button === 0) using = false;
});
addEventListener('keydown', (event) => {
  const match = playing() && event.code.match(/^(?:Digit|Numpad)([1-3])$/);
  if (match) selectTool(TOOLS[match[1] - 1]);
  if (event.code === 'KeyE' && !event.repeat && playing() && trash.use(camera)) {
    renderer.shadowMap.needsUpdate = true;
  }
});
addEventListener('resize', resize);

resize();
selectTool(tool);
showProgress();
hud.showOverlay({
  title: 'Clean-up crew',
  text: `This block has ${stains.length} stains and ${trash.carry.total} pieces of trash. Get rid of all of them.`,
  button: 'Start cleaning',
  controls: true,
});
// Prepares every tool and the trash bag now, so that showing one never causes a stutter.
renderer.compile(handheld.scene, handheld.camera);
renderer.setAnimationLoop(frame);

// Lets a browser test place the player. Left out of the released build.
if (import.meta.env.DEV) window.game = { camera, player, stains, trash, effects, solids, renderer };

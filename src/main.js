import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/700.css';
import './style.css';
import * as THREE from 'three';
import { Handheld } from './handheld.js';
import { createHud } from './hud.js';
import { Particles } from './particles.js';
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
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 120);
const stains = createStains(scene);
const trash = new Trash({ scene, boxes, solids });
const player = new Player(camera, canvas, boxes);
const particles = new Particles(scene);
const handheld = new Handheld();
const heldBag = new HeldBag(handheld.hands, trash.materials);
const hud = createHud();

const raycaster = new THREE.Raycaster();
const CENTER = new THREE.Vector2(0, 0);
const NOZZLE = new THREE.Vector3(0.2, -0.24, -1.2);
const PARTICLE_COLORS = {
  washer: new THREE.Color('#e4f4fb'),
  broom: new THREE.Color('#a98352'),
  mop: new THREE.Color('#d8efe6'),
};

let tool = TOOLS[0];
let using = false;
let won = false;
let seconds = 0;
let particleDebt = 0;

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

function emitParticles(dt, hit) {
  particleDebt += dt * (tool.id === 'washer' ? 170 : 45);
  const color = PARTICLE_COLORS[tool.id];
  const jitter = (amount) => new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * amount);

  for (; particleDebt >= 1; particleDebt--) {
    if (tool.id === 'washer') {
      const from = camera.localToWorld(NOZZLE.clone());
      const to = hit?.point ?? raycaster.ray.at(tool.range, new THREE.Vector3());
      const speed = 22;
      const path = to.clone().sub(from).add(jitter(tool.radius * 0.8));
      particles.emit(from, path.clone().setLength(speed), color, path.length() / speed, false);
    }
    if (hit) {
      const bounce = hit.face.normal.clone().multiplyScalar(0.8 + Math.random()).add(jitter(1.2));
      particles.emit(hit.point.clone().add(jitter(0.3)), bounce, color, 0.35);
    }
  }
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
  if (using) emitParticles(dt, hit);

  trash.aim(raycaster.ray, hit);
  hud.setTarget(target, tool);
  hud.setPrompt(trash.prompt);
  showProgress();
  if (stainsLeft() === 0 && trash.carry.left === 0) win();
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
  if (playing() && !won) {
    seconds += dt;
    player.update(dt);
    camera.updateMatrixWorld();
    trash.update(dt);
    clean(dt);
    handheld.update(dt, { using, walking: player.walking });
    heldBag.update(dt, trash.carry.held.length);
  }
  particles.update(dt);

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
if (import.meta.env.DEV) window.game = { camera, player, stains, trash, solids, renderer };

import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/700.css';
import './style.css';
import * as THREE from 'three';
import { createAudio } from './audio.js';
import { Handheld } from './handheld.js';
import { createHud } from './hud.js';
import { Particles } from './particles.js';
import { Player } from './player.js';
import { createStains } from './stains.js';
import { cleaningSpeed, TOOLS } from './tools.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
// Nothing that casts a shadow moves, so the shadows are drawn once.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const { scene, boxes, solids } = createWorld();
const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 120);
const stains = createStains(scene);
const player = new Player(camera, canvas, boxes);
const particles = new Particles(scene);
const handheld = new Handheld();
const hud = createHud();
const audio = createAudio();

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
  player.respawn();
  selectTool(TOOLS[0]);
  hud.setProgress(stainsLeft(), stains.length);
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

  const left = stainsLeft();
  hud.setTarget(target, tool);
  hud.setProgress(left, stains.length);
  if (left === 0) win();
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
    clean(dt);
    handheld.update(dt, { using, walking: player.walking });
  }
  particles.update(dt);
  audio.setToolInUse(using ? tool.id : null);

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
player.controls.addEventListener('lock', () => {
  hud.showPlaying(true);
  audio.setPlaying(true);
});
player.controls.addEventListener('unlock', () => {
  using = false;
  player.keys.clear();
  audio.setPlaying(false);
  hud.showOverlay(
    won
      ? { title: 'Level complete', text: `All ${stains.length} stains cleaned in ${formatTime(seconds)}.`, button: 'Play again' }
      : { title: 'Paused', text: `${stainsLeft()} of ${stains.length} stains left.`, button: 'Keep cleaning', controls: true },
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
  if (event.code === 'KeyM' && !event.repeat) audio.toggleMute();
});
addEventListener('resize', resize);

resize();
selectTool(tool);
hud.setProgress(stainsLeft(), stains.length);
hud.showOverlay({
  title: 'Clean-up crew',
  text: `This block has ${stains.length} stains. Get rid of all of them.`,
  button: 'Start cleaning',
  controls: true,
});
renderer.setAnimationLoop(frame);

// Lets a browser test place the player. Left out of the released build.
if (import.meta.env.DEV) window.game = { camera, player, stains, solids, renderer, audio };

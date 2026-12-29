// Shows what cleaning pays: a "+$10" that floats up from the spot, and the player's money.
// Settings: src/config/rewards.js. The sounds that go with it: src/sounds.js.
import * as THREE from 'three';
import { PAID_EVENTS, POP_UP } from '../config/rewards.js';
import { formatMoney } from '../money.js';
import { PopUps } from '../popUps.js';
import './rewards.css';

const GAP = 40; // pixels between the spot and a new pop-up, to keep the crosshair clear
const EDGE = 60; // pixels to stay away from the sides of the window

const clamp = THREE.MathUtils.clamp;

export function createRewards({ camera, events, progress }) {
  const hud = document.getElementById('hud');
  const money = document.createElement('p');
  money.id = 'money';
  money.textContent = formatMoney(progress.money);
  hud.append(money);

  const popUps = new PopUps(POP_UP.seconds);
  const labels = []; // one element for each pop-up on the screen, used again and again
  const point = new THREE.Vector3();

  events.on('money-changed', (change) => {
    money.textContent = formatMoney(change.money);
  });
  for (const name of PAID_EVENTS) events.on(name, ({ pay, at }) => popUps.add(pay, at));
  events.on('job-started', () => popUps.clear());

  function addLabel() {
    const label = document.createElement('p');
    label.className = 'pop-up';
    label.hidden = true;
    hud.append(label);
    labels.push(label);
  }

  function draw(label, { pay, at, age }) {
    point.copy(at).project(camera);
    label.hidden = point.z > 1; // behind the player
    if (label.hidden) return;
    const time = age / POP_UP.seconds;
    const rise = GAP + POP_UP.rise * (1 - (1 - time) ** 2);
    const x = clamp((point.x + 1) / 2 * innerWidth, EDGE, innerWidth - EDGE);
    const y = clamp((1 - point.y) / 2 * innerHeight, GAP + POP_UP.rise + EDGE, innerHeight - EDGE);
    const text = `+${formatMoney(pay)}`;
    if (label.textContent !== text) label.textContent = text;
    label.style.transform = `translate(${x}px, ${y - rise}px) translate(-50%, -50%)`;
    label.style.opacity = Math.min(1, (1 - time) * 3); // fades in the last third
  }

  return {
    update(dt, { playing }) {
      if (!playing) return;
      popUps.update(dt);
      while (labels.length < popUps.items.length) addLabel();
      labels.forEach((label, i) => {
        if (popUps.items[i]) draw(label, popUps.items[i]);
        else if (!label.hidden) label.hidden = true;
      });
    },
  };
}

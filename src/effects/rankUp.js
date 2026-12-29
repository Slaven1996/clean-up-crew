// Says that the company reached a new rank, with a message from a client.
import './rankUp.css';
import { rankFor } from '../game/ranks.js';

const SECONDS = 8; // how long it shows

export function createRankUp({ events, progress }) {
  const element = document.createElement('div');
  element.id = 'rank-up';
  element.role = 'status';
  element.hidden = true;
  const title = document.createElement('strong');
  const text = document.createElement('p');
  element.append(title, text);
  document.getElementById('hud').append(element);

  let { level } = rankFor(progress.earned);
  let left = 0;

  events.on('money-changed', () => {
    const rank = rankFor(progress.earned);
    if (rank.level === level) return;
    level = rank.level;
    title.textContent = `New company rank: ${rank.name}`;
    text.textContent = `${rank.message.from}: “${rank.message.text}”`;
    element.hidden = false;
    left = SECONDS;
  });

  return {
    // The HUD is hidden while the game is paused, so the time only runs while playing.
    update(dt, { playing }) {
      if (!left || !playing) return;
      left = Math.max(0, left - dt);
      if (!left) element.hidden = true;
    },
  };
}

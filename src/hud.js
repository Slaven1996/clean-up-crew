import { ABILITIES } from './abilities/index.js';
import { STAIN_TYPES } from './config/stains.js';
import { TOOLS } from './config/tools.js';
import { bestToolFor, missingUpgrade } from './game/cleaning.js';

const $ = (id) => document.getElementById(id);

// Writes text only when it changes, so an idle HUD costs no layout work.
function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export function createHud() {
  const toolItems = TOOLS.map((tool, i) => {
    const item = document.createElement('li');
    const key = document.createElement('b');
    key.textContent = i + 1;
    item.append(key, tool.name);
    $('tools').append(item);
    return item;
  });

  for (const { control } of ABILITIES) {
    const row = document.createElement('div');
    const key = document.createElement('dt');
    const action = document.createElement('dd');
    key.textContent = control.key;
    action.textContent = control.action;
    row.append(key, action);
    $('look-control').before(row);
  }

  return {
    showPlaying(playing) {
      $('hud').hidden = !playing;
      $('overlay').hidden = playing;
    },
    showOverlay({ title, text, button, controls }) {
      setText($('overlay-title'), title);
      setText($('overlay-text'), text);
      setText($('play'), button);
      $('controls').hidden = !controls;
      this.showPlaying(false);
    },
    setTool(tool) {
      toolItems.forEach((item, i) => item.classList.toggle('active', TOOLS[i].id === tool.id));
    },
    setProgress({ stainsLeft, stainsTotal, left, total }, carry) {
      setText($('stains-left'), String(stainsLeft));
      setText($('stains-label'), stainsLeft === 1 ? 'stain left' : 'stains left');
      setText($('trash-left'), String(left.trash));
      setText($('carrying'), `Carrying ${carry.held.length} of ${carry.limit}`);
      const all = stainsTotal + total.trash;
      $('progress-fill').style.width = `${((all - stainsLeft - left.trash) / all) * 100}%`;
    },
    setPrompt(text) {
      setText($('prompt'), text);
    },
    setTarget(stain, tool, progress) {
      if (!stain) return setText($('target'), '');
      const { name } = STAIN_TYPES[stain.kind];
      const missing = missingUpgrade(stain.kind, progress);
      if (missing) return setText($('target'), `${name}: needs ${missing.name.toLowerCase()}`);
      const percent = Math.floor(stain.mask.progress * 100);
      const best = bestToolFor(stain.kind);
      const hint = best.id === tool.id ? '' : `, ${STAIN_TYPES[stain.kind].needs ? 'only' : 'faster'} with the ${best.name.toLowerCase()} (${TOOLS.indexOf(best) + 1})`;
      setText($('target'), `${name}: ${percent}% clean${hint}`);
    },
  };
}

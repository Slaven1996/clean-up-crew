import { CARRY_LIMIT } from './carry.js';
import { bestToolFor, STAIN_NAMES, TOOLS } from './tools.js';
import { ABILITIES } from './abilities/index.js';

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
      toolItems.forEach((item, i) => item.classList.toggle('active', TOOLS[i] === tool));
    },
    setProgress(left, total, trash) {
      setText($('stains-left'), String(left));
      setText($('stains-label'), left === 1 ? 'stain left' : 'stains left');
      setText($('trash-left'), String(trash.left));
      setText($('carrying'), `Carrying ${trash.held.length} of ${CARRY_LIMIT}`);
      const all = total + trash.total;
      $('progress-fill').style.width = `${((all - left - trash.left) / all) * 100}%`;
    },
    setPrompt(text) {
      setText($('prompt'), text);
    },
    setTarget(stain, tool) {
      if (!stain) return setText($('target'), '');
      const percent = Math.floor(stain.mask.progress * 100);
      const best = bestToolFor(stain.kind);
      const hint = best === tool ? '' : `, faster with the ${best.name.toLowerCase()} (${TOOLS.indexOf(best) + 1})`;
      setText($('target'), `${STAIN_NAMES[stain.kind]}: ${percent}% clean${hint}`);
    },
  };
}

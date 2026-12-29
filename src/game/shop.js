// What the shop says about an upgrade. It reads everything from src/config/, so new
// upgrades and prices need no change here or in the screen.
import { STAIN_TYPES } from '../config/stains.js';
import { STATS } from '../config/tools.js';

// Whether some kind of stain can't be cleaned without this upgrade.
export const isForToughStains = ({ id }) =>
  Object.values(STAIN_TYPES).some(({ needs }) => needs === id);

// `game` is the one in game.js. Returns:
//   itemName    the tool or bag it improves
//   level       how many steps the player owns
//   price       of the next step, or null when the player owns them all
//   canBuy      whether there is a next step and the player can afford it
//   now, next   the number it changes, as text. Null when there is none
//   neededHere  whether the current job has stains that wait for it
export function shopOffer(upgrade, { progress, kit, job }) {
  const { id, item: itemId, changes } = upgrade;
  const item = [...kit.tools, kit.bag].find((candidate) => candidate.id === itemId);
  const step = progress.nextStep(upgrade);
  const level = progress.level(id);
  return {
    itemName: item.name,
    level,
    price: step?.price ?? null,
    canBuy: progress.canBuy(upgrade),
    now: changes ? STATS[changes](item[changes]) : null,
    next: changes && step ? STATS[changes](step.value) : null,
    neededHere: !level && job.mess.stains.some(({ kind }) => STAIN_TYPES[kind].needs === id),
  };
}

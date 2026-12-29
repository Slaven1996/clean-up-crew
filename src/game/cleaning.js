// The rules for which tool cleans what, how fast, and what it pays.
import { PAY } from '../config/pay.js';
import { STAIN_TYPES } from '../config/stains.js';
import { BAG, OFF_JOB_SPEED, TOOLS } from '../config/tools.js';
import { UPGRADES } from '../config/upgrades.js';

export const isTough = (kind) => Boolean(STAIN_TYPES[kind].needs);

export const payFor = (kind) =>
  STAIN_TYPES[kind].pays ?? (isTough(kind) ? PAY.toughStain : PAY.ordinaryStain);

export const bestToolFor = (kind) => TOOLS.find(({ id }) => id === STAIN_TYPES[kind].tool);

// The upgrade the player still has to buy for this kind of stain, or null.
export function missingUpgrade(kind, progress) {
  const { needs } = STAIN_TYPES[kind];
  return needs && !progress.level(needs) ? UPGRADES.find(({ id }) => id === needs) : null;
}

// How much of a stain a tool removes per second. A tough stain only gives way to the
// upgraded tool that was made for it.
export function cleaningSpeed(tool, kind, progress) {
  const best = tool.id === STAIN_TYPES[kind].tool;
  if (isTough(kind)) return best && !missingUpgrade(kind, progress) ? tool.speed : 0;
  return tool.speed * (best ? 1 : OFF_JOB_SPEED);
}

function withUpgrades(item, progress) {
  const upgraded = { ...item };
  for (const upgrade of UPGRADES) {
    const level = progress.level(upgrade.id);
    if (upgrade.item === item.id && upgrade.changes && level) {
      upgraded[upgrade.changes] = upgrade.steps[level - 1].value;
    }
  }
  return upgraded;
}

// The tools and the bag with everything the player bought.
export const createKit = (progress) => ({
  tools: TOOLS.map((tool) => withUpgrades(tool, progress)),
  bag: withUpgrades(BAG, progress),
});

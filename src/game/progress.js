// What the player keeps between jobs and visits: money, upgrades and stars. It is saved in
// the browser after every change.
import { STARS } from '../config/stars.js';
import { UPGRADES } from '../config/upgrades.js';

const KEY = 'clean-up-crew';
const VERSION = 1; // raise it when old saves need converting, and convert them in read()

const amount = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

// Saved data can be missing, damaged or edited by hand, so nothing in it is trusted.
function read(storage) {
  let saved = null;
  try {
    saved = JSON.parse(storage?.getItem(KEY));
  } catch {
    // Storage is blocked or the data is damaged: start fresh.
  }
  const upgrades = {};
  for (const { id, steps } of UPGRADES) {
    const level = Math.min(steps.length, amount(saved?.upgrades?.[id]));
    if (level) upgrades[id] = level;
  }
  const stars = {};
  for (const [place, ids] of Object.entries(saved?.stars ?? {})) {
    if (Array.isArray(ids)) stars[place] = STARS.map(({ id }) => id).filter((id) => ids.includes(id));
  }
  return {
    version: VERSION,
    money: amount(saved?.money),
    earned: Math.max(amount(saved?.earned), amount(saved?.money)),
    upgrades,
    stars,
    place: typeof saved?.place === 'string' ? saved.place : null,
  };
}

export class Progress {
  constructor(events, storage) {
    this.events = events;
    this.storage = storage;
    this.data = read(storage);
  }

  get money() {
    return this.data.money;
  }

  // All the money ever earned. The company's rank depends on it.
  get earned() {
    return this.data.earned;
  }

  // The place the player was last in.
  get place() {
    return this.data.place;
  }

  get totalStars() {
    return Object.values(this.data.stars).reduce((sum, ids) => sum + ids.length, 0);
  }

  // The ids of the stars earned in one place.
  starsIn(placeId) {
    return this.data.stars[placeId] ?? [];
  }

  // How many steps of an upgrade the player owns.
  level(upgradeId) {
    return this.data.upgrades[upgradeId] ?? 0;
  }

  earn(pay) {
    this.data.money += pay;
    this.data.earned += pay;
    this.save();
    this.events.emit('money-changed', { money: this.money });
  }

  // The next step of an upgrade, or null when the player has them all.
  nextStep(upgrade) {
    return upgrade.steps[this.level(upgrade.id)] ?? null;
  }

  canBuy(upgrade) {
    const step = this.nextStep(upgrade);
    return step !== null && step.price <= this.money;
  }

  // Returns false, and changes nothing, if the player can't afford it or has every step.
  buy(upgrade) {
    if (!this.canBuy(upgrade)) return false;
    this.data.money -= this.nextStep(upgrade).price;
    this.data.upgrades[upgrade.id] = this.level(upgrade.id) + 1;
    this.save();
    this.events.emit('money-changed', { money: this.money });
    this.events.emit('upgrade-bought', { upgrade, level: this.level(upgrade.id) });
    return true;
  }

  awardStar(place, star) {
    if (this.starsIn(place.id).includes(star.id)) return;
    this.data.stars[place.id] = [...this.starsIn(place.id), star.id];
    this.save();
    this.events.emit('star-earned', { place, star });
  }

  visit(place) {
    this.data.place = place.id;
    this.save();
  }

  save() {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Storage is full or blocked. The game goes on, but won't remember this.
    }
  }
}

// The numbers here come from src/config/, so changing a price breaks nothing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STAIN_TYPES } from '../src/config/stains.js';
import { UPGRADES } from '../src/config/upgrades.js';
import { createKit } from '../src/game/cleaning.js';
import { Events } from '../src/game/events.js';
import { Progress } from '../src/game/progress.js';
import { isForToughStains, shopOffer } from '../src/game/shop.js';

// The parts of Game that the shop uses.
function createGame(kinds = []) {
  const progress = new Progress(new Events(), null);
  return {
    progress,
    get kit() { return createKit(progress); },
    job: { mess: { stains: kinds.map((kind) => ({ kind })) } },
  };
}

test('every upgrade can be bought step by step until the player owns it', () => {
  for (const upgrade of UPGRADES) {
    const game = createGame();
    upgrade.steps.forEach(({ price }, level) => {
      const offer = shopOffer(upgrade, game);
      assert.ok(offer.itemName, upgrade.id);
      assert.equal(offer.level, level);
      assert.equal(offer.price, price);
      assert.equal(offer.canBuy, false);
      game.progress.earn(price);
      assert.equal(shopOffer(upgrade, game).canBuy, true);
      assert.ok(game.progress.buy(upgrade));
      if (upgrade.changes) assert.equal(shopOffer(upgrade, game).now, offer.next);
    });
    const { price, canBuy, next } = shopOffer(upgrade, game);
    assert.deepEqual({ price, canBuy, next }, { price: null, canBuy: false, next: null });
  }
});

test('the shop points out what the current job needs until it is bought', () => {
  for (const [kind, { needs }] of Object.entries(STAIN_TYPES)) {
    if (!needs) continue;
    const upgrade = UPGRADES.find(({ id }) => id === needs);
    assert.ok(isForToughStains(upgrade));
    assert.equal(shopOffer(upgrade, createGame()).neededHere, false);
    const game = createGame([kind]);
    assert.equal(shopOffer(upgrade, game).neededHere, true);
    game.progress.earn(upgrade.steps[0].price);
    game.progress.buy(upgrade);
    assert.equal(shopOffer(upgrade, game).neededHere, false);
  }
});

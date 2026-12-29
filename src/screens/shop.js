// The shop. It sells what is in src/config/upgrades.js, so to add an upgrade or change a
// price, edit that file and not this one.
import './shop.css';
import { UPGRADES } from '../config/upgrades.js';
import { isForToughStains, shopOffer } from '../game/shop.js';

const SECTIONS = [
  { title: 'For tough stains', sells: isForToughStains },
  { title: 'For faster cleaning', sells: (upgrade) => !isForToughStains(upgrade) },
];

const dollars = (amount) => `$${amount.toLocaleString('en-US')}`;

function create(tag, className = '', ...content) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...content);
  return element;
}

// One upgrade. Its `refresh` changes the row in place, so a keyboard user keeps their spot.
function createRow(upgrade, game, onBought) {
  const needed = create('span', 'shop-needed', 'Needed here');
  const change = create('span', 'shop-change');
  const steps = create('span', 'shop-steps', ...upgrade.steps.map(() => create('i')));
  const itemName = create('span', 'shop-item');
  const buy = create('button', 'shop-buy');
  buy.type = 'button';
  buy.addEventListener('click', () => {
    if (game.progress.buy(upgrade)) onBought();
  });
  steps.hidden = upgrade.steps.length === 1;
  steps.setAttribute('role', 'img');

  const element = create('li', '',
    create('div', '',
      create('h3', '', upgrade.name, needed),
      create('p', '', itemName, upgrade.about, ' ', change)),
    create('div', 'shop-side', steps, buy));

  function refresh() {
    const offer = shopOffer(upgrade, game);
    const owned = offer.price === null;
    element.classList.toggle('owned', owned);
    needed.hidden = !offer.neededHere;
    itemName.textContent = offer.itemName;
    change.hidden = !offer.now;
    change.textContent = offer.next ? `${offer.now} → ${offer.next}` : offer.now;
    steps.setAttribute('aria-label', `${offer.level} of ${upgrade.steps.length} steps bought`);
    [...steps.children].forEach((step, i) => step.classList.toggle('bought', i < offer.level));
    buy.disabled = !offer.canBuy;
    buy.textContent = owned ? 'Owned' : `Buy ${dollars(offer.price)}`;
    buy.setAttribute('aria-label', `${upgrade.name}: ${buy.textContent}`);
  }
  return { element, refresh };
}

export function createShop({ game }) {
  const money = create('strong');
  const element = create('section', 'shop', create('p', 'shop-money', 'You have ', money));
  const rows = [];

  function refresh() {
    money.textContent = dollars(game.progress.money);
    for (const row of rows) row.refresh();
  }

  for (const { title, sells } of SECTIONS) {
    const list = UPGRADES.filter(sells).map((upgrade) => createRow(upgrade, game, refresh));
    if (!list.length) continue;
    rows.push(...list);
    element.append(create('h2', '', title), create('ul', '', ...list.map((row) => row.element)));
  }
  return { label: 'Shop', element, refresh };
}

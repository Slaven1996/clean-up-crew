// The player's company: its rank, how far the next one is, and what a client says.
import './company.css';
import { rankFor } from '../game/ranks.js';
import { stainsAt } from '../jobs/random.js';

const dollars = (amount) => `$${amount.toLocaleString('en-US')}`;

export function createCompany({ game: { progress } }) {
  const element = document.createElement('section');
  element.className = 'company';
  element.innerHTML = `
    <p class="company-level"></p>
    <h2></h2>
    <progress aria-label="Way to the next rank"></progress>
    <p class="company-next"></p>
    <p class="company-jobs"></p>
    <blockquote><p></p><footer></footer></blockquote>`;
  const write = (selector, text) => {
    element.querySelector(selector).textContent = text;
  };

  return {
    label: 'Company',
    element,
    refresh() {
      const { earned } = progress;
      const { level, name, message, since, next } = rankFor(earned);
      const stains = stainsAt(level);
      const more = stainsAt(level + 1) - stains;
      write('.company-level', `Company rank ${level}`);
      write('h2', name);
      Object.assign(element.querySelector('progress'), { max: next - since, value: earned - since });
      write('.company-next', `${dollars(earned)} earned so far. ${dollars(next - earned)} more makes you “${rankFor(next).name}”. Spending money never lowers your rank.`);
      write('.company-jobs', `Random jobs have up to ${stains} stains${more ? `, and ${more} more at the next rank` : ''}. A place offers them once you have all of its stars.`);
      write('blockquote p', message.text);
      write('blockquote footer', message.from);
    },
  };
}

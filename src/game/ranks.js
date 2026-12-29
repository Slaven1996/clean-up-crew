import { NEXT_RANK_EVERY, RANKS } from '../config/ranks.js';

// The company's rank for all the money ever earned: its `level`, counted from 1, its `name`
// and how much must be `earned` for the `next` one.
export function rankFor(earned) {
  const reached = RANKS.filter((rank) => rank.earned <= earned).length;
  if (reached < RANKS.length) {
    return { level: reached, name: RANKS[reached - 1].name, next: RANKS[reached].earned };
  }
  const { name, earned: last } = RANKS.at(-1);
  const extra = Math.floor((earned - last) / NEXT_RANK_EVERY);
  return {
    level: reached + extra,
    name: extra ? `${name} ${extra + 1}` : name,
    next: last + (extra + 1) * NEXT_RANK_EVERY,
  };
}

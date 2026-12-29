import { LATER_MESSAGES, NEXT_RANK_EVERY, RANKS } from '../config/ranks.js';

// The company's rank for all the money ever earned: its `level`, counted from 1, its `name`,
// the `message` from a client, and how much must be earned for it (`since`) and for the
// `next` one.
export function rankFor(earned) {
  const reached = RANKS.filter((rank) => rank.earned <= earned).length;
  const { name, message, earned: since } = RANKS[reached - 1];
  if (reached < RANKS.length) return { level: reached, name, message, since, next: RANKS[reached].earned };
  const extra = Math.floor((earned - since) / NEXT_RANK_EVERY);
  return {
    level: reached + extra,
    name: extra ? `${name} ${extra + 1}` : name,
    message: extra ? LATER_MESSAGES[(extra - 1) % LATER_MESSAGES.length] : message,
    since: since + extra * NEXT_RANK_EVERY,
    next: since + (extra + 1) * NEXT_RANK_EVERY,
  };
}

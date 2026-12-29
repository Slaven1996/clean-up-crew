// How the player's company grows. `earned` is all the money ever earned, in dollars, so
// spending never lowers a rank. To add a rank, add a line.
export const RANKS = [
  { earned: 0, name: 'One-person crew' },
  { earned: 500, name: 'Local cleaners' },
  { earned: 1500, name: 'Neighborhood company' },
  { earned: 4000, name: 'City contractor' },
  { earned: 10000, name: 'Official city crew' },
];

// After the last rank, a numbered one comes every time this much more is earned.
export const NEXT_RANK_EVERY = 5000;

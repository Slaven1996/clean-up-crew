// How much there is to clean in a random job. A place never gets more than it has spots for.
export const RANDOM_JOB = {
  stains: 12, // at the first company rank
  stainsPerRank: 2, // more for each rank after it
  mostStains: 30, // each stain takes time to draw, so measure with `npm run bench -- --job=random` before raising it
  trash: 18, // pieces
  toughShare: 0.25, // how many stains are tough ones, from 0 to 1, once the player can clean those
};

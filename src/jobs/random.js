// A new mess every time, in a place where the player has every star. It grows with the
// company's rank, and has every kind of stain that the player can clean by now.
import { RANDOM_JOB } from '../config/jobs.js';
import { STAIN_TYPES } from '../config/stains.js';
import { missingUpgrade } from '../game/cleaning.js';
import { rankFor } from '../game/ranks.js';
import { starsAt } from '../game/stars.js';
import { randomMess } from './randomMess.js';

// How many stains a random job has at a rank's `level`.
export const stainsAt = (level) =>
  Math.min(RANDOM_JOB.mostStains, RANDOM_JOB.stains + (level - 1) * RANDOM_JOB.stainsPerRank);

export const random = {
  id: 'random',
  name: 'Random job',
  givesStars: false,
  isOpen: (place, progress) =>
    starsAt(place).every(({ id }) => progress.starsIn(place.id).includes(id)),
  createMess: (place, progress) => randomMess(place, {
    kinds: Object.keys(STAIN_TYPES).filter((kind) => !missingUpgrade(kind, progress)),
    stains: stainsAt(rankFor(progress.earned).level),
    toughShare: RANDOM_JOB.toughShare,
    trash: RANDOM_JOB.trash,
  }),
};

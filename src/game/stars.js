import { STARS } from '../config/stars.js';
import { Job } from './job.js';

// The stars a place can give. One without tough stains, for example, has no star for them.
export function starsAt(place) {
  const { total } = new Job({ place, mess: place });
  const left = Object.fromEntries(Object.keys(total).map((group) => [group, 0]));
  return STARS.filter((star) => star.earned({ total, left }));
}

// How many more stars the player needs before a place opens.
export const starsMissing = (place, progress) => Math.max(0, place.starsToOpen - progress.totalStars);

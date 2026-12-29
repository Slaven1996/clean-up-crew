// What the start, pause and end screens say about the job and what to do next.
import { starsMissing } from './game/stars.js';

export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const stains = (n) => n && count(n, 'stain');
const trash = (n) => n && count(n, 'piece of trash', 'pieces of trash');
const list = (...parts) => parts.filter(Boolean).join(' and ');

// Points to an open place without any stars yet, or else to the next one to open.
function whatNext({ places, job, progress }) {
  const missing = (place) => starsMissing(place, progress);
  const fresh = places.find((place) =>
    place !== job.place && !missing(place) && !progress.starsIn(place.id).length);
  if (fresh) return `${fresh.name} is open. Pick it on the city map.`;
  const closed = places.find(missing);
  return closed ? `${count(missing(closed), 'more star')} will open ${closed.name}.` : '';
}

// Whether the player has cleaned anything in this job yet.
export const isUntouched = ({ left, total }) => Object.keys(total).every((group) => left[group] === total[group]);

export function overlayFor(game) {
  const { job } = game;
  const { place, stainsLeft, stainsTotal, left, total } = job;
  const say = (...sentences) => sentences.filter(Boolean).join(' ');
  if (job.finished) {
    return {
      title: `${place.name} is clean`,
      text: say(`You got rid of ${list(stains(stainsTotal), trash(total.trash))}.`, whatNext(game)),
      button: 'Clean it again',
    };
  }
  if (isUntouched(job)) {
    return {
      title: 'Clean-up crew',
      text: say(`${place.name}: ${place.about}`, `It has ${list(stains(stainsTotal), trash(total.trash))}. Take all the time you like.`),
      button: 'Start cleaning',
      controls: true,
    };
  }
  return {
    title: 'Paused',
    text: say(`${place.name} still has ${list(stains(stainsLeft), trash(left.trash))}.`, whatNext(game)),
    button: 'Keep cleaning',
    controls: true,
  };
}

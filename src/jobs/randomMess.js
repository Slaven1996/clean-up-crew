// Makes a mess for any job type that wants a new one every time.
import { STAIN_TYPES } from '../config/stains.js';
import { isTough } from '../game/cleaning.js';

const pick = (list, random) => list[Math.floor(random() * list.length)];

// Takes `count` different things from a list, or all of them if there are fewer.
function take(list, count, random) {
  const rest = [...list];
  const taken = [];
  while (rest.length && taken.length < count) {
    taken.push(...rest.splice(Math.floor(random() * rest.length), 1));
  }
  return taken;
}

// Returns { stains, litter } in random spots of a place, for createMess in index.js.
//   kinds       the kinds of stains to use, from stains.js
//   stains      how many stains
//   toughShare  how many of them are tough, from 0 to 1. A surface that `kinds` has only
//               tough stains for, or none, gets what there is.
//   trash       how many pieces of trash
export function randomMess(place, { kinds, stains, toughShare, trash }, random = Math.random) {
  const { wall = [], ground = [], litter = [] } = place.extraSpots ?? {};
  const kindsFor = ({ facing }) => {
    const surface = facing[1] ? 'ground' : 'wall';
    return kinds.filter((kind) => STAIN_TYPES[kind].surface === surface);
  };
  const pickKind = (spot) => {
    const possible = kindsFor(spot);
    const tough = random() < toughShare;
    const wanted = possible.filter((kind) => isTough(kind) === tough);
    return pick(wanted.length ? wanted : possible, random);
  };

  const stainSpots = [...place.stains, ...wall, ...ground].filter((spot) => kindsFor(spot).length);
  const litterSpots = [...place.litter.map(([, ...where]) => where), ...litter];
  const litterKinds = [...new Set(place.litter.map(([kind]) => kind))];
  return {
    stains: take(stainSpots, stains, random)
      .map((spot) => ({ kind: pickKind(spot), at: spot.at, facing: spot.facing, size: spot.size })),
    litter: litterKinds.length
      ? take(litterSpots, trash, random).map((where) => [pick(litterKinds, random), ...where])
      : [],
  };
}

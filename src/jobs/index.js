// The kinds of jobs a place can offer. To add one, create a file for it in this folder and
// list it here.
//
// A job type has these members:
//   id, name
//   givesStars                    whether cleaning counts toward the place's stars
//   isOpen(place, progress)       whether the place offers it yet
//   createMess(place, progress)   returns { stains, litter }, in the same form as a place's.
//                                 For a new mess every time, use randomMess.js.
import { firstClean } from './firstClean.js';
import { random } from './random.js';

export const JOB_TYPES = [
  firstClean,
  random,
];

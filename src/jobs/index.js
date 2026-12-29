// The kinds of jobs a place can offer. To add one, create a file for it in this folder and
// list it here.
//
// A job type has these members:
//   id, name
//   givesStars                    whether cleaning counts toward the place's stars
//   isOpen(place, progress)       whether the place offers it yet
//   createMess(place, progress)   returns { stains, litter }, in the same form as a place's
import { firstClean } from './firstClean.js';

export const JOB_TYPES = [
  firstClean,
];

// One visit to a place: counts what is left, pays for what is cleaned and gives the stars.
import { PAY } from '../config/pay.js';
import { STARS } from '../config/stars.js';
import { isTough, payFor } from './cleaning.js';

const groupOf = (kind) => (isTough(kind) ? 'tough' : 'ordinary');

export class Job {
  // `mess` is { stains, litter }, as in src/places/ and src/jobs/.
  constructor({ place, type, mess, progress, events }) {
    Object.assign(this, { place, type, mess, progress, events });
    this.total = { ordinary: 0, tough: 0, trash: mess.litter.length };
    for (const { kind } of mess.stains) this.total[groupOf(kind)]++;
    this.left = { ...this.total };
  }

  get stainsLeft() {
    return this.left.ordinary + this.left.tough;
  }

  get stainsTotal() {
    return this.total.ordinary + this.total.tough;
  }

  get finished() {
    return this.stainsLeft === 0 && this.left.trash === 0;
  }

  stainCleaned(kind, at) {
    this.gone(groupOf(kind), 'stain-cleaned', { kind, pay: payFor(kind), at });
  }

  trashBinned(kind, at) {
    this.gone('trash', 'trash-binned', { kind, pay: PAY.trash, at });
  }

  gone(group, event, detail) {
    this.left[group]--;
    this.progress.earn(detail.pay);
    this.events.emit(event, detail);
    if (this.type.givesStars) {
      for (const star of STARS) if (star.earned(this)) this.progress.awardStar(this.place, star);
    }
    if (this.finished) this.events.emit('job-finished', { job: this });
  }
}

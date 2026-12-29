// Which place the player is in, which job they do there and what they own. The screens in
// src/screens/ use this to start jobs and buy things.
import { JOB_TYPES } from '../jobs/index.js';
import { PLACES } from '../places/index.js';
import { createKit } from './cleaning.js';
import { Events } from './events.js';
import { Job } from './job.js';
import { Progress } from './progress.js';

export class Game {
  // `world` builds places and `player` walks in them. `storage` is the browser's, or null.
  constructor({ world, player, storage }) {
    this.world = world;
    this.player = player;
    this.events = new Events();
    this.progress = new Progress(this.events, storage);
    this.kit = createKit(this.progress); // the tools and the bag, with their upgrades
    this.places = PLACES;
    this.jobTypes = JOB_TYPES;
    this.job = null;
    this.events.on('upgrade-bought', () => {
      this.kit = createKit(this.progress);
      if (this.world.trash) this.world.trash.carry.limit = this.kit.bag.limit;
    });
  }

  isOpen(place) {
    return this.progress.totalStars >= place.starsToOpen;
  }

  // The jobs that a place offers now.
  jobsAt(place) {
    return this.jobTypes.filter((type) => type.isOpen(place, this.progress));
  }

  // Where the player was last time, or the first place.
  startPlace() {
    return PLACES.find((place) => place.id === this.progress.place && this.isOpen(place)) ?? PLACES[0];
  }

  // Goes to a place and puts its mess there. Calling it again starts the job over.
  start(place, type = this.jobsAt(place)[0]) {
    const { progress, events, world } = this;
    const mess = type.createMess(place, progress);
    const job = new Job({ place, type, mess, progress, events });
    this.job = job;
    world.build(place);
    world.dirty(mess, {
      limit: this.kit.bag.limit,
      onBinned: ({ kind }, at) => job.trashBinned(kind, at),
    });
    this.player.boxes = world.boxes;
    this.player.respawn(place.spawn);
    progress.visit(place);
    events.emit('job-started', { job });
  }
}

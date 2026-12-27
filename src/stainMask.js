// How much dirt is left on one stain, as a small grid of cells. `coverage` is how
// thick the stain is in each cell (0 to 255), so empty corners don't count.
export const CLEAN_ENOUGH = 0.88;

export class StainMask {
  constructor(size, coverage) {
    this.size = size;
    this.coverage = coverage;
    this.total = coverage.reduce((sum, value) => sum + value, 0);
    this.remaining = new Float32Array(size * size);
    this.reset();
  }

  reset() {
    this.remaining.fill(1);
  }

  get progress() {
    let left = 0;
    for (let i = 0; i < this.remaining.length; i++) left += this.remaining[i] * this.coverage[i];
    return 1 - left / this.total;
  }

  // Scrubs a circle. u, v and radius are fractions of the stain's width, and the
  // circle may hang over the edge. The middle of the brush cleans fastest.
  scrub(u, v, radius, amount) {
    let changed = false;
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const i = row * this.size + col;
        if (this.remaining[i] === 0) continue;
        const distance = Math.hypot((col + 0.5) / this.size - u, (row + 0.5) / this.size - v);
        if (distance >= radius) continue;
        const strength = Math.min(1, 2 * (1 - distance / radius));
        this.remaining[i] = Math.max(0, this.remaining[i] - amount * strength);
        changed = true;
      }
    }
    return changed;
  }
}

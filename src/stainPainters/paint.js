// Small helpers for painting stains.
export const NOTHING = [0, [0, 0, 0]]; // what a painter returns where there is no stain

export const clamp = (value) => Math.min(1, Math.max(0, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const smoothstep = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
export const mixColor = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

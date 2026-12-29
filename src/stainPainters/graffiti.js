import { mixColor, NOTHING, smoothstep } from './paint.js';

// What people spray, and in which colors: the outline, then the top and the bottom of the
// letters. Every graffiti stain picks one of each. A word needs its letters in LETTERS.
const WORDS = ['ZAP', 'YO', 'WOW', 'OOPS', 'HEY'];
const COLORS = [
  [[28, 22, 58], [255, 214, 64], [244, 84, 134]],
  [[22, 24, 30], [96, 230, 222], [58, 98, 224]],
  [[74, 16, 82], [255, 255, 255], [236, 92, 214]],
  [[20, 52, 42], [226, 244, 82], [48, 186, 98]],
];

// The strokes of each letter, as corners in a box from 0 to 1 with y up.
const LETTERS = {
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.25, 0.36], [0.75, 0.36]]],
  E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  O: [[[0.5, 1], [0.08, 0.8], [0, 0.4], [0.3, 0], [0.7, 0], [1, 0.4], [0.92, 0.8], [0.5, 1]]],
  P: [[[0, 0], [0, 1], [0.8, 1], [1, 0.75], [0.8, 0.45], [0, 0.45]]],
  S: [[[1, 0.9], [0.5, 1], [0.05, 0.78], [0.5, 0.52], [0.95, 0.25], [0.5, 0], [0, 0.1]]],
  W: [[[-0.15, 1], [0.2, 0], [0.5, 0.75], [0.8, 0], [1.15, 1]]],
  Y: [[[0, 1], [0.5, 0.45], [1, 1]], [[0.5, 0.45], [0.5, 0]]],
  Z: [[[0, 1], [1, 1], [0, 0], [1, 0]]],
};

const MIST = 0.16; // how thick the paint is that missed the letters

const pick = (random, list) => list[Math.floor(random() * list.length)];

function distanceToLine(x, y, [ax, ay, bx, by]) {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

// Places the letters next to each other, each a little crooked, as lines [ax, ay, bx, by].
function layOut(word, random, space) {
  return [...word].map((letter, i) => {
    const width = space * 0.56;
    const height = Math.min(0.42, space * 1.5) * (0.88 + random() * 0.24);
    const middle = 0.5 + (i - (word.length - 1) / 2) * space;
    const lift = 0.54 + (random() - 0.5) * 0.07;
    const turn = (random() - 0.5) * 0.35;
    const place = ([px, py]) => {
      const [x, y] = [(px - 0.5) * width, (py - 0.5) * height];
      return [middle + x * Math.cos(turn) - y * Math.sin(turn), lift + x * Math.sin(turn) + y * Math.cos(turn)];
    };
    return LETTERS[letter].flatMap((stroke) =>
      stroke.slice(1).map((corner, j) => [...place(stroke[j]), ...place(corner)]));
  });
}

// Fat spray-painted letters with an outline, a shine, drips and a mist of paint around them.
export default {
  light: [0, 1],
  relief: 0.25,
  create(random, sample) {
    const word = pick(random, WORDS);
    const [outline, top, bottom] = pick(random, COLORS);
    const space = Math.min(0.29, 0.8 / word.length);
    const fat = space * 0.17;
    const border = fat + 0.016;
    const letters = layOut(word, random, space);
    const drips = letters.flatMap((lines) => [0, 1].map(() => {
      const [ax, ay, bx, by] = pick(random, lines);
      const low = ay < by ? [ax, ay] : [bx, by];
      return { x: low[0] + (random() - 0.5) * fat, from: low[1], to: Math.max(0.08, low[1] - fat - 0.03 - random() * 0.17) };
    }));

    return (u, v) => {
      const rough = (sample(0, u, v, 4) - 0.5) * 0.006;
      let nearest = Infinity;
      for (const lines of letters) {
        let distance = Infinity;
        for (const line of lines) distance = Math.min(distance, distanceToLine(u, v, line));
        distance += rough;
        nearest = Math.min(nearest, distance);
        if (distance >= border) continue;
        // The first letter that covers this point lies on top of the next ones.
        let color = mixColor(bottom, top, smoothstep(0.38, 0.68, v + (sample(1, u, v) - 0.5) * 0.1));
        let shine = Infinity;
        for (const line of lines) shine = Math.min(shine, distanceToLine(u + fat * 0.4, v - fat * 0.45, line));
        color = mixColor([255, 255, 255], color, smoothstep(0.003, 0.007, shine + smoothstep(0.65, 0.4, sample(2, u, v)) * 0.01));
        color = mixColor(color, outline, smoothstep(fat - 0.003, fat + 0.003, distance));
        return [Math.max(MIST, (0.55 + sample(3, u, v, 2) * 0.3) * smoothstep(border, border - 0.004, distance)), color];
      }

      for (const { x, from, to } of drips) {
        const half = 0.004 + 0.004 * smoothstep(to + 0.03, to, v);
        if (v < from && v > to && Math.abs(u - x) < half) return [0.6, outline];
      }
      const mist = (1 - smoothstep(0, 0.09, nearest - border)) * MIST;
      return mist > 0 ? [mist * (0.4 + sample(3, u, v, 4)), outline] : NOTHING;
    };
  },
};

import { between, FULL } from "./paint-shapes.ts";

/**
 * The patterns of the moving films on the pond (`water-films-view.ts`): the net of light on the ground, the clouds of the
 * mist, the streaks of a stream, the rows of waves and the stars. Each is a small gray picture that repeats to all
 * sides. It is pure math: no canvas and no three.js.
 */

/** A gray picture that repeats: one byte for each pixel, row by row. */
export type Pattern = { pixels: Uint8Array; wide: number; high: number };

type Random = () => number;

/** Makes a pattern: `at` gives the value (0 to 1) at a place of the picture (u and v from 0 to 1). */
export function patternOf(
  wide: number,
  high: number,
  at: (u: number, v: number) => number,
): Pattern {
  const pixels = new Uint8Array(wide * high);
  for (let row = 0; row < high; row++) {
    for (let column = 0; column < wide; column++) {
      const value = at(column / wide, row / high);
      pixels[row * wide + column] = Math.round(Math.min(Math.max(value, 0), 1) * 255);
    }
  }
  return { pixels, wide, high };
}

const soft = (part: number) => part * part * (3 - 2 * part);

/** Smooth noise (0 to 1) with `across` x `down` cells that repeats at the edges of the picture. */
export function noiseOf(
  random: Random,
  across: number,
  down: number,
): (u: number, v: number) => number {
  const values = Array.from({ length: across * down }, () => random());
  const value = (column: number, row: number) =>
    values[(((row % down) + down) % down) * across + (((column % across) + across) % across)] ?? 0;
  return (u, v) => {
    const x = u * across;
    const y = v * down;
    const column = Math.floor(x);
    const row = Math.floor(y);
    const right = soft(x - column);
    const below = soft(y - row);
    const top = value(column, row) * (1 - right) + value(column + 1, row) * right;
    const bottom = value(column, row + 1) * (1 - right) + value(column + 1, row + 1) * right;
    return top * (1 - below) + bottom * below;
  };
}

/** Noise in several sizes: each next one is twice as fine and half as strong. */
export function cloudsOf(
  random: Random,
  across: number,
  down: number,
  octaves: number,
): (u: number, v: number) => number {
  const layers = Array.from({ length: octaves }, (_, octave) => ({
    noise: noiseOf(random, across * 2 ** octave, down * 2 ** octave),
    part: 0.5 ** octave,
  }));
  const sum = layers.reduce((all, { part }) => all + part, 0);
  return (u, v) => layers.reduce((all, { noise, part }) => all + noise(u, v) * part, 0) / sum;
}

/** Soft clouds: the banks of mist, the clouds in the mirror of the water. */
export function cloudPattern(random: Random): Pattern {
  const clouds = cloudsOf(random, 4, 4, 4);
  // More contrast than the plain noise: clear gaps between the clouds.
  return patternOf(192, 192, (u, v) => (clouds(u, v) - 0.28) / 0.46);
}

/**
 * The net of light that small waves throw on the ground of clear water: bright where two cells of a net meet. The view
 * shows two nets that move over each other, and takes the darker one at each place: thus the light dances.
 */
export function netPattern(random: Random): Pattern {
  const cells = 5;
  const points = Array.from({ length: cells * cells }, () => ({ x: random(), y: random() }));
  const bendX = noiseOf(random, 4, 4);
  const bendY = noiseOf(random, 4, 4);
  return patternOf(224, 224, (u, v) => {
    const x = (u + 0.22 * (bendX(u, v) - 0.5)) * cells;
    const y = (v + 0.22 * (bendY(u, v) - 0.5)) * cells;
    let first = 9;
    let second = 9;
    let third = 9;
    for (let row = Math.floor(y) - 1; row <= Math.floor(y) + 1; row++) {
      for (let column = Math.floor(x) - 1; column <= Math.floor(x) + 1; column++) {
        const index = ((row + 2 * cells) % cells) * cells + ((column + 2 * cells) % cells);
        const point = points[index] ?? { x: 0, y: 0 };
        const far = Math.hypot(column + point.x - x, row + point.y - y);
        if (far < first) {
          third = second;
          second = first;
          first = far;
        } else if (far < second) {
          third = second;
          second = far;
        } else if (far < third) third = far;
      }
    }
    // Lines with a soft glow. Where three cells meet, the line gets weaker: else each knot of the net is a sharp star.
    const edge = second - first;
    const knot = soft(Math.min((third - second) / 0.34, 1));
    return (0.5 * Math.exp(-edge * 11) + 0.42 * Math.exp(-edge * 4)) * (0.5 + 0.5 * knot);
  });
}

/** Long thin streaks along y: fast water. */
export function streakPattern(random: Random): Pattern {
  const fine = cloudsOf(random, 22, 2, 2);
  const wide = noiseOf(random, 6, 3);
  const bend = noiseOf(random, 3, 2);
  return patternOf(256, 192, (u, v) => {
    const across = u + 0.05 * (bend(u, v) - 0.5);
    const ridge = 1 - Math.abs(2 * fine(across, v) - 1);
    return ridge ** 7 * soft(Math.min(Math.max(wide(across, v) * 2.2 - 0.6, 0), 1));
  });
}

/** Rows of waves across the picture: each crest is bent, broken, sharp at its front and soft at its back. */
export function wavePattern(random: Random): Pattern {
  const bend = cloudsOf(random, 3, 3, 3);
  const gaps = cloudsOf(random, 6, 8, 2);
  const rows = 7;
  return patternOf(256, 256, (u, v) => {
    const turn = v * rows + 2.1 * bend(u, v) + 0.12 * Math.sin(FULL * 3 * u);
    const part = turn - Math.floor(turn);
    const crest = part < 0.14 ? soft(part / 0.14) : Math.exp(-(part - 0.14) * 6.5);
    return crest * soft(Math.min(Math.max((gaps(u, v) - 0.36) * 4.2, 0), 1));
  });
}

/** Small stars of different strength. */
export function starPattern(random: Random): Pattern {
  const size = 384;
  const stars = Array.from({ length: 92 }, () => ({
    x: random() * size,
    y: random() * size,
    radius: 0.8 + 1.1 * random() ** 4,
    light: between(random, 0.25, 1),
  }));
  const pixels = new Uint8Array(size * size);
  for (const { x, y, radius, light } of stars) {
    for (let row = Math.floor(y) - 3; row <= y + 3; row++) {
      for (let column = Math.floor(x) - 3; column <= x + 3; column++) {
        const value = light * Math.exp(-(((column - x) ** 2 + (row - y) ** 2) / radius ** 2));
        const index = ((row + size) % size) * size + ((column + size) % size);
        pixels[index] = Math.max(pixels[index] ?? 0, Math.round(value * 255));
      }
    }
  }
  return { pixels, wide: size, high: size };
}

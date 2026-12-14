/**
 * The motions of the screen after a won level: small functions of the time, as the motions of the figures are. The
 * screen has one clock (`use-show-clock.ts`), and each thing asks these functions where it is. No timer, no CSS
 * animation. All lengths are units of the picture: the field is 160 wide and 90 high.
 */

/** A place on the picture. */
export type Point = { x: number; y: number };

/** How far a part of the show is, from 0 (not started) to 1 (done). */
export function phase(time: number, start: number, seconds: number): number {
  return Math.min(Math.max((time - start) / seconds, 0), 1);
}

/** Fast at first, then slow. */
export function easeOut(share: number): number {
  return 1 - (1 - share) ** 3;
}

/** Grows from 0 over its size and settles at 1: a thing that pops up. */
export function pop(share: number): number {
  const back = share - 1;
  return 1 + 3 * back ** 3 + 2 * back ** 2;
}

/**
 * A hit at the moment `start`: 1 at once, then it swings around 0 and fades in about half a second. Before the hit, 0.
 */
export function jolt(time: number, start: number): number {
  const since = time - start;
  return since < 0 ? 0 : Math.exp(-since * 8) * Math.cos(since * 30);
}

/** The `transform` of an SVG group: moved, turned (degrees), and stretched (1 is the normal size). */
export function placed({
  x = 0,
  y = 0,
  turn = 0,
  wide = 1,
  high = 1,
}: {
  x?: number;
  y?: number;
  turn?: number;
  wide?: number;
  high?: number;
}): string {
  return `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(1)}) scale(${wide.toFixed(3)} ${high.toFixed(3)})`;
}

/** The place on a bow from `from` to `to`. `lift` is the height of the bow over the straight line. */
export function onBow(from: Point, to: Point, lift: number, share: number): Point {
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share - 4 * lift * share * (1 - share),
  };
}

/** A number from 0 to 1 that looks random, but it is always the same for the same `index`. */
export function scattered(index: number, salt = 0): number {
  const wave = Math.sin(index * 127.1 + salt * 311.7 + 4.2) * 43758.5453;
  return wave - Math.floor(wave);
}

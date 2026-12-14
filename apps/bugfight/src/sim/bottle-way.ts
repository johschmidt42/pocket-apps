import { FIELD } from "./field.ts";

// A search for a way through things that rush down the field (the bottle run). It looks a little into the future: at each
// moment, a thing closes a piece of the line on which Seven flies, and Seven flies to the side with a limited speed.
// The bot flies along the best way (`bot-bottles.ts`), and a test searches a way through whole courses with it.

/** A thing that comes: its place and its speed now. Nearer than `keep` to its middle, the way is closed. */
export type Hurdle = { x: number; y: number; speedX: number; speedY: number; keep: number };

/** Something worth a detour: it comes down the field with the speed `speed`. */
export type Prize = { x: number; y: number; speed: number; worth: number };

export type WaySearch = {
  /** The place of Seven now. He keeps his height. */
  x: number;
  y: number;
  hurdles: readonly Hurdle[];
  prizes: readonly Prize[];
  /** So far into the future. */
  seconds: number;
  /** He flies to the side with at most this speed. */
  sideSpeed: number;
};

/** The places to the side that the search knows are this far apart. */
const CELL = 15;
const SIDE = FIELD.width / 2 - 34;
const CELLS = Math.floor((2 * SIDE) / CELL) + 1;
/** The search looks at each moment in steps of this time. */
const STEP_SECONDS = 1 / 24;
/** A prize counts for a place this near to it. */
const PRIZE_REACH = 45;
/** The cost of a place that is closed: the bot still takes the way with the fewest hits. */
const CLOSED = 1000;

const xOf = (cell: number) => -SIDE + cell * CELL;
const cellOf = (x: number) =>
  Math.min(Math.max(Math.round((x + SIDE) / CELL), 0), CELLS - 1);

/** The cells that are closed at this time, and the worth of the prizes that pass Seven between this step and the next. */
function costsAt({ y, hurdles, prizes }: WaySearch, seconds: number): Float64Array {
  const costs = new Float64Array(CELLS);
  for (const hurdle of hurdles) {
    const up = hurdle.y + hurdle.speedY * seconds - y;
    if (Math.abs(up) >= hurdle.keep) continue;
    const half = Math.sqrt(hurdle.keep ** 2 - up ** 2);
    const middle = hurdle.x + hurdle.speedX * seconds;
    for (let cell = cellOf(middle - half); cell <= cellOf(middle + half); cell++) {
      if (Math.abs(xOf(cell) - middle) < half) costs[cell] = CLOSED;
    }
  }
  for (const { x, y: high, speed, worth } of prizes) {
    const up = high - speed * seconds - y;
    if (up > 0 || up <= -speed * STEP_SECONDS) continue;
    for (let cell = cellOf(x - PRIZE_REACH); cell <= cellOf(x + PRIZE_REACH); cell++) {
      costs[cell] = (costs[cell] ?? 0) - worth;
    }
  }
  return costs;
}

/**
 * The best way: the places to the side at each step, from the next one on. `hits` is the number of steps in closed
 * places: 0 for a free way.
 */
export function searchWay(search: WaySearch): { way: number[]; hits: number } {
  const steps = Math.round(search.seconds / STEP_SECONDS);
  const reach = Math.max(Math.floor((search.sideSpeed * STEP_SECONDS) / CELL), 1);
  let costs = new Float64Array(CELLS).fill(Infinity);
  costs[cellOf(search.x)] = 0;
  const from: Int16Array[] = [];
  for (let step = 1; step <= steps; step++) {
    const here = costsAt(search, step * STEP_SECONDS);
    const next = new Float64Array(CELLS).fill(Infinity);
    const back = new Int16Array(CELLS);
    for (let cell = 0; cell < CELLS; cell++) {
      let best = Infinity;
      for (let move = -reach; move <= reach; move++) {
        const before = cell + move;
        if (before < 0 || before >= CELLS) continue;
        // A calm flight: each move costs a little, so the way does not tremble.
        const cost = (costs[before] ?? Infinity) + Math.abs(move) * 0.02;
        if (cost >= best) continue;
        best = cost;
        back[cell] = before;
      }
      next[cell] = best + (here[cell] ?? 0);
    }
    from.push(back);
    costs = next;
  }
  let cell = costs.indexOf(Math.min(...costs));
  const cost = costs[cell] ?? 0;
  const way: number[] = [];
  for (const back of from.toReversed()) {
    way.unshift(xOf(cell));
    cell = back[cell] ?? cell;
  }
  return { way, hits: Math.max(Math.round(cost / CLOSED), 0) };
}

/** The time between two places of a way that `searchWay()` found. */
export const WAY_STEP_SECONDS = STEP_SECONDS;

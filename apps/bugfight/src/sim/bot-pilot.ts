import { BOT_SPEED, placesAround } from "./bot-places.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { alongLine, distanceOf } from "./geometry.ts";
import type { Enemy, GameState } from "./state.ts";

/**
 * The pilot of the bot for a large boss. It flies to its goal. If something hits it on the way or there, it looks for a
 * better place around it. It remembers its place, so that it does not change its mind all the time.
 */

/** True if something hits this place in this time from now (seconds). */
export type Danger = (at: Point, seconds: number) => boolean;

/** True if two places are nearer to each other than `keep`. */
export const near = (at: Point, place: Point, keep: number) => distanceOf(at, place) < keep;

/** The pilot looks at the dangers in steps of this time (seconds). */
export const LOOK_STEP = 0.06;

/** The times from now (seconds) at which a pilot looks that looks `ahead` seconds ahead. */
export function lookTimes(ahead: number): number[] {
  const steps = Math.round(ahead / LOOK_STEP);
  return Array.from({ length: steps + 1 }, (_, index) => index * LOOK_STEP);
}

/** The pilot stays this far from the edges of the field. */
const EDGE = 40;
const DIRECTIONS = 16;
/** The pilot stays with its last choice, if no other place is better than this. */
const STAY = 45;
/** The cost of a hit: a later one is a little less bad, because something can change until then. */
const HIT = 2200;

/** What is different for each boss. */
type PilotRules<Boss> = {
  bossOf: (state: GameState) => Boss | undefined;
  /** The place where the bot wants to be. `want` is the usual place of the bot. */
  goalOf: (state: GameState, boss: Boss, want: Point) => Point;
  /** All that can hit the bot soon. */
  dangersOf: (state: GameState, boss: Boss) => Danger[];
  /** The pilot looks at places at these distances. */
  reaches: readonly number[];
  /** It looks this far ahead, in seconds. */
  ahead: number;
  /** It looks again after this time, in seconds. */
  lookSeconds: number;
  /** What the boss does now: when this text changes, the pilot looks again at once. */
  doing?: (state: GameState, boss: Boss) => string;
};

/** The cost of the hits on the way to a place and at it. */
function costOf(from: Point, to: Point, dangers: readonly Danger[], times: readonly number[]) {
  if (Math.abs(to.x) > FIELD.width / 2 - EDGE || Math.abs(to.y) > FIELD.height / 2 - EDGE)
    return 3 * HIT;
  let cost = 0;
  for (const seconds of times) {
    const at = alongLine({ from, to }, seconds * BOT_SPEED);
    if (dangers.some((hits) => hits(at, seconds))) cost += HIT * (1 - seconds / 2);
  }
  return cost;
}

/** Makes a pilot. It gives the place to which the bot flies, or `undefined` without the boss. */
export function createPilot<Boss>(
  rules: PilotRules<Boss>,
): (state: GameState, want?: Point) => Point | undefined {
  const { bossOf, goalOf, dangersOf, reaches, ahead, lookSeconds, doing = () => "" } = rules;
  const times = lookTimes(ahead);
  let last: Point | null = null;
  let now: Point | null = null;
  let waitTicks = 0;
  let seen = "";
  const look = (state: GameState, boss: Boss, want: Point): Point => {
    const player = { x: state.player.x, y: state.player.y };
    const goal = goalOf(state, boss, want);
    const dangers = dangersOf(state, boss);
    if (costOf(player, goal, dangers, times) === 0) {
      last = null;
      return goal;
    }
    const wayOf = (place: Point) =>
      0.5 * Math.hypot(place.x - goal.x, place.y - goal.y) +
      0.4 * Math.hypot(place.x - player.x, place.y - player.y);
    let best = last ?? player;
    let least = wayOf(best) - STAY + costOf(player, best, dangers, times);
    for (const place of [goal, player, ...placesAround(player, DIRECTIONS, reaches)]) {
      const way = wayOf(place);
      // A place that is farther than the best one is not looked at.
      if (way >= least) continue;
      const cost = way + costOf(player, place, dangers, times);
      if (cost >= least) continue;
      best = place;
      least = cost;
    }
    last = best;
    return best;
  };
  return (state, want = state.player) => {
    const boss = bossOf(state);
    if (boss === undefined) return undefined;
    waitTicks -= 1;
    const act = doing(state, boss);
    if (now === null || waitTicks <= 0 || act !== seen) {
      now = look(state, boss, want);
      waitTicks = ticksOf(lookSeconds);
      seen = act;
    }
    return now;
  };
}

/** True if the bot is under one of these circles of a boss, or under another enemy: then it fires. */
export function isUnderTarget(state: GameState, targets: readonly Circle[], boss: Enemy["kind"]) {
  const { player } = state;
  const isOver = ({ x, y }: Point, half: number) => y > player.y && Math.abs(x - player.x) < half;
  return (
    targets.some((target) => isOver(target, target.radius + 10)) ||
    state.enemies.some((enemy) => enemy.kind !== boss && isOver(enemy, 40))
  );
}

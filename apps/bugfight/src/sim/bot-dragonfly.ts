import { DRAGONFLY as BOSS } from "../content/dragonfly.ts";
import { after, ARM_START, alongBody, dragonflyOf } from "./dragonfly-body.ts";
import { huntMark } from "./dragonfly-hunt.ts";
import { maskAimSeconds } from "./dragonfly-larva.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import type { Dragonfly, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Emperor Dragonfly: it gets off the line of the mask, out of the boiling water, and off
 * the line of the hunt when the mark is closed. Else it flies under it, as with each enemy.
 */

/** An area that the bot keeps out of: all places that are nearer than `keep` to the line from `from` to `to`. */
type Danger = { from: Point; to: Point; keep: number };

/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** The bot keeps this much more than the reach of an attack. */
const MARGIN = 40;
/** The bot looks for a place in this many directions, at these distances. */
const DIRECTIONS = 16;
const DISTANCES = [90, 180, 300];

/** As a player, the bot needs this time to see that a line is fixed. */
const SEES_SECONDS = 0.18;

/** With this many drops this near, it looks for a way through all of them. Else it dodges one drop as usual. */
const MANY_DROPS = 3;
const NEAR_DROPS = 120;

/** The distance of a place to a line between two points. */
function distanceTo({ from, to }: Danger, place: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const long = dx * dx + dy * dy;
  const part = long === 0 ? 0 : ((place.x - from.x) * dx + (place.y - from.y) * dy) / long;
  const on = Math.min(Math.max(part, 0), 1);
  return Math.hypot(place.x - from.x - dx * on, place.y - from.y - dy * on);
}

/** All areas that the attacks of the Emperor Dragonfly will hit soon. */
function dangersOf(boss: Dragonfly): Danger[] {
  const { mask, surge, hunt } = BOSS;
  const lineFixed = maskAimSeconds(boss) - mask.lockSeconds;
  const aims = boss.state === "masking" && after(boss, lineFixed + SEES_SECONDS);
  if (aims || boss.state === "shooting") {
    const to = alongBody(boss, ARM_START + boss.armReach);
    return [{ from: alongBody(boss, 0), to, keep: mask.clawRadius + MARGIN * 1.5 }];
  }
  if (boss.state === "boiling" || boss.state === "stalking") {
    const at = { x: boss.x, y: boss.y };
    return [{ from: at, to: at, keep: surge.reach + MARGIN }];
  }
  const mark = huntMark(boss);
  const seen = boss.state !== "locked" || after(boss, SEES_SECONDS);
  if (mark !== null && mark.locked && seen)
    return [{ from: mark.from, to: mark.to, keep: hunt.half + MARGIN * 1.6 }];
  return [];
}

/** The place that the bot wants in the fight with the Emperor Dragonfly; `undefined` if its own place is safe. */
export function fightDragonfly(state: GameState, want: Point): Point | undefined {
  const boss = dragonflyOf(state);
  if (boss === undefined) return undefined;
  const dangers = dangersOf(boss);
  const near = state.drops.filter(
    (drop) => Math.hypot(drop.x - state.player.x, drop.y - state.player.y) < NEAR_DROPS,
  );
  if (dangers.length === 0 && near.length < MANY_DROPS) return undefined;
  const { player } = state;
  const dangerAt = (place: Point, seconds: number) => {
    let sum = 0;
    for (const danger of dangers) sum += Math.max(danger.keep - distanceTo(danger, place), 0);
    sum += Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0) * 3;
    sum += Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0) * 3;
    for (const drop of state.drops) {
      const x = drop.x + drop.speedX * seconds;
      const y = drop.y + drop.speedY * seconds;
      sum += Math.max(58 - Math.hypot(x - place.x, y - place.y), 0) * 1.5;
    }
    return sum;
  };
  /**
   * The danger at a place and on the way to it, where the drops will be then. Its first steps count too: thus the bot goes
   * on to the side that it took, and does not stay between two good sides.
   */
  const dangerOf = (place: Point) => {
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    const onWay = (part: number) =>
      dangerAt(
        { x: player.x + (place.x - player.x) * part, y: player.y + (place.y - player.y) * part },
        (far * part) / 700,
      );
    return dangerAt(place, far / 700) + onWay(0.5) + onWay(Math.min(30 / Math.max(far, 30), 1));
  };
  if (dangerOf(want) === 0) return undefined;
  let best = want;
  let least = Infinity;
  const places = [want, { x: player.x, y: player.y }];
  for (let direction = 0; direction < DIRECTIONS; direction++) {
    const angle = (direction / DIRECTIONS) * 2 * Math.PI;
    for (const far of DISTANCES)
      places.push({ x: player.x + Math.cos(angle) * far, y: player.y + Math.sin(angle) * far });
  }
  for (const place of places) {
    const score = dangerOf(place) * 100 + Math.hypot(place.x - want.x, place.y - want.y);
    if (score >= least) continue;
    least = score;
    best = place;
  }
  return best;
}

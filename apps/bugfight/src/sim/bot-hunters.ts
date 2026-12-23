import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { gapRingHurts, offGapOf, type GapRing } from "./song-rings.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) gets through the songs of the cicadas: it looks at some places, works out where it is when each
 * ring comes to it, and flies to the nearest place that lies in all gaps. The leap of a crab spider and the strike of a
 * robber fly are lines (`inLine` in `enemy-kinds.ts`): the bot gets out of them without help.
 */

/** The places that it looks at: this far apart from side to side, and at these heights under the wanted one. */
const STEP_X = 60;
const LOWER = [0, -110, -230];
const MOST_X = FIELD.width / 2 - 70;
const LOWEST = -FIELD.height / 2 + 50;
/** It looks only at the rings that come to it within this time, in seconds. */
const LOOK_AHEAD = 1.5;
/** It wants to be this far inside the gap, in field units. */
const MARGIN = PLAYER_HIT_RADIUS + 16;
/** A miss of a gap costs as much as this way. */
const MISS_COST = 4000;

/** Where the bot is after this time on its way from a place to a goal. */
function onWay(from: Point, goal: Point, reach: number): Point {
  const dx = goal.x - from.x;
  const dy = goal.y - from.y;
  const part = Math.min(reach / Math.max(Math.hypot(dx, dy), 1), 1);
  return { x: from.x + dx * part, y: from.y + dy * part };
}

/** How far the bot is outside the gap when the ring comes to it: 0 if it is in the gap, or if the ring never comes. */
function missOf(ring: GapRing, from: Point, goal: Point, speed: number): number {
  let at = from;
  let seconds = 0;
  for (let round = 0; round < 3; round++) {
    const far = Math.hypot(at.x - ring.x, at.y - ring.y);
    seconds = Math.max((far - ring.radius) / ring.speed, 0);
    at = onWay(from, goal, speed * seconds);
  }
  const far = Math.hypot(at.x - ring.x, at.y - ring.y);
  if (seconds > LOOK_AHEAD || far > ring.reach * 0.92) return 0;
  // The ring passed already.
  if (ring.radius - far > ring.half + PLAYER_HIT_RADIUS) return 0;
  return Math.max((Math.abs(offGapOf(ring, at)) - ring.gapHalf) * far + MARGIN, 0);
}

/** The place that the bot wants because of the rings of the cicadas, or `undefined` if the wanted place is good. */
export function throughSongs(state: GameState, want: Point, speed: number): Point | undefined {
  const rings = state.attacks.cicada.rings.filter(gapRingHurts);
  if (rings.length === 0) return undefined;
  const { player } = state;
  const costOf = (goal: Point) =>
    rings.reduce((sum, ring) => {
      const miss = missOf(ring, player, goal, speed);
      return miss === 0 ? sum : sum + MISS_COST + miss;
    }, 0);
  if (costOf(want) === 0) return undefined;
  let best = want;
  let least = Infinity;
  for (const lower of LOWER) {
    const y = Math.max(want.y + lower, LOWEST);
    for (let x = -MOST_X; x <= MOST_X; x += STEP_X) {
      const goal = { x, y };
      const cost =
        costOf(goal) + Math.hypot(x - player.x, y - player.y) * 0.4 + Math.abs(x - want.x);
      if (cost >= least) continue;
      best = goal;
      least = cost;
    }
  }
  return best;
}

/** True for a cicada whose song swells or sounds: the bot shoots it first. */
export function isSinging(enemy: Enemy): boolean {
  return enemy.kind === "cicada" && (enemy.state === "swelling" || enemy.state === "singing");
}

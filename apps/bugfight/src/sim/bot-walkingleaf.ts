import { LEAF_NYMPH, WALKING_LEAF as BOSS } from "../content/walkingleaf.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import type { GameState, LeafNymph } from "./state.ts";
import { glideMark, isLeafHarmless, walkingLeafOf } from "./walkingleaf.ts";

/**
 * How the bot (`bot.ts`) fights the Walking Leaf: it gets out of the reach of her landing when the mark of her glide is
 * fixed, off her body in her weak moments, away from the nymphs that run at it, and through her fans of dry leaves.
 * Else it flies under her, as with each enemy. The bot cheats in her hide: it shoots at her among the leaves at once,
 * because the view of the bot has no tells (`botIgnores` of the fallen leaves in `enemy-kinds.ts`).
 */

/** An area that the bot keeps out of: all places nearer than `keep` to `at`. */
type Danger = Point & { keep: number };

/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** The bot keeps this much more than the reach of an attack. */
const MARGIN = 45;
/** The bot looks for a place in this many directions, at these distances. */
const DIRECTIONS = 16;
const DISTANCES = [90, 180, 300];
/** The bot sees that the mark of her glide is fixed when this part of her glide is over. */
const SEES_PART = 0.62;
/** With this many drops this near, it looks for a way through all of them. Else it dodges one drop as usual. */
const MANY_DROPS = 3;
const NEAR_DROPS = 130;

/** All areas that the Walking Leaf and her nymphs will hit soon. */
function dangersOf(state: GameState): Danger[] {
  const boss = walkingLeafOf(state);
  const dangers: Danger[] = [];
  if (boss !== undefined) {
    const mark = glideMark(boss);
    if (mark !== null && (mark.locked || mark.part > SEES_PART))
      dangers.push({ x: mark.x, y: mark.y, keep: BOSS.glide.reach + MARGIN });
    // Her body hurts: off her line, in her weak moments and on her way back, it is near the bot.
    if (!isLeafHarmless(boss) && boss.state !== "walking")
      dangers.push({ x: boss.x, y: boss.y, keep: BOSS.radius + MARGIN });
  }
  for (const enemy of state.enemies) {
    if (enemy.kind !== "leafnymph" || !isRunning(enemy)) continue;
    dangers.push({ x: enemy.x, y: enemy.y, keep: LEAF_NYMPH.radius + MARGIN });
  }
  return dangers;
}

function isRunning(nymph: LeafNymph): boolean {
  return nymph.state === "running";
}

/** The place that the bot wants in the fight with the Walking Leaf; `undefined` if its own place is safe. */
export function fightWalkingLeaf(state: GameState, want: Point): Point | undefined {
  if (walkingLeafOf(state) === undefined) return undefined;
  const dangers = dangersOf(state);
  const { player } = state;
  const near = state.drops.filter(
    (drop) => Math.hypot(drop.x - player.x, drop.y - player.y) < NEAR_DROPS,
  );
  if (dangers.length === 0 && near.length < MANY_DROPS) return undefined;
  const dangerAt = (place: Point, seconds: number) => {
    let sum = 0;
    for (const danger of dangers)
      sum += Math.max(danger.keep - Math.hypot(danger.x - place.x, danger.y - place.y), 0);
    sum += Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0) * 3;
    sum += Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0) * 3;
    for (const drop of state.drops) {
      const x = drop.x + drop.speedX * seconds;
      const y = drop.y + drop.speedY * seconds;
      sum += Math.max(58 - Math.hypot(x - place.x, y - place.y), 0) * 1.5;
    }
    return sum;
  };
  /** The danger at a place and on the way to it, where the drops will be then. */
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

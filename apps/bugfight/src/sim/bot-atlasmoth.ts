import { ATLAS_MOTH as BOSS } from "../content/atlasmoth.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import {
  after,
  atlasMothOf,
  atlasMothPhase,
  cobraHead,
  cobraPose,
  isCobraOut,
} from "./atlasmoth-body.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import type { AtlasMoth, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Atlas Moth: it gets out of the mark of a snake head when the aim is fixed, out of the
 * shadow of the threat display, and off the line of the dive. In the gust, it flies to the side of the wind, so that the
 * wind carries its stones into the body. Else it flies under the body, as with each enemy.
 */

/** An area that the bot keeps out of: all places that are nearer than `keep` to the line from `from` to `to`. */
type Danger = { from: Point; to: Point; keep: number };

/** The bot stays this far from the edges of the field. */
const EDGE = 45;
/** The bot keeps this much more than the reach of an attack. */
const MARGIN = 45;
/** The bot looks for a place in this many directions, at these distances. */
const DIRECTIONS = 16;
const DISTANCES = [90, 180, 300];
/** As a player, the bot needs this time to see that an aim is fixed. */
const SEES_SECONDS = 0.12;
/** With this many drops this near, it looks for a way through all of them. */
const MANY_DROPS = 2;
const NEAR_DROPS = 140;

/** All areas that the attacks of the Atlas Moth will hit soon. */
function dangersOf(boss: AtlasMoth): Danger[] {
  const mark = { x: boss.markX, y: boss.markY };
  const pose = cobraPose(boss);
  if (boss.state === "rearing" && pose !== null) {
    const fixed = atlasMothPhase(boss).rearSeconds - BOSS.cobra.lockSeconds + SEES_SECONDS;
    if (!after(boss, fixed)) return [];
    const head = cobraHead(boss, pose);
    return [{ from: head, to: mark, keep: BOSS.cobra.headRadius + BOSS.cobra.beyond + MARGIN }];
  }
  if (pose !== null && isCobraOut(boss)) {
    const head = cobraHead(boss, pose);
    return [{ from: head, to: head, keep: BOSS.cobra.headRadius + MARGIN }];
  }
  const { display, spiral } = BOSS;
  const shadowFixed = after(boss, display.shadowSeconds - display.lockSeconds + SEES_SECONDS);
  if ((boss.state === "shadowing" && shadowFixed) || boss.state === "falling")
    return [{ from: mark, to: mark, keep: display.slamRadius + MARGIN }];
  if (boss.state === "aiming" && after(boss, spiral.aimSeconds - spiral.lockSeconds + SEES_SECONDS))
    return [{ from: boss, to: mark, keep: BOSS.radius + MARGIN * 1.5 }];
  if (boss.state === "diving")
    return [{ from: boss, to: { x: boss.toX, y: boss.toY }, keep: BOSS.radius + MARGIN * 1.5 }];
  return [];
}

/**
 * The place under the body from which the wind carries the stones into it: the wind bends a stone aside while it flies
 * up, so the bot fires from the side of the wind.
 */
export function upwindX(state: GameState, boss: AtlasMoth): number {
  const seconds = Math.max(boss.y - state.player.y, 0) / SEED_SHOOTER.speed;
  const aside = 0.5 * BOSS.gust.bend * boss.wind * seconds * seconds;
  return boss.x - aside;
}

/** The place that the bot wants in the fight with the Atlas Moth; `undefined` if the usual place is good. */
export function fightAtlasMoth(state: GameState, usual: Point): Point | undefined {
  const boss = atlasMothOf(state);
  if (boss === undefined) return undefined;
  const { player } = state;
  const windy = Math.abs(boss.wind) > 0.05;
  const want = windy ? { x: upwindX(state, boss), y: usual.y } : usual;
  const dangers = dangersOf(boss);
  const near = state.drops.filter(
    (drop) => Math.hypot(drop.x - player.x, drop.y - player.y) < NEAR_DROPS,
  );
  if (dangers.length === 0 && near.length < MANY_DROPS) return windy ? want : undefined;
  const dangerAt = (place: Point, seconds: number) => {
    let sum = 0;
    for (const danger of dangers) sum += Math.max(danger.keep - distanceToLine(danger, place), 0);
    sum += Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0) * 3;
    sum += Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0) * 3;
    for (const drop of state.drops) {
      const x = drop.x + drop.speedX * seconds;
      const y = drop.y + drop.speedY * seconds;
      sum += Math.max(drop.radius + 40 - Math.hypot(x - place.x, y - place.y), 0) * 1.5;
    }
    return sum;
  };
  // The danger at a place and on the way to it, where the drops will be then.
  const dangerOf = (place: Point) => {
    const far = Math.hypot(place.x - player.x, place.y - player.y);
    const onWay = (part: number) =>
      dangerAt(
        { x: player.x + (place.x - player.x) * part, y: player.y + (place.y - player.y) * part },
        (far * part) / 700,
      );
    return dangerAt(place, far / 700) + onWay(0.5) + onWay(Math.min(30 / Math.max(far, 30), 1));
  };
  if (dangerOf(want) === 0) return windy ? want : undefined;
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

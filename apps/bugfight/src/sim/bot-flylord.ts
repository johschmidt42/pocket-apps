import { CREAM_GLOB, FLYLORD as BOSS } from "../content/flylord.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { FIELD } from "./field.ts";
import { waysLeft } from "./flylord-ways.ts";
import { flopMark, flylordOf, flylordRadius } from "./flylord.ts";
import type { Flylord, GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) fights the Lord of the Flies: it leaves the marks of his belly flop and of his blobs of cream,
 * and it gets off the ways of his roll and his dash. Else it flies under him, as with each enemy.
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

/** The distance of a place to a line between two points. */
function distanceTo({ from, to }: Danger, place: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const long = dx * dx + dy * dy;
  const part = long === 0 ? 0 : ((place.x - from.x) * dx + (place.y - from.y) * dy) / long;
  const on = Math.min(Math.max(part, 0), 1);
  return Math.hypot(place.x - from.x - dx * on, place.y - from.y - dy * on);
}

/** All areas that the attacks of the Lord of the Flies will hit soon. */
function dangersOf(boss: Flylord): Danger[] {
  const dangers: Danger[] = [];
  const mark = flopMark(boss);
  if (mark !== null && boss.state === "leaping")
    dangers.push({ from: mark, to: mark, keep: BOSS.flop.reach + MARGIN });
  // Only the next two ways: the bot has time for the others.
  const rolls = boss.state === "tucking" || boss.state === "rolling";
  const dashes = boss.state === "twitching" || boss.state === "dashing";
  if (rolls || dashes) {
    const keep = flylordRadius(boss) + MARGIN * (rolls ? 1.4 : 1);
    dangers.push(
      ...waysLeft(boss)
        .slice(0, 2)
        .map((way) => ({ ...way, keep })),
    );
  }
  for (const glob of boss.globs) {
    if (glob.ticks < ticksOf(CREAM_GLOB.flightSeconds * 0.25)) continue;
    const at = { x: glob.toX, y: glob.toY };
    dangers.push({ from: at, to: at, keep: CREAM_GLOB.reach + MARGIN });
  }
  return dangers;
}

/** The place that the bot wants in the fight with the Lord of the Flies; `undefined` if its own place is safe. */
export function fightFlylord(state: GameState, want: Point): Point | undefined {
  const boss = flylordOf(state);
  if (boss === undefined) return undefined;
  const dangers = dangersOf(boss);
  if (dangers.length === 0) return undefined;
  const { player } = state;
  const dangerAt = (place: Point) => {
    let sum = 0;
    for (const danger of dangers) sum += Math.max(danger.keep - distanceTo(danger, place), 0);
    sum += Math.max(Math.abs(place.x) - (FIELD.width / 2 - EDGE), 0) * 3;
    sum += Math.max(Math.abs(place.y) - (FIELD.height / 2 - EDGE), 0) * 3;
    // The drops of cream in the air.
    for (const drop of state.drops)
      sum += Math.max(60 - Math.hypot(drop.x - place.x, drop.y - place.y), 0);
    return sum;
  };
  /** The danger at a place and on the way to it. */
  const dangerOf = (place: Point) =>
    dangerAt(place) + dangerAt({ x: (place.x + player.x) / 2, y: (place.y + player.y) / 2 });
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

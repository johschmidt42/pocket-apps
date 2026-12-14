import { CREAM_GLOB } from "../content/flylord.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { PLAYER_HIT_RADIUS, type CreamGlob, type Flylord, type GameState } from "./state.ts";

/**
 * The cream of the Lord of the Flies (`flylord.ts`): his blobs that fly high and burst at their mark, and the drops that
 * fly off a splash. See `CREAM_GLOB`.
 */

/** A burst hurts in its circle for this time: Seven cannot slip through it between two ticks. */
const BURST_SECONDS = 0.06;

/** A drop of cream at a place. It flies in the direction `angle` (radians). */
export function pushCream(
  state: GameState,
  { x, y }: Point,
  angle: number,
  speed: number,
  radius: number,
): void {
  const speedX = Math.cos(angle) * speed;
  const speedY = Math.sin(angle) * speed;
  state.drops.push({ x, y, prevX: x, prevY: y, speedX, speedY, radius, look: "cream" });
}

/** `count` drops of cream fly off to all sides from a circle around a place. */
export function splashRing(
  state: GameState,
  at: Point,
  count: number,
  speed: number,
  radius: number,
  from: number,
  turn: number,
): void {
  for (let number = 0; number < count; number++) {
    const angle = turn + (number / count) * 2 * Math.PI;
    const start = { x: at.x + Math.cos(angle) * from, y: at.y + Math.sin(angle) * from };
    pushCream(state, start, angle, speed, radius);
  }
}

/** A new blob from his mouth to a place in the field. */
export function newGlob(from: Point, to: Point): CreamGlob {
  const x = FIELD.width / 2 - 60;
  const y = FIELD.height / 2 - 60;
  return {
    fromX: from.x,
    fromY: from.y,
    toX: Math.min(Math.max(to.x, -x), x),
    toY: Math.min(Math.max(to.y, -y), y),
    ticks: 0,
  };
}

/** The part of the flight of a blob that is over: 0 at its start, 1 at its burst. */
export function globPart(glob: CreamGlob): number {
  return Math.min(glob.ticks / ticksOf(CREAM_GLOB.flightSeconds), 1);
}

/** His blobs for one tick: they fly, and each one bursts at its mark into drops. */
export function moveGlobs(state: GameState, boss: Flylord, events: SimEvent[]): void {
  const flight = ticksOf(CREAM_GLOB.flightSeconds);
  for (const glob of boss.globs) {
    glob.ticks += 1;
    if (glob.ticks !== flight) continue;
    const { drops, dropSpeed, dropRadius } = CREAM_GLOB;
    const at = { x: glob.toX, y: glob.toY };
    // The drops leave gaps in other directions at each blob.
    splashRing(state, at, drops, dropSpeed, dropRadius, 30, glob.toX * 0.01);
    events.push({ type: "flylord-splat", ...at });
  }
  boss.globs = boss.globs.filter((glob) => glob.ticks < flight + ticksOf(BURST_SECONDS));
}

/** True while a blob bursts on Seven. */
export function globsHurt(state: GameState, boss: Flylord): boolean {
  const { x, y } = state.player;
  return boss.globs.some(
    (glob) =>
      globPart(glob) >= 1 &&
      Math.hypot(x - glob.toX, y - glob.toY) < CREAM_GLOB.reach + PLAYER_HIT_RADIUS * 0.5,
  );
}

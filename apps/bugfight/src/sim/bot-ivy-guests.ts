import { bodyOf } from "../content/enemies.ts";
import { CRANE_FLY, IVY_BEE } from "../content/ivy-guests.ts";
import { placesAround } from "./bot-places.ts";
import { farFromLeg } from "./craneflies.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import { TICK_SECONDS } from "./field.ts";
import { isClosedHusk } from "./husks.ts";
import type { CraneFly, GameState, IvyBee, ShedLeg } from "./state.ts";

/**
 * How the bot (`bot.ts`) gets along with the ivy bees, the crane flies and the chestnut husks: it looks at some places around
 * it, and goes to the one where nothing touches it in the next moment. It shoots a husk when many enemies are in the field.
 */

const DIRECTIONS = 12;
const DISTANCES = [55, 125, 230];
/** It looks at these moments, in seconds from now. */
const MOMENTS = [0.06, 0.14, 0.24, 0.36, 0.5];
/** The part of its body that something can touch, and a margin. */
const BODY = 15;
const MARGIN = 17;
const EDGE_KEEP = 45;
/** It stays at least this far under the top edge. */
const TOP_KEEP = 380;
/** One unit of danger is as bad as this way to the side of its target. */
const DANGER = 60;
/** The bot shoots a husk with at least this many enemies in the field, at most this far to its side. */
const CROWD = 4;
const HUSK_FAR = 380;

/** A danger: how near it is to a point after `seconds`. Less than 0: it touches it. */
type Danger = (at: Point, seconds: number) => number;

const circle =
  (radius: number, place: (seconds: number) => Point): Danger =>
  (at, seconds) => {
    const { x, y } = place(seconds);
    return Math.hypot(x - at.x, y - at.y) - radius;
  };

/** A thing that goes on as in the last tick. */
const goesOn =
  (thing: { x: number; y: number; prevX: number; prevY: number }) => (seconds: number) => ({
    x: thing.x + ((thing.x - thing.prevX) / TICK_SECONDS) * seconds,
    y: thing.y + ((thing.y - thing.prevY) / TICK_SECONDS) * seconds,
  });

function beeDanger(bee: IvyBee): Danger | null {
  if (bee.state === "waiting" || bee.state === "clinging") return null;
  if (!bee.core) return circle(IVY_BEE.radius, goesOn(bee));
  return circle(bee.size + 12, goesOn(bee));
}

const flyDanger = (fly: CraneFly): Danger | null =>
  fly.state === "waiting" ? null : circle(CRANE_FLY.radius + 8, goesOn(fly));

const legDanger =
  (leg: ShedLeg): Danger =>
  (at, seconds) =>
    farFromLeg({ x: at.x, y: at.y + CRANE_FLY.shed.drift * seconds }, leg) -
    CRANE_FLY.shed.width / 2;

function dangersOf(state: GameState): Danger[] {
  const bodies = state.enemies.map((enemy) => {
    if (enemy.kind === "ivybee") return beeDanger(enemy);
    if (enemy.kind === "cranefly") return flyDanger(enemy);
    // The other guests of the wave.
    return enemy.state === "waiting" ? null : circle(bodyOf(enemy.kind).radius + 14, goesOn(enemy));
  });
  return [
    ...state.drops.map((drop) =>
      circle(drop.radius, (seconds) => ({
        x: drop.x + drop.speedX * seconds,
        y: drop.y + drop.speedY * seconds,
      })),
    ),
    ...state.shedLegs.map(legDanger),
    ...bodies.filter((danger) => danger !== null),
  ];
}

/** How bad the way to `goal` is, from 0. A touch soon is worse than a touch later. */
function badness(from: Point, goal: Point, speed: number, dangers: readonly Danger[]): number {
  const far = Math.hypot(goal.x - from.x, goal.y - from.y);
  let sum = 0;
  for (const seconds of MOMENTS) {
    const part = far === 0 ? 1 : Math.min((seconds * speed) / far, 1);
    const at = { x: from.x + (goal.x - from.x) * part, y: from.y + (goal.y - from.y) * part };
    for (const danger of dangers) {
      const room = danger(at, seconds) - BODY;
      if (room < MARGIN) sum += (1 - Math.max(room, 0) / MARGIN) * (1.4 - seconds);
    }
  }
  return sum;
}

/** The place that the bot wants because of the two kinds, or `undefined` if none of them is there. */
export function fightIvyGuests(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire: boolean }) | undefined {
  const isThere = state.enemies.some(({ kind }) => kind === "ivybee" || kind === "cranefly");
  if (!isThere && state.shedLegs.length === 0) return undefined;
  const { player } = state;
  const dangers = dangersOf(state);
  const { left, right, top, bottom } = state.field;
  let best: Point = player;
  let least = Infinity;
  for (const place of [want, player, ...placesAround(player, DIRECTIONS, DISTANCES)]) {
    const x = clamp(place.x, left + EDGE_KEEP, right - EDGE_KEEP);
    const y = clamp(place.y, bottom + EDGE_KEEP, top - TOP_KEEP);
    const cost =
      badness(player, { x, y }, speed, dangers) * DANGER +
      Math.hypot(x - want.x, (y - want.y) * 0.7) * 0.1;
    if (cost >= least) continue;
    least = cost;
    best = { x, y };
  }
  return { ...best, fire: true };
}

/** The closed husk nearest to the bot, when enough enemies are in the field for its chestnut. */
export function huskToShoot({ husks, huskNuts, enemies, player }: GameState): Point | null {
  if (husks.length === 0 || huskNuts.length > 0) return null;
  if (enemies.filter(isReachable).length < CROWD) return null;
  const near = husks
    .filter(
      (husk) =>
        isClosedHusk(husk) && husk.y > player.y + 70 && Math.abs(husk.x - player.x) < HUSK_FAR,
    )
    .toSorted((one, other) => Math.abs(one.x - player.x) - Math.abs(other.x - player.x))[0];
  return near === undefined ? null : { x: near.x, y: near.y };
}

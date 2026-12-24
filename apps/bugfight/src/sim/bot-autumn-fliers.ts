import { ACORN_WEEVIL, ADMIRAL, WINTER_MOTH } from "../content/autumn-fliers.ts";
import { heightOfWeevil, isOnAcorn, spinSpeed } from "./acornweevils.ts";
import { placesAround } from "./bot-places.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { starGrown, starRadius, starWarning } from "./ice-stars.ts";
import type { AcornWeevil, Admiral, GameState, WinterMoth, WinterMothFemale } from "./state.ts";
import type { IceStar } from "./state-autumn-fliers.ts";

/**
 * How the bot (`bot.ts`) gets along with the red admirals, the acorn weevils and the winter moths: it looks at some places
 * around it, and goes to the one where nothing touches it in the next moment. It does not know
 * how a drop reels: it sees only where the drop flies now. It flies under an
 * admiral that is blown up, under a weevil that is stuck, and under a star before it bursts.
 */

const MINE: readonly string[] = ["admiral", "acornweevil", "wintermoth", "wintermothfemale"];
const DIRECTIONS = 12;
const DISTANCES = [55, 125, 230];
/** It looks at these moments, in seconds from now. */
const MOMENTS = [0.06, 0.14, 0.24, 0.36, 0.5, 0.66];
/** The part of its body that a shot or an enemy can touch, and a margin. */
const BODY = 15;
const MARGIN = 24;
const EDGE_KEEP = 45;
/** It stays at least this far under the top edge. */
const TOP_KEEP = 430;
/** One unit of danger is as bad as this way to the side of its target. */
const DANGER = 60;

/** A danger: a circle and its place after each moment of `MOMENTS`. */
type Danger = { radius: number; at: Point[] };

const still = ({ x, y }: Point) => MOMENTS.map(() => ({ x, y }));
const straight = (from: Point, speedX: number, speedY: number) =>
  MOMENTS.map((seconds) => ({ x: from.x + speedX * seconds, y: from.y + speedY * seconds }));

function admiralDanger(admiral: Admiral): Danger {
  const radius = ADMIRAL.radius + 6;
  const thrown =
    admiral.state === "thrown" || admiral.state === "whizzing" || admiral.state === "spinning";
  const speedX = (admiral.x - admiral.prevX) * TICKS_PER_SECOND;
  const speedY = (admiral.y - admiral.prevY) * TICKS_PER_SECOND;
  return {
    radius,
    at: thrown
      ? straight(admiral, admiral.speedX, admiral.speedY)
      : straight(admiral, speedX * 0.6, speedY * 0.6),
  };
}

function weevilDanger(weevil: AcornWeevil): Danger | null {
  if (weevil.state === "fallen" || heightOfWeevil(weevil) > 0.6) return null;
  const radius = isOnAcorn(weevil) ? ACORN_WEEVIL.acorn.radius : ACORN_WEEVIL.radius;
  if (weevil.state === "aiming") {
    const wait =
      ticksOf(ACORN_WEEVIL.acorn.charge.warnSeconds) * TICK_SECONDS -
      weevil.stateTicks * TICK_SECONDS;
    const { speed } = ACORN_WEEVIL.acorn.charge;
    return {
      radius: radius + 10,
      at: MOMENTS.map((seconds) => {
        const way = Math.max(seconds + 0.3 - wait, 0) * speed;
        return { x: weevil.x + weevil.aimX * way, y: weevil.y + weevil.aimY * way };
      }),
    };
  }
  if (weevil.state === "rolling")
    return { radius: radius + 10, at: straight(weevil, weevil.speedX, weevil.speedY) };
  if (weevil.state !== "spinning") return { radius, at: still(weevil) };
  const turn = spinSpeed(weevil) * weevil.side;
  return {
    radius,
    at: MOMENTS.map((seconds) => ({
      x: weevil.tipX + Math.cos(weevil.angle + turn * seconds) * ACORN_WEEVIL.bore.snout,
      y: weevil.tipY + Math.sin(weevil.angle + turn * seconds) * ACORN_WEEVIL.bore.snout,
    })),
  };
}

function mothDanger(moth: WinterMoth | WinterMothFemale): Danger {
  const speedX = (moth.x - moth.prevX) * TICKS_PER_SECOND;
  const speedY = (moth.y - moth.prevY) * TICKS_PER_SECOND;
  return { radius: WINTER_MOTH.radius, at: straight(moth, speedX, speedY) };
}

/** A star that glows pink: nobody can dodge near it. */
const starDanger = (star: IceStar): Danger => ({
  radius: starRadius(star) + 50 * starWarning(star),
  at: still(star),
});

/** All that can touch the bot in the next moment. */
function dangersOf(state: GameState): Danger[] {
  const dangers = state.drops.map((drop): Danger => ({
    radius: drop.radius,
    at: straight(drop, drop.speedX, drop.speedY),
  }));
  for (const enemy of state.enemies) {
    if (enemy.state === "waiting") continue;
    const danger =
      enemy.kind === "admiral"
        ? admiralDanger(enemy)
        : enemy.kind === "acornweevil"
          ? weevilDanger(enemy)
          : enemy.kind === "wintermoth" || enemy.kind === "wintermothfemale"
            ? mothDanger(enemy)
            : null;
    if (danger !== null) dangers.push(danger);
  }
  for (const star of state.attacks.wintermoth.stars)
    if (starWarning(star) > 0) dangers.push(starDanger(star));
  return dangers;
}

/** How bad the way to `goal` is, from 0. A touch soon is worse than a touch later. */
function badness(from: Point, goal: Point, speed: number, dangers: readonly Danger[]): number {
  const far = Math.hypot(goal.x - from.x, goal.y - from.y);
  let sum = 0;
  for (const [index, seconds] of MOMENTS.entries()) {
    const part = far === 0 ? 1 : Math.min((seconds * speed) / far, 1);
    const x = from.x + (goal.x - from.x) * part;
    const y = from.y + (goal.y - from.y) * part;
    for (const danger of dangers) {
      const place = danger.at[index];
      if (place === undefined) continue;
      const room = Math.hypot(place.x - x, place.y - y) - danger.radius - BODY;
      if (room < MARGIN) sum += (1 - Math.max(room, 0) / MARGIN) * (1.4 - seconds);
    }
  }
  return sum;
}

/** How much the bot wants to shoot an enemy: less is better. `null`: not now. */
function costOf(state: GameState, enemy: GameState["enemies"][number]): number | null {
  if (enemy.state === "waiting") return null;
  if (enemy.kind === "admiral") return enemy.state === "puffing" ? -260 : 0;
  if (enemy.kind === "wintermoth") return enemy.state === "pairing" ? -160 : 0;
  if (enemy.kind === "wintermothfemale") return 40;
  if (enemy.kind !== "acornweevil") return null;
  switch (enemy.state) {
    case "stuck":
      return -420;
    case "fallen":
      return -300;
    case "aiming":
    case "rolling":
      return -200;
    case "spinning":
    case "flying":
      return 120;
    case "riding":
      // An acorn is worth more with another enemy over it.
      return state.enemies.some(
        (other) => other !== enemy && other.y > enemy.y && Math.abs(other.x - enemy.x) < 90,
      )
        ? -150
        : 60;
    case "sitting":
    case "boring":
      return 0;
  }
}

/** The place to the side under the best target: an enemy, or a star that is nearly full. */
function targetX(state: GameState): number | undefined {
  const { player } = state;
  const over = (point: Point) => point.y > player.y + 50;
  const worth = state.enemies.flatMap((enemy) => {
    const cost = over(enemy) ? costOf(state, enemy) : null;
    return cost === null ? [] : [{ x: enemy.x, cost: Math.abs(enemy.x - player.x) + cost }];
  });
  const stars = state.attacks.wintermoth.stars
    .filter((star) => over(star) && starGrown(star) > 0.45)
    .map((star) => ({ x: star.x, cost: Math.abs(star.x - player.x) - 90 }));
  return [...worth, ...stars].toSorted((one, other) => one.cost - other.cost)[0]?.x;
}

/** The place that the bot wants because of the three kinds, or `undefined` if none of them is there. */
export function fightAutumnFliers(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire: boolean }) | undefined {
  const mine = ({ kind }: { kind: string }) => MINE.includes(kind);
  if (!state.enemies.some(mine)) return undefined;
  const { player } = state;
  const goal = { x: targetX(state) ?? want.x, y: want.y };
  const dangers = dangersOf(state);
  const { left, right, top, bottom } = state.field;
  let best: Point = player;
  let least = Infinity;
  for (const place of [goal, player, ...placesAround(player, DIRECTIONS, DISTANCES)]) {
    const x = clamp(place.x, left + EDGE_KEEP, right - EDGE_KEEP);
    const y = clamp(place.y, bottom + EDGE_KEEP, top - TOP_KEEP);
    const cost =
      badness(player, { x, y }, speed, dangers) * DANGER +
      Math.hypot(x - goal.x, (y - goal.y) * 0.7) * 0.1;
    if (cost >= least) continue;
    least = cost;
    best = { x, y };
  }
  return { x: best.x, y: best.y, fire: true };
}

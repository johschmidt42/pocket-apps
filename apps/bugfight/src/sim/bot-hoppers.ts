import { CLICK_BEETLE, LOCUST } from "../content/hoppers.ts";
import { isOnBack } from "./clickbeetles.ts";
import { clamp } from "./curves.ts";
import type { Point } from "./enemy-helpers.ts";
import { pointInRiver } from "./locust-river.ts";
import { flockOfLocust } from "./locusts.ts";
import type { ClickBeetle, Locust } from "./state-hoppers.ts";
import type { GameState } from "./state.ts";

/**
 * How the bot (`bot.ts`) gets along with the locusts and the click beetles: it looks at some places around it, and goes to
 * the one where nothing touches it in the next moment. It knows the course of the river, as a player who saw its shade.
 */

/** It looks at places in this many directions, this far away. */
const DIRECTIONS = 12;
const DISTANCES = [60, 130, 230];
/** It looks at these moments, in seconds from now. */
const MOMENTS = [0.06, 0.14, 0.24, 0.36, 0.5, 0.66];
/** The part of its body that a shot or an enemy can touch, and a margin. */
const BODY = 15;
const MARGIN = 26;
/** It keeps this far from the edges of the field. */
const EDGE_KEEP = 50;
/** It stays at least this far under the top edge. */
const TOP_KEEP = 400;
/** One unit of danger is as bad as this way to the side of its target. */
const DANGER = 60;

/** A danger: a circle and where it is after `seconds`. */
type Danger = { radius: number; at: (seconds: number) => Point };

function riverDanger(state: GameState, locust: Locust): Danger | null {
  if (locust.state === "waiting") return null;
  const flock = flockOfLocust(state, locust);
  if (locust.state !== "flying" || flock === undefined)
    return { radius: LOCUST.radius, at: () => locust };
  // Its way from its place now, as the river goes on.
  const place = (seconds: number) =>
    pointInRiver(
      flock.course,
      flock.way - locust.behind + LOCUST.river.speed * seconds,
      locust.lane,
      0,
      0,
    );
  const now = place(0);
  return {
    radius: LOCUST.radius + 8,
    at: (seconds) => {
      const next = place(seconds);
      return { x: locust.x + next.x - now.x, y: locust.y + next.y - now.y };
    },
  };
}

function beetleDanger(beetle: ClickBeetle): Danger | null {
  const radius = CLICK_BEETLE.radius + 12;
  switch (beetle.state) {
    case "waiting":
    case "entering":
    case "hovering":
      return null;
    case "aiming":
    case "diving": {
      // The line of its dive: a circle that is on all of it, as near to the bot as it comes.
      const wait = beetle.state === "aiming" ? 0.15 : 0;
      return {
        radius: radius + 10,
        at: (seconds) => {
          const way = Math.max(seconds - wait, 0) * CLICK_BEETLE.dive.speed;
          return { x: beetle.x + beetle.aimX * way, y: beetle.y + beetle.aimY * way };
        },
      };
    }
    case "tumbling":
    case "flipping":
      return { radius, at: () => ({ x: beetle.toX, y: beetle.toY }) };
    case "lying":
    case "bending":
      return { radius, at: () => beetle };
  }
}

/** All that can touch the bot in the next moment. */
function dangersOf(state: GameState): Danger[] {
  const dangers: Danger[] = state.drops.map(({ x, y, speedX, speedY, radius }) => ({
    radius,
    at: (seconds) => ({ x: x + speedX * seconds, y: y + speedY * seconds }),
  }));
  for (const enemy of state.enemies) {
    const danger =
      enemy.kind === "locust"
        ? riverDanger(state, enemy)
        : enemy.kind === "clickbeetle"
          ? beetleDanger(enemy)
          : null;
    if (danger !== null) dangers.push(danger);
  }
  return dangers;
}

/** How bad the way to `goal` is, from 0. A touch soon is worse than a touch later. */
function badness(from: Point, goal: Point, speed: number, dangers: readonly Danger[]): number {
  const far = Math.hypot(goal.x - from.x, goal.y - from.y);
  let sum = 0;
  for (const seconds of MOMENTS) {
    const part = far === 0 ? 1 : Math.min((seconds * speed) / far, 1);
    const x = from.x + (goal.x - from.x) * part;
    const y = from.y + (goal.y - from.y) * part;
    for (const danger of dangers) {
      const place = danger.at(seconds);
      const room = Math.hypot(place.x - x, place.y - y) - danger.radius - BODY;
      if (room < MARGIN) sum += (1 - Math.max(room, 0) / MARGIN) * (1.4 - seconds);
    }
  }
  return sum;
}

/** The place under a click beetle that lies on its back over the bot, or `undefined`. */
function underBack(state: GameState): number | undefined {
  const { player } = state;
  return state.enemies
    .filter((enemy) => enemy.kind === "clickbeetle")
    .filter((beetle) => isOnBack(beetle) && beetle.y > player.y + 60)
    .toSorted((one, other) => Math.abs(one.x - player.x) - Math.abs(other.x - player.x))[0]?.x;
}

/** The place that the bot wants because of the two kinds, or `undefined` if none of them is there. `speed`: its own speed. */
export function fightHoppers(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire: boolean }) | undefined {
  if (!state.enemies.some(({ kind }) => kind === "locust" || kind === "clickbeetle"))
    return undefined;
  const { player } = state;
  const goal = { x: underBack(state) ?? want.x, y: want.y };
  const dangers = dangersOf(state);
  const places: Point[] = [goal, player];
  for (const distance of DISTANCES)
    for (let turn = 0; turn < DIRECTIONS; turn++) {
      const angle = (turn / DIRECTIONS) * 2 * Math.PI;
      places.push({
        x: player.x + Math.cos(angle) * distance,
        y: player.y + Math.sin(angle) * distance,
      });
    }
  const { left, right, top, bottom } = state.field;
  let best: Point = player;
  let least = Infinity;
  for (const place of places) {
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

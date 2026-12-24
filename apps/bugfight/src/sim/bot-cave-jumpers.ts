import { CAVE_CRICKET, SPRINGTAIL, TRAPDOOR } from "../content/cave-jumpers.ts";
import { placesAround } from "./bot-places.ts";
import { leapPart, onArc } from "./cavecrickets.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { CaveCricket, GameState, Springtail, TrapdoorSpider } from "./state.ts";
import { isInBurrow } from "./trapdoors.ts";

/**
 * How the bot (`bot.ts`) gets along with the springtails, the cave crickets and the trapdoor spiders: it looks at some places
 * around it, and goes to the one where nothing touches it in the next moment. It flies under a spider that is out of its
 * lid, and under a cricket that clings to its wall.
 */

const DIRECTIONS = 12;
const DISTANCES = [55, 125, 230];
/** It looks at these moments, in seconds from now. */
const MOMENTS = [0.06, 0.14, 0.24, 0.36, 0.5, 0.66];
/** The part of its body that a shot or an enemy can touch, and a margin. */
const BODY = 15;
const MARGIN = 26;
const EDGE_KEEP = 45;
/** It stays at least this far under the top edge. */
const TOP_KEEP = 400;
/** One unit of danger is as bad as this way to the side of its target. */
const DANGER = 60;

/** A danger: a circle and where it is after `seconds`, or `null` while it is no danger then. */
type Danger = { radius: number; at: (seconds: number) => Point | null };

function springtailDanger(tail: Springtail): Danger | null {
  if (tail.state === "waiting") return null;
  const flying = tail.state === "flying";
  return {
    radius: SPRINGTAIL.radius,
    at: (seconds) =>
      flying ? { x: tail.x + tail.speedX * seconds, y: tail.y + tail.speedY * seconds } : tail,
  };
}

function cricketDanger(cricket: CaveCricket): Danger | null {
  const radius = CAVE_CRICKET.radius + 10;
  switch (cricket.state) {
    case "waiting":
      return null;
    case "entering":
    case "feeling":
    case "clinging":
      return { radius, at: () => cricket };
    case "crouching":
    case "leaping": {
      // Along its arc. Its leap from wall to wall takes about this long.
      const flight = cricket.state === "leaping" ? cricket.leapTicks / TICKS_PER_SECOND : 1.15;
      const wait =
        cricket.state === "crouching"
          ? (ticksOf(CAVE_CRICKET.leap.crouchSeconds) - cricket.stateTicks) / TICKS_PER_SECOND
          : 0;
      const now = cricket.state === "leaping" ? leapPart(cricket) : 0;
      // The bot leaves the arc in time: it sees the leap a little early.
      return {
        radius: radius + 8,
        at: (seconds) =>
          onArc(cricket, clamp(now + Math.max(seconds + 0.3 - wait, 0) / flight, 0, 1)),
      };
    }
  }
}

function trapdoorDanger(spider: TrapdoorSpider): Danger | null {
  const radius = TRAPDOOR.radius + 12;
  if (spider.state === "trembling" || spider.state === "lunging")
    return { radius, at: () => ({ x: spider.goalX, y: spider.goalY }) };
  return isInBurrow(spider) || spider.state === "dazed" ? null : { radius, at: () => spider };
}

/** All that can touch the bot in the next moment. */
function dangersOf(state: GameState): Danger[] {
  const dangers: Danger[] = state.drops.map(({ x, y, speedX, speedY, radius }) => ({
    radius,
    at: (seconds) => ({ x: x + speedX * seconds, y: y + speedY * seconds }),
  }));
  for (const enemy of state.enemies) {
    const danger =
      enemy.kind === "springtail"
        ? springtailDanger(enemy)
        : enemy.kind === "cavecricket"
          ? cricketDanger(enemy)
          : enemy.kind === "trapdoor"
            ? trapdoorDanger(enemy)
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
      if (place === null) continue;
      const room = Math.hypot(place.x - x, place.y - y) - danger.radius - BODY;
      if (room < MARGIN) sum += (1 - Math.max(room, 0) / MARGIN) * (1.4 - seconds);
    }
  }
  return sum;
}

/** The place to the side under the best target: a weak one first, then the nearest one that a stone can reach. */
function targetX({ player, enemies }: GameState): number | undefined {
  const worth = enemies.flatMap((enemy) => {
    if (enemy.y < player.y + 50) return [];
    const aside = Math.abs(enemy.x - player.x);
    if (enemy.kind === "trapdoor") {
      if (enemy.state === "trembling") return [{ x: enemy.x, cost: aside + 60 }];
      if (isInBurrow(enemy)) return [];
      return [{ x: enemy.x, cost: aside - (enemy.state === "dazed" ? 500 : 220) }];
    }
    if (enemy.kind === "cavecricket") {
      if (enemy.state === "waiting" || enemy.state === "leaping") return [];
      return [{ x: enemy.x, cost: aside - (enemy.state === "clinging" ? 400 : 0) }];
    }
    return [];
  });
  return worth.toSorted((one, other) => one.cost - other.cost)[0]?.x;
}

/** The place that the bot wants because of the three kinds, or `undefined` if none of them is there. */
export function fightCaveJumpers(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire: boolean }) | undefined {
  const isMine = (kind: string) =>
    kind === "springtail" || kind === "cavecricket" || kind === "trapdoor";
  if (!state.enemies.some(({ kind }) => isMine(kind))) return undefined;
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

import { bodyOf } from "../content/enemies.ts";
import { HARVESTER } from "../content/harvester.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Circle, type Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { isFleeingReel } from "./harvester.ts";
import { harvesterTargets, reelLine } from "./harvester-hits.ts";
import {
  exhaustPattern,
  harvesterOf,
  headLift,
  stationNow,
  wiperLine,
} from "./harvester-places.ts";
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";
import type { Harvester } from "./state-harvester.ts";

// What the bot does in the level of the harvester: it keeps over the reel, out of the ways of the thrown heads, of the
// wiper, of the hot smoke and of the seeds, and it shoots the clods over the gears, then the fuses.

/** It looks at these times ahead, in seconds. */
const LOOK = [0, 0.12, 0.25, 0.42, 0.65];
const WAYS = 16;
/** It wants this much room to each danger. */
const ROOM = 34;
/** It wants this much room to the reel. */
const REEL_ROOM = 90;
/** The height at which it shoots, over the machine. */
const LOW = -310;
const EDGE = { x: FIELD.width / 2 - 30, y: FIELD.height / 2 - 30 };

/** The round things that can hurt Seven at `ahead` seconds from now. */
function circlesAt(state: GameState, machine: Harvester, ahead: number): Circle[] {
  const { high, radius, warn } = HARVESTER.head;
  const heads = machine.heads.map((head) => ({
    x: head.x,
    y:
      head.fromY +
      high * headLift({ ticks: Math.max(head.ticks, ticksOf(warn)) + ahead / TICK_SECONDS }),
    radius,
  }));
  const drops = state.drops.map((drop) => ({
    ...{ x: drop.x + drop.speedX * ahead, y: drop.y + drop.speedY * ahead, radius: drop.radius },
  }));
  const enemies = state.enemies
    .filter((enemy) => !isFleeingReel(state, enemy))
    .map((enemy) => ({
      x: enemy.x + (enemy.x - enemy.prevX) * TICKS_PER_SECOND * ahead,
      y: enemy.y + (enemy.y - enemy.prevY) * TICKS_PER_SECOND * ahead,
      radius: bodyOf(enemy.kind).radius,
    }));
  return [...heads, ...drops, ...enemies];
}

/** How deep a place is in the danger of the reel or of the part under Seven: 0 for a safe place. */
function placeDanger(machine: Harvester, place: Point): number {
  const reel = Math.max(reelLine(machine) + REEL_ROOM - place.y, 0) / REEL_ROOM;
  if (machine.act !== "holding" || machine.beat.phase === "rest") return reel;
  switch (stationNow(machine).part) {
    case "wiper": {
      const { reach } = HARVESTER.wiper;
      const far = distanceOf(wiperLine(machine, 0).from, place);
      return reel + Math.max(reach + 50 - far, 0) / 100;
    }
    case "exhaust": {
      const { pipes, half } = HARVESTER.exhaust;
      const lanes = exhaustPattern(machine).map((index) => Math.abs((pipes[index] ?? 0) - place.x));
      return reel + Math.max(half + PLAYER_HIT_RADIUS + 14 - Math.min(...lanes), 0) / 30;
    }
    case "pipe":
    case "spreaders":
      return reel;
  }
}

/** The thing that the bot shoots now: the lowest clod that is over it, else a fuse that it can stand under. */
function targetOf(state: GameState, machine: Harvester): Circle | undefined {
  const { player } = state;
  const all = harvesterTargets(state, machine, []);
  if (machine.act !== "holding") {
    const least = Math.max(reelLine(machine), -FIELD.height / 2) + 200;
    return all
      .filter(({ y, radius }) => radius === HARVESTER.clod.radius && y > least && y < 440)
      .toSorted((one, other) => one.y - other.y)[0];
  }
  return all
    .filter(({ radius }) => radius === HARVESTER.fuse.radius)
    .toSorted(
      (one, other) =>
        placeDanger(machine, { x: one.x, y: LOW }) * 900 +
        Math.abs(one.x - player.x) -
        placeDanger(machine, { x: other.x, y: LOW }) * 900 -
        Math.abs(other.x - player.x),
    )[0];
}

/** Where the bot flies in the level of the harvester, and if it fires. Undefined in other levels. */
export function fightHarvester(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire: boolean | undefined }) | undefined {
  const machine = harvesterOf(state);
  if (machine === null) return undefined;
  const { player } = state;
  const target = targetOf(state, machine);
  const low = Math.max(reelLine(machine) + REEL_ROOM + 20, LOW);
  const goal =
    target === undefined
      ? { x: want.x, y: Math.max(want.y, low) }
      : { x: target.x, y: Math.min(low, target.y - 120) };
  const circles = LOOK.map((ahead) => circlesAt(state, machine, ahead));
  const danger = (way: Point): number =>
    LOOK.reduce((sum, seconds, index) => {
      const at = {
        x: clamp(player.x + way.x * speed * seconds, -EDGE.x, EDGE.x),
        y: clamp(player.y + way.y * speed * seconds, -EDGE.y, EDGE.y),
      };
      const near = (circles[index] ?? []).reduce((worst, circle) => {
        const room = distanceOf(circle, at) - circle.radius - PLAYER_HIT_RADIUS;
        return room < ROOM ? worst + ((ROOM - room) / ROOM) ** 2 * (room < 0 ? 5 : 1) : worst;
      }, 0);
      return sum + (near + placeDanger(machine, at) * 1.5) * (1.1 - seconds);
    }, 0);
  let best = { x: 0, y: 0 };
  let least = danger(best) * 700 + distanceOf(player, goal);
  for (let index = 0; index < WAYS * 2; index++) {
    const turn = (index / WAYS) * 2 * Math.PI;
    const size = index < WAYS ? 1 : 0.35;
    const way = { x: Math.cos(turn) * size, y: Math.sin(turn) * size };
    const next = { x: player.x + way.x * 70, y: player.y + way.y * 70 };
    const cost = danger(way) * 700 + distanceOf(next, goal);
    if (cost >= least) continue;
    least = cost;
    best = way;
  }
  const step = Math.min(
    70,
    Math.max(distanceOf(goal, player), danger({ x: 0, y: 0 }) > 0 ? 70 : 0),
  );
  const under =
    target !== undefined && Math.abs(target.x - player.x) < target.radius && target.y > player.y;
  return {
    x: player.x + best.x * step,
    y: clamp(player.y + best.y * step, -EDGE.y, EDGE.y),
    fire: under ? true : undefined,
  };
}

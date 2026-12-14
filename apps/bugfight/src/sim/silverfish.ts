import { SILVERFISH, type SilverfishGroup } from "../content/lightfolk.ts";
import { setState, type Circle } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { pointOfWay } from "./joints.ts";
import { shoalOf, shoalsOf } from "./shoals.ts";
import type { Enemy, GameState, Silverfish } from "./state.ts";

// One silverfish. It is on the way of its shoal (`shoals.ts`), a fixed way behind the head. See `SILVERFISH` in
// `content/lightfolk.ts`.

/** A silverfish waits here, out of the field. */
const WAITING = { x: 0, y: FIELD.height / 2 + 200 };
/** A fish that lost its place (in resin) catches up with at most this many units per second. */
const CATCH_UP = 1200;
/** The back half of its body: its place behind the middle, and its radius. */
const BACK = { behind: 28, radius: 13 };

/** Adds the silverfish of a wave to the list: the shoals get the same number of fish, the first ones one more. */
export function addSilverfish(group: SilverfishGroup, enemies: Enemy[]): void {
  const shoals = shoalsOf(group);
  for (let index = 0; index < group.count; index++) {
    const value = Math.sin((index + 1) * 12.9898) * 43758.5453;
    enemies.push({
      kind: "silverfish",
      id: enemies.length + 1,
      ...WAITING,
      prevX: WAITING.x,
      prevY: WAITING.y,
      hitPoints: SILVERFISH.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      shoal: index % shoals,
      behind: Math.floor(index / shoals) * SILVERFISH.gap,
      at: -1,
      phase: value - Math.floor(value),
      dull: false,
      aimX: 0,
      aimY: -1,
    });
  }
}

/** Moves one silverfish for one tick: on the way of its shoal. */
export function moveSilverfish(state: GameState, fish: Silverfish): void {
  const shoal = shoalOf(state, fish.shoal);
  if (shoal === undefined) return;
  if (shoal.state === "hidden") {
    fish.state = "waiting";
    fish.at = -1;
    return;
  }
  const goal = shoal.crawled - fish.behind;
  const fresh = fish.at < 0;
  fish.at = fresh ? goal : Math.min(goal, fish.at + CATCH_UP * TICK_SECONDS);
  const point = pointOfWay(shoal, fish.at);
  fish.x = point.x;
  fish.y = point.y - state.attacks.silverfish.drift;
  fish.aimX = point.dirX;
  fish.aimY = point.dirY;
  if (!fresh) return;
  setState(fish, "swimming");
  fish.prevX = fish.x;
  fish.prevY = fish.y;
}

/** True while it is out of the field: the bot does not aim at it. */
export function isSilverfishOut(fish: Silverfish): boolean {
  return Math.abs(fish.x) > FIELD.width / 2 || Math.abs(fish.y) > FIELD.height / 2;
}

/** The back half of its long body: it hurts, and a stone hits it there too. */
export function backOfSilverfish(fish: Silverfish): Circle[] {
  return [
    {
      x: fish.x - fish.aimX * BACK.behind,
      y: fish.y - fish.aimY * BACK.behind,
      radius: BACK.radius,
    },
  ];
}

/** A hit: under a part of its life, it loses its silver scales. Then it is dull, and its shoal gets slower. */
export function scalesFly(fish: Silverfish, events: SimEvent[]): void {
  if (fish.dull || fish.hitPoints > SILVERFISH.hitPoints * SILVERFISH.dullFrom) return;
  fish.dull = true;
  events.push({ type: "silverfish-scales", x: fish.x, y: fish.y });
}

import { roundSeconds } from "./enemy-helpers.ts";
import { CANDLES } from "../content/candles.ts";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import { bestPlace, nearestGrain } from "./bot-weather.ts";
import { burning, chandelierOf, crackOf, draftHalf, wheelTurn } from "./candles.ts";
import type { TrapFloor } from "./cellar-hazards-state.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf, distanceToLine } from "./geometry.ts";
import { trapFloorOf } from "./trap-chain.ts";
import type { GameState } from "./state.ts";
import { isOpen } from "./trap-ways.ts";

// What the bot does in the two hazard levels of the cellar (chapter 5): it fires at the traps and
// leads the paw of the mouse onto the giant one, and it keeps the candles alive.

/** Where the bot flies, and if it fires. */
type Plan = Point & { fire: boolean };

/** The height at which it waits under the traps and under the wheel. */
const LOW = -310;
/** It fires when its gun is this near under its target. */
const AIMED = 16;

const DODGE = [50, 90, 140, 200];

/** What a place costs because a thing on this way comes near it. */
function nearWay(from: Point, to: Point, at: Point, keep: number): number {
  const gap = distanceToLine({ from, to }, at);
  return gap < keep ? 60 + (keep - gap) * 4 : 0;
}

/** What a place costs in the level of the mousetraps: the paw, the baits, the open traps and the crickets. */
function trapCost(state: GameState, { traps, paws, speed }: TrapFloor, at: Point): number {
  let cost = 0;
  for (const paw of paws) {
    const keep = MOUSETRAPS.paw.radius + 42;
    const gap = distanceOf(paw, at);
    if (paw.phase === "lock" && gap < keep) cost += 700 + (keep - gap) * 6;
  }
  for (const { x, y, speedX, speedY } of state.drops)
    cost += nearWay({ x, y }, { x: x + speedX * 0.5, y: y + speedY * 0.5 }, at, 52);
  for (const trap of traps) {
    if (!isOpen(trap) || trap.kind === "giant") continue;
    const to =
      trap.phase === "hopping"
        ? { x: trap.toX, y: trap.toY - 70 }
        : { x: trap.x, y: trap.y - speed * 0.4 };
    cost += nearWay(trap, to, at, trap.phase === "hopping" ? 84 : 66);
  }
  for (const enemy of state.enemies) {
    if (enemy.kind !== "cricket") continue;
    const to = {
      x: enemy.x + Math.cos(enemy.aim) * 110,
      y: enemy.y + Math.sin(enemy.aim) * 110,
    };
    cost += nearWay(enemy, to, at, 76);
  }
  return cost;
}

/** The mousetraps: undefined in other levels. */
function playTraps(state: GameState): Plan | undefined {
  const floor = trapFloorOf(state);
  if (floor === null) return undefined;
  const { player } = state;
  const costOf = (at: Point) => trapCost(state, floor, at);
  // It fires at all that is over it.
  const targets = [
    ...floor.traps.filter((trap) => isOpen(trap) && trap.kind !== "giant"),
    ...state.enemies,
  ].filter(({ y }) => y > player.y + 60 && y < FIELD.height / 2 - 10);
  const fire = targets.some(({ x }) => Math.abs(x - player.x) < 40);
  if (costOf(player) > 0) return { ...bestPlace(player, DODGE, costOf), fire };
  // It leads the paw onto the giant trap.
  const giant = floor.traps.find(({ kind, phase }) => kind === "giant" && phase === "lying");
  if (giant !== undefined && floor.paws.some(({ phase }) => phase === "follow"))
    return { x: giant.x, y: giant.y - 80, fire };
  const grain = nearestGrain(state);
  if (grain !== undefined && distanceOf(grain, player) < 240 && costOf(grain) === 0)
    return { ...grain, fire };
  const next = targets.toSorted(
    (one, other) => Math.abs(one.x - player.x) - Math.abs(other.x - player.x),
  )[0];
  return { x: next?.x ?? player.x, y: LOW, fire };
}

/** The candles: undefined in other levels. */
function playCandles(state: GameState): Plan | undefined {
  const wheel = chandelierOf(state);
  if (wheel === null) return undefined;
  const { player } = state;
  const moths = state.enemies.filter(({ y }) => y < FIELD.height / 2);
  const costOf = (at: Point) => {
    let cost = 0;
    for (const { x, y, ticks } of wheel.drops) {
      const left = CANDLES.drop.fall - ticks * TICK_SECONDS;
      const gap = distanceOf({ x, y }, at);
      if (left < 1.3 && gap < 92) cost += 100 + (92 - gap) * 4;
    }
    for (const moth of moths) {
      const gap = distanceOf(moth, at);
      if (gap < 92) cost += (92 - gap) * 5;
    }
    return cost;
  };
  const lit = burning(state);
  const dead = wheel.candles.filter(({ flame }) => flame === 0);
  const aimed = (x: number, wide = AIMED) => Math.abs(x - player.x) < wide;
  const targets = [...moths, ...wheel.drops].filter(({ y }) => y > player.y);
  const fire = targets.some(({ x }) => aimed(x, 34));
  if (costOf(player) > 0) return { ...bestPlace(player, DODGE, costOf), fire };
  // A burning candle that comes by under a dead one: follow it, and fire through it.
  const speed = wheelTurn(wheel) * CANDLES.wheel.radius;
  const pair = lit
    .flatMap((one) =>
      dead
        .filter((other) => other.y > one.y + 40)
        .map((other) => ({ one, gap: Math.abs(other.x - one.x) })),
    )
    .toSorted((one, other) => one.gap - other.gap)[0];
  if (pair !== undefined && pair.gap < 60 + speed * 0.9 && pair.one.y > player.y + 40)
    return { x: pair.one.x, y: LOW, fire: aimed(pair.one.x, 24) };
  // A moth that beats its wings goes first.
  const worst = moths.toSorted((one, other) => rank(one, player) - rank(other, player))[0];
  const draft = wheel.drafts[0];
  if (draft !== undefined && worst?.state !== "fanning") {
    const crack = crackOf(draft);
    const hit = wheel.candles.some(
      ({ x, y, flame }) =>
        flame > 0 && Math.abs(y - draft.y) < draftHalf(Math.abs(crack.x - x)) + 60,
    );
    if (hit) return { x: crack.x - draft.side * 130, y: draft.y, fire };
  }
  if (worst !== undefined) return { x: worst.x, y: LOW, fire };
  const drop = wheel.drops.toSorted((one, other) => other.ticks - one.ticks)[0];
  if (drop !== undefined && drop.y > player.y + 60) return { x: drop.x, y: LOW, fire };
  const grain = nearestGrain(state);
  if (grain !== undefined && costOf(grain) === 0) return { ...grain, fire };
  return { x: Math.sin(roundSeconds(state)) * 60, y: LOW, fire };
}

/** A moth over a flame is more urgent than one that still flies. */
const rank = (moth: Point & { state: string }, player: Point) =>
  Math.abs(moth.x - player.x) + (moth.state === "fanning" ? 0 : 900);

/** What the bot does in the two hazard levels of the cellar, or undefined in other levels. */
export function fightCellar(state: GameState): Plan | undefined {
  return playTraps(state) ?? playCandles(state);
}

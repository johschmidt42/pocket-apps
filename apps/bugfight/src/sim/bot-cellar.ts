import { CANDLES } from "../content/candles.ts";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import { bestPlace, nearestGrain } from "./bot-weather.ts";
import { burning, candleSeconds, chandelierOf, crackOf, draftHalf, wheelTurn } from "./candles.ts";
import type { Trap } from "./cellar-hazards-state.ts";
import type { Point } from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf, distanceToLine } from "./geometry.ts";
import { towardNow, trapFloorOf } from "./mousetraps.ts";
import type { GameState } from "./state.ts";
import { isOpen, openTraps, predictChain } from "./trap-chains.ts";

// What the bot does in the two hazard levels of the cellar (chapter 5): it looks for the trap that sets off the longest
// chain, and it keeps the candles alive.

/** Where the bot flies, and if it fires. */
type Plan = Point & { fire: boolean };

/** The height at which it waits under the traps and under the wheel. */
const LOW = -310;
/** It needs this time to look at a new picture, as a person. */
const LOOK_SECONDS = 1;
/** It fires when its gun is this near under its target. */
const AIMED = 16;

const DODGE = [50, 90, 140, 200];

/** What a place costs because a thing on this way comes near it. */
function nearWay(from: Point, to: Point, at: Point, keep: number): number {
  const gap = distanceToLine({ from, to }, at);
  return gap < keep ? 60 + (keep - gap) * 4 : 0;
}

/** What a place costs in the level of the mousetraps: the baits, the open traps and the crickets. */
function trapCost(state: GameState, traps: readonly Trap[], at: Point): number {
  let cost = 0;
  for (const { x, y, speedX, speedY } of state.drops)
    cost += nearWay({ x, y }, { x: x + speedX * 0.5, y: y + speedY * 0.5 }, at, 52);
  for (const trap of traps) {
    if (!isOpen(trap)) continue;
    const to = trap.phase === "hopping" ? { x: trap.toX, y: trap.toY - 70 } : trap;
    cost += nearWay(trap, to, at, 84);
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

/** The trap that sets off the most others now, and how many. Only a trap that a stone from below reaches. */
export function bestStart(state: GameState): { trap: Trap; count: number } | null {
  const floor = trapFloorOf(state);
  if (floor === null) return null;
  const { wide, high, top, columns } = MOUSETRAPS.grid;
  const cellOf = ({ x, y }: Point) => ({
    column: Math.round(x / wide) + (columns - 1) / 2,
    row: Math.round((top - y) / high),
  });
  const lying = floor.traps.filter(({ phase }) => phase === "lying");
  const picture = {
    traps: lying.map((trap) => ({ kind: trap.kind, toward: towardNow(trap), ...cellOf(trap) })),
    jars: floor.jars.map(cellOf),
  };
  let best: { trap: Trap; count: number } | null = null;
  for (const index of openTraps(picture)) {
    const trap = lying[index];
    const count = predictChain(picture, index).length;
    if (trap !== undefined && count > (best?.count ?? 0)) best = { trap, count };
  }
  return best;
}

/** The mousetraps: undefined in other levels. */
function playTraps(state: GameState): Plan | undefined {
  const floor = trapFloorOf(state);
  if (floor === null) return undefined;
  const { player } = state;
  const costOf = (at: Point) => trapCost(state, floor.traps, at);
  const flying = state.drops.length > 0 || floor.traps.some(({ phase }) => phase === "snapped");
  const lying = floor.traps.filter(({ phase }) => phase === "lying");
  const settled = floor.phase === "set" && floor.ticks * TICK_SECONDS > LOOK_SECONDS + 0.9;
  // The targets that it may shoot at once: what comes at it.
  const loose = [
    ...floor.traps.filter(({ phase }) => phase === "hopping" || phase === "rattling"),
    ...state.enemies,
  ].filter(
    (one) => one.y > player.y + 40 && !lying.some((trap) => trap.y < one.y && beside(trap, one)),
  );
  const near = loose.toSorted(
    (one, other) => distanceOf(one, player) - distanceOf(other, player),
  )[0];
  const falls = floor.traps.some(({ phase }) => phase === "falling");
  const free =
    !flying && !falls && (lying.length === 0 || !lying.some((trap) => beside(trap, player)));
  const fireAtNear = free && loose.some((one) => Math.abs(one.x - player.x) < 34);
  if (costOf(player) > 0) return { ...bestPlace(player, DODGE, costOf), fire: fireAtNear };
  if (flying) return { x: player.x, y: player.y, fire: false };
  if (settled && lying.length > 0) {
    const best = bestStart(state);
    const all = best !== null && best.count >= lying.length;
    // It waits a moment for a lid that turns, but not for long.
    const waits = !all && lying.some(({ kind }) => kind === "lid") && floor.ticks < 700;
    if (best !== null && !waits) {
      const aimed = Math.abs(best.trap.x - player.x) < AIMED;
      return { x: best.trap.x, y: Math.min(best.trap.y - 150, LOW), fire: aimed };
    }
  }
  if (near !== undefined) return { x: near.x, y: LOW, fire: fireAtNear };
  const grain = nearestGrain(state);
  if (grain !== undefined && costOf(grain) === 0) return { ...grain, fire: false };
  return { x: player.x, y: LOW, fire: false };
}

const beside = (one: Point, other: Point) => Math.abs(one.x - other.x) < 60;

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
  return { x: Math.sin(candleSeconds(state)) * 60, y: LOW, fire };
}

/** A moth over a flame is more urgent than one that still flies. */
const rank = (moth: Point & { state: string }, player: Point) =>
  Math.abs(moth.x - player.x) + (moth.state === "fanning" ? 0 : 900);

/** What the bot does in the two hazard levels of the cellar, or undefined in other levels. */
export function fightCellar(state: GameState): Plan | undefined {
  return playTraps(state) ?? playCandles(state);
}

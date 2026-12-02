import { ANT_QUEEN as QUEEN, BEARER, type BearerGroup } from "../content/enemies.ts";
import { isQueenUntouchable } from "./antqueen.ts";
import { ABOVE_FIELD, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { AntQueen, Bearer, Enemy, GameState } from "./state.ts";

/**
 * The carriers of the queen of the ants: four small flying ants at the corners of her leaf. They follow her. A weapon
 * kills them: then she flies slower, and without carriers she falls (`antqueen.ts`). See `BEARER` in
 * `content/enemies.ts`.
 */

/** The corner of her leaf for a slot, from her middle. */
export function slotOf(slot: number): { x: number; y: number; depth: number } {
  const corner = BEARER.slots[slot];
  if (corner === undefined) throw new Error(`No corner ${String(slot)} of the leaf.`);
  return corner;
}

/** Adds her carriers at the start of the fight: they carry her from the top, one at each corner of her leaf. */
export function addBearers(group: BearerGroup, enemies: Enemy[]): void {
  for (let slot = 0; slot < group.count; slot++) {
    const corner = slotOf(slot);
    const at = { x: corner.x, y: ABOVE_FIELD + QUEEN.radius + corner.y };
    enemies.push({ ...newBearer(enemies.length + 1, slot, at, 0), state: "carrying" });
  }
}

/** A new carrier for a corner of her leaf: it flies in from `from` to its corner in `seconds`. */
export function newBearer(id: number, slot: number, from: Point, seconds: number): Bearer {
  return {
    kind: "bearer",
    id,
    x: from.x,
    y: from.y,
    prevX: from.x,
    prevY: from.y,
    hitPoints: BEARER.hitPoints,
    state: "arriving",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    slot,
    shielded: false,
    fromX: from.x,
    fromY: from.y,
    arriveTicks: Math.max(ticksOf(seconds), 1),
  };
}

/** The queen in the field, or undefined. */
function queenOf(state: GameState): AntQueen | undefined {
  return state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen");
}

/** Her carriers that carry her or come to her: not the ones that fly away. */
export function bearersOf(state: GameState): Bearer[] {
  return state.enemies.filter(
    (enemy): enemy is Bearer => enemy.kind === "bearer" && enemy.state !== "fleeing",
  );
}

/** Moves one carrier for one tick: it follows her. Without her, it flies up and away. */
export function moveBearer(state: GameState, bearer: Bearer): void {
  const queen = queenOf(state);
  bearer.shielded = queen !== undefined && isQueenUntouchable(queen);
  if (queen === undefined || bearer.state === "fleeing") {
    if (bearer.state !== "fleeing") setState(bearer, "fleeing");
    bearer.y += BEARER.fleeSpeed * TICK_SECONDS;
    return;
  }
  const corner = slotOf(bearer.slot);
  const to = { x: queen.x + corner.x, y: queen.y + corner.y };
  if (bearer.state === "arriving") {
    const part = Math.min(bearer.stateTicks / bearer.arriveTicks, 1);
    const ease = 1 - (1 - part) ** 3;
    bearer.x = bearer.fromX + (to.x - bearer.fromX) * ease;
    bearer.y = bearer.fromY + (to.y - bearer.fromY) * ease;
    if (part >= 1) setState(bearer, "carrying");
    return;
  }
  bearer.x = to.x;
  bearer.y = to.y;
  const rush = queen.state === "aiming" || queen.state === "ramming";
  const wanted = rush ? "rushing" : "carrying";
  if (bearer.state !== wanted) setState(bearer, wanted);
}

/** True when a carrier that flies away is out of the field: it is gone, with no loot. */
export function isBearerGone(bearer: Bearer): boolean {
  return bearer.state === "fleeing" && bearer.y > ABOVE_FIELD + BEARER.radius;
}

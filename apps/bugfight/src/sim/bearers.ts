import { ANT_QUEEN as QUEEN, BEARER, type BearerGroup } from "../content/enemies.ts";
import { ABOVE_FIELD, setState, type Point } from "./enemy-helpers.ts";
import { TICK_SECONDS } from "./field.ts";
import type { AntQueen, Bearer, Enemy, GameState } from "./state.ts";

/**
 * The carriers of the queen of the ants: four small flying ants in armor at the rim of her seat, the cap of an acorn.
 * They follow her.
 * A weapon kills them, but only with many hits: then she flies slower, and without carriers she falls
 * (`antqueen.ts`). See `BEARER` in `content/enemies.ts`.
 */

/** The place of a slot at the rim of her cap, from her middle. */
export function slotOf(slot: number): { x: number; y: number; depth: number } {
  const corner = BEARER.slots[slot];
  if (corner === undefined) throw new Error(`No place ${String(slot)} at the rim of the cap.`);
  return corner;
}

/** Adds her carriers at the start of the fight: they carry her from the top, one at each place at the rim of her cap. */
export function addBearers(group: BearerGroup, enemies: Enemy[]): void {
  const queen = { x: 0, y: ABOVE_FIELD + QUEEN.radius };
  for (let slot = 0; slot < group.count; slot++) {
    enemies.push(newBearer(enemies.length + 1, slot, queen));
  }
}

/** A new carrier at its place at the rim of her cap, for the queen at `queen`. */
export function newBearer(id: number, slot: number, queen: Point): Bearer {
  const corner = slotOf(slot);
  const x = queen.x + corner.x;
  const y = queen.y + corner.y;
  return {
    kind: "bearer",
    id,
    x,
    y,
    prevX: x,
    prevY: y,
    hitPoints: BEARER.hitPoints,
    state: "carrying",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    slot,
    shielded: false,
  };
}

/** The queen in the field, or undefined. */
function queenOf(state: GameState): AntQueen | undefined {
  return state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen");
}

/** Her carriers that carry her: not the ones that fly away. */
export function bearersOf(state: GameState): Bearer[] {
  return state.enemies.filter(
    (enemy): enemy is Bearer => enemy.kind === "bearer" && enemy.state !== "fleeing",
  );
}

/** Moves one carrier for one tick: it follows her. Without her, it flies up and away. */
export function moveBearer(state: GameState, bearer: Bearer): void {
  const queen = queenOf(state);
  if (queen === undefined || bearer.state === "fleeing") {
    if (bearer.state !== "fleeing") setState(bearer, "fleeing");
    bearer.y += BEARER.fleeSpeed * TICK_SECONDS;
    return;
  }
  // Its place at the rim of her cap, turned with her tilt.
  const corner = slotOf(bearer.slot);
  const cos = Math.cos(queen.tilt);
  const sin = Math.sin(queen.tilt);
  bearer.x = queen.x + corner.x * cos - corner.y * sin;
  bearer.y = queen.y + corner.x * sin + corner.y * cos;
  const rush = queen.state === "aiming" || queen.state === "ramming";
  const wanted = rush ? "rushing" : "carrying";
  if (bearer.state !== wanted) setState(bearer, wanted);
}

/** True when a carrier that flies away is out of the field: it is gone, with no loot. */
export function isBearerGone(bearer: Bearer): boolean {
  return bearer.state === "fleeing" && bearer.y > ABOVE_FIELD + BEARER.radius;
}

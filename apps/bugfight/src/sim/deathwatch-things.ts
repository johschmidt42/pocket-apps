import { DEATHWATCH as BOSS, DEATHWATCH_PART as PART } from "../content/deathwatch.ts";
import { BUNG, outOf, toField } from "./deathwatch-barrel.ts";
import { discAt } from "./deathwatch-flight.ts";
import { joinFight, type Point } from "./enemy-helpers.ts";
import type { DeathwatchBarrel, DeathwatchPart, GameState } from "./state.ts";

/** The things of the fight with the Deathwatch (`deathwatch.ts`) as they come into the field: its barrel, the two hands of
 * its clock, its cork and the disc of its pendulum. What they do is in `deathwatch-parts.ts`. */

/** A thing at a place. */
export function newPart(
  role: DeathwatchPart["role"],
  at: Point,
  more: Partial<DeathwatchPart> = {},
): DeathwatchPart {
  return {
    kind: "deathwatchpart",
    id: 0,
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    hitPoints: PART.hitPoints,
    state: "ready",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    role,
    struck: null,
    turn: 0,
    speedX: 0,
    speedY: 0,
    bounces: 0,
    side: 1,
    length: 0,
    swings: 0,
    wide: 1,
    ...more,
  };
}

/** The cork shoots out of the bung. */
export function shootCork(state: GameState, barrel: DeathwatchBarrel): void {
  const { speed, hitPoints } = BOSS.cork;
  const away = outOf(barrel, BUNG);
  joinFight(state, [
    newPart("cork", toField(barrel, BUNG), {
      state: "there",
      hitPoints,
      speedX: away.x * speed,
      speedY: away.y * speed,
    }),
  ]);
}

/** The two hands of the clock. They do not hurt until the clock goes. */
export function dropHands(state: GameState): void {
  const { x, y } = BOSS.clock;
  joinFight(state, [newPart("long", { x, y }), newPart("short", { x, y })]);
}

/** The pendulum comes down from the vault. It swings wider and wider. */
export function hangPendulum(state: GameState): void {
  joinFight(state, [newPart("disc", discAt(0, 60), { length: 60, wide: 0.1, side: 1 })]);
}

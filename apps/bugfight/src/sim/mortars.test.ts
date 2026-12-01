import { describe, expect, test } from "vitest";
import { MORTAR } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { flightOf } from "./mortars.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState, type Mortar } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const mortarsOf = (state: GameState): Mortar[] =>
  state.enemies.filter((enemy): enemy is Mortar => enemy.kind === "mortar");

/** A game with the row of mortar beetles. Nothing can hurt Seven. */
function game(): GameState {
  const state = createState(1, WAVES.mortars);
  state.player.immortal = true;
  return state;
}

describe("the mortar beetles", () => {
  test("float in a row as the bombardiers, tougher than them", () => {
    const state = game();
    expect(mortarsOf(state)).toHaveLength(WAVES.mortars.mortars!.count);
    expect(mortarsOf(state).every((mortar) => mortar.hitPoints === MORTAR.hitPoints)).toBe(true);
  });

  test("lob a hot bubble to the place of Seven; it flies straight there and bursts into a ring of drops", () => {
    const state = game();
    state.player.x = -300;
    runUntil(state, () => state.shells.length > 0);
    const [shell] = state.shells;
    expect(shell!.targetX).toBe(-300);
    expect(shell!.targetY).toBe(state.player.y);
    // Seven moves away: the bubble keeps its target.
    state.player.x = 300;
    runUntil(state, () => flightOf(shell!) > 0.5, MORTAR.shellSeconds);
    // On the line from its start to its target.
    const along = (shell!.x - shell!.startX) / (shell!.targetX - shell!.startX);
    expect((shell!.y - shell!.startY) / (shell!.targetY - shell!.startY)).toBeCloseTo(along, 6);
    const drops = state.drops.length;
    runUntil(state, () => !state.shells.includes(shell!), MORTAR.shellSeconds);
    expect(state.drops.length - drops).toBeGreaterThanOrEqual(MORTAR.burstDrops);
    const ring = state.drops.slice(-MORTAR.burstDrops);
    expect(
      ring.every((drop) => Math.round(Math.hypot(drop.speedX, drop.speedY)) === MORTAR.dropSpeed),
    ).toBe(true);
  });

  test("a bubble after the end of the game bursts with no drops", () => {
    const state = game();
    runUntil(state, () => state.shells.length > 0);
    state.over = "won";
    state.drops = [];
    for (let tick = 0; tick < (MORTAR.shellSeconds + 0.1) * TICKS_PER_SECOND; tick++)
      step(state, NO_INPUT);
    expect(state.shells).toHaveLength(0);
    expect(state.drops).toHaveLength(0);
  });
});

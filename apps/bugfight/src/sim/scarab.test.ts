import { expect, test } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { isTalismanOn } from "./talisman-signs.ts";
import { wearTalismans } from "./upgrades.ts";

/** A game with one ant far away. Seven has one spot and wears the amulet. */
function lastSpot(): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1 } });
  wearTalismans(state.player, ["scarab"]);
  state.player.spots = 1;
  return state;
}

/** A shot at this place that does not move. */
function shotAt(state: GameState, x: number, y: number): void {
  state.drops.push({ x, y, prevX: x, prevY: y, speedX: 0, speedY: 0, radius: 8 });
}

test("the scarab amulet saves Seven one time: with 2 spots, safe for 3 seconds, and without the shots near him", () => {
  const state = lastSpot();
  const { player } = state;
  expect(isTalismanOn(state, "scarab")).toBe(true);
  shotAt(state, player.x, player.y);
  shotAt(state, player.x + 200, player.y);
  const events = step(state, NO_INPUT);
  expect(events).toContainEqual({ type: "player-hit" });
  expect(events).toContainEqual({ type: "scarab-saved", x: player.x, y: player.y });
  expect(events).not.toContainEqual({ type: "player-died" });
  expect(state.over).toBeNull();
  expect(player.spots).toBe(TALISMAN.scarab.spots);
  expect(state.drops).toHaveLength(0);
  expect(isTalismanOn(state, "scarab")).toBe(false);

  // The shield holds for 3 seconds.
  for (let tick = 0; tick < 2.8 * TICKS_PER_SECOND; tick++) {
    shotAt(state, player.x, player.y);
    step(state, NO_INPUT);
  }
  expect(player.spots).toBe(TALISMAN.scarab.spots);

  // The second time, he dies.
  Object.assign(player, { spots: 1, shieldTicks: 0, safeTicks: 0 });
  shotAt(state, player.x, player.y);
  expect(step(state, NO_INPUT)).toContainEqual({ type: "player-died" });
  expect(state.over).toBe("lost");
});

test("without the amulet, the last spot is the last one", () => {
  const state = lastSpot();
  wearTalismans(state.player, []);
  shotAt(state, state.player.x, state.player.y);
  expect(step(state, NO_INPUT)).toContainEqual({ type: "player-died" });
});

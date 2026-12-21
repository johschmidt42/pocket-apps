import { describe, expect, test } from "vitest";
import { FROGHOPPER, FUNGUS_GNAT } from "../content/pests.ts";
import { WAVES } from "../content/waves.ts";
import { fightPests, pestZones } from "./bot-pests.ts";
import { FIELD } from "./field.ts";
import { createState, type GameState } from "./state.ts";
import { runUntil } from "./testing.ts";

function game(wave = WAVES.fungusgnats): GameState {
  const state = createState(1, wave);
  state.player.immortal = true;
  return state;
}

describe("the bot and the fungus gnats", () => {
  test("has nothing to do without them, or while all are in the soil and no column comes", () => {
    expect(fightPests(game(WAVES.mosquitoes), { x: 0, y: 0 })).toBeUndefined();
    expect(fightPests(game(), { x: 0, y: 0 })).toBeUndefined();
  });

  test("stays far under their rows", () => {
    const state = game();
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "rising"), 3);
    const { top } = WAVES.fungusgnats.fungusgnats!;
    const want = fightPests(state, { x: 0, y: 200 })!;
    expect(want.y).toBeLessThan(top - (FUNGUS_GNAT.rows - 1) * FUNGUS_GNAT.rowGap - 300);
    expect(fightPests(state, { x: 0, y: -300 })!.y).toBe(-300);
  });

  test("gets out of the lane of a column, to its own side, or to the other side at the edge", () => {
    const state = game();
    runUntil(state, () => state.attacks.fungusgnat.columns.length > 0, 2);
    const [column] = state.attacks.fungusgnat.columns;
    state.player.x = column!.x + 10;
    const want = fightPests(state, { x: column!.x, y: -140 })!;
    expect(want.x).toBeGreaterThan(column!.x + FUNGUS_GNAT.rise.sway);
    column!.x = FIELD.width / 2 - 80;
    state.player.x = column!.x + 10;
    expect(fightPests(state, { x: column!.x, y: -140 })!.x).toBeLessThan(column!.x);
  });
});

describe("the zones of the pests", () => {
  test("the goal of a pounce", () => {
    const state = game(WAVES.froghoppers);
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "sitting"), 8);
    expect(pestZones(state)).toHaveLength(0);
    state.attacks.froghopper.pounceTicks = 0;
    runUntil(state, () => pestZones(state).length > 0, 4);
    const [zone] = pestZones(state);
    expect(zone!.radius).toBeGreaterThan(FROGHOPPER.radius);
    expect(Math.hypot(zone!.x - state.player.x, zone!.y - state.player.y)).toBeLessThan(5);
  });

  test("under a cloud of whiteflies that gathers, and where it sinks", () => {
    const state = game(WAVES.whiteflies);
    const sinking = () =>
      state.attacks.whitefly.clouds.find((cloud) => cloud.state === "gathering");
    runUntil(state, () => sinking() !== undefined, 10);
    const [zone] = pestZones(state);
    expect(zone).toMatchObject({ x: sinking()!.x, y: state.player.y });
    const cloud = sinking()!;
    runUntil(state, () => cloud.state === "sinking", 2);
    expect(pestZones(state)[0]).toMatchObject({ x: cloud.goalX, y: cloud.goalY });
  });
});

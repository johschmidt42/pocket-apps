import { describe, expect, test } from "vitest";
import { WAVES, type Wave } from "../content/waves.ts";
import { fightHoppers } from "./bot-hoppers.ts";
import { createState, type GameState } from "./state.ts";
import { runUntil } from "./testing.ts";

const WANT = { x: 0, y: -140 };
function game(wave: Wave): GameState {
  const state = createState(1, wave);
  state.player.immortal = true;
  state.player.y = -140;
  return state;
}

describe("the bot with the locusts and the click beetles", () => {
  test("has nothing to do without them", () => {
    expect(fightHoppers(game(WAVES.ants), WANT, 700)).toBeUndefined();
  });

  test("goes where it wants while nothing comes near", () => {
    expect(fightHoppers(game(WAVES.locusts), { x: 90, y: -140 }, 700)).toMatchObject({
      x: 90,
      y: -140,
      fire: true,
    });
  });

  test("gets off the line of a shot and of a dive", () => {
    const state = game(WAVES.clickbeetles);
    state.drops.push({
      ...{ x: 0, y: -40, prevX: 0, prevY: -40, speedX: 0, speedY: -340, radius: 8 },
    });
    const place = fightHoppers(state, WANT, 700)!;
    expect(Math.hypot(place.x - WANT.x, place.y - WANT.y)).toBeGreaterThan(20);
    state.drops = [];
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "diving"), 6);
    const diver = state.enemies.find((enemy) => enemy.state === "diving")!;
    Object.assign(diver, { x: 0, y: 40, aimX: 0, aimY: -1 });
    const away = fightHoppers(state, WANT, 700)!;
    expect(Math.abs(away.x)).toBeGreaterThan(20);
  });

  test("flies under a click beetle on its back", () => {
    const state = game(WAVES.clickbeetles);
    for (const enemy of state.enemies.slice(0, 2)) Object.assign(enemy, { state: "lying", y: 100 });
    Object.assign(state.enemies[0]!, { x: 300 });
    Object.assign(state.enemies[1]!, { x: 180 });
    expect(fightHoppers(state, WANT, 700)!.x).toBeGreaterThan(100);
  });
});

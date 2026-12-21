import { swivelLimitOf } from "../content/barrel-aims.ts";
import { expect, it } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";
import { TICK_SECONDS } from "./field.ts";

it("turns the swivel barrels and the stones to the side of the flight, and back when Seven stops", () => {
  const state = createState(1, { ants: FIRST_ANTS });
  state.player.swivelLimit = swivelLimitOf("swivel");
  const fly = (moveX: number, ticks: number) => {
    for (let tick = 0; tick < ticks; tick++)
      step(state, { ...NO_INPUT, fire: true, moveX: moveX * TICK_SECONDS });
  };
  const angle = () => (state.player.swivel * 180) / Math.PI;
  const stoneAngle = () => {
    const last = state.seeds.at(-1)!;
    return (Math.atan2(last.speedX, last.speedY) * 180) / Math.PI;
  };
  fly(900, 40);
  expect(angle()).toBeGreaterThan(15);
  expect(stoneAngle()).toBeGreaterThan(10);
  fly(-900, 40);
  expect(angle()).toBeLessThan(-15);
  fly(0, 60);
  expect(Math.abs(angle())).toBeLessThan(1);
});

it("turns the barrels back to straight up when the setting changes to straight in a game", () => {
  const state = createState(1, { ants: FIRST_ANTS });
  state.player.swivelLimit = swivelLimitOf("swivel");
  for (let tick = 0; tick < 40; tick++) step(state, { ...NO_INPUT, moveX: 900 * TICK_SECONDS });
  expect(state.player.swivel).toBeGreaterThan(0.2);
  state.player.swivelLimit = 0;
  for (let tick = 0; tick < 60; tick++) step(state, { ...NO_INPUT, moveX: 900 * TICK_SECONDS });
  expect(Math.abs(state.player.swivel)).toBeLessThan(0.01);
});

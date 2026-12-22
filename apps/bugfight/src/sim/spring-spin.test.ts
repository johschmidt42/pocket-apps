import { expect, test } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { NO_INPUT } from "./input.ts";
import { SPIN_TICKS, spinOf } from "./spring-spin.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { magazineOfPlayer } from "./upgrades.ts";

test("the whirl spring fires a full drum all around Seven, one time around, and leaves the drum empty", () => {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
  state.player.special = "spring";
  state.player.immortal = true;
  expect(spinOf(state, 0)).toBe(0);
  const stones = magazineOfPlayer("seeds", state.player).rounds;
  const events: SimEvent[] = step(state, { ...NO_INPUT, special: true });
  const seeds = new Set(state.seeds);
  let turned = 0;
  for (let tick = 0; tick < SPIN_TICKS + 5; tick++) {
    events.push(...step(state, NO_INPUT));
    for (const seed of state.seeds) seeds.add(seed);
    turned = Math.min(turned, spinOf(state, 0));
  }
  const spun = [...seeds].filter((seed) => seed.spun === true);
  expect(spun).toHaveLength(stones);
  // To the right and to the left, up and down.
  expect(spun.some(({ speedX }) => speedX > 500) && spun.some(({ speedX }) => speedX < -500)).toBe(
    true,
  );
  expect(spun.some(({ speedY }) => speedY > 500) && spun.some(({ speedY }) => speedY < -500)).toBe(
    true,
  );
  expect(turned).toBeLessThan(-Math.PI);
  expect(state.springSpin).toBeNull();
  expect(state.player.gauges.seeds.locked).toBe(true);
  expect(events.map(({ type }) => type)).toEqual(
    expect.arrayContaining(["spring-burst", "drum-empty"]),
  );
});

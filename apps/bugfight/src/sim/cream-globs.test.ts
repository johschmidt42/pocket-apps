import { expect, test } from "vitest";
import { CREAM_GLOB } from "../content/flylord.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { globPart, moveGlobs, newGlob, splashRing } from "./cream-globs.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { flylordOf } from "./flylord.ts";
import { createState } from "./state.ts";

test("a blob lands in the field, bursts one time into drops of cream, and is gone", () => {
  const state = createState(1, BOSS_WAVES.flylord);
  const boss = flylordOf(state)!;
  const glob = newGlob({ x: 0, y: 200 }, { x: 5000, y: -5000 });
  expect(glob).toMatchObject({ toX: 740, toY: -390 });
  boss.globs = [glob];
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticksOf(CREAM_GLOB.flightSeconds) + 20; tick++)
    moveGlobs(state, boss, events);
  expect(globPart(glob)).toBe(1);
  expect(events).toEqual([{ type: "flylord-splat", x: 740, y: -390 }]);
  expect(state.drops).toHaveLength(CREAM_GLOB.drops);
  expect(state.drops.every(({ look }) => look === "cream")).toBe(true);
  expect(boss.globs).toEqual([]);
});

test("a splash flies to all sides, away from its middle", () => {
  const state = createState(1, BOSS_WAVES.flylord);
  splashRing(state, { x: 10, y: 20 }, 8, 100, 12, 50, 0);
  expect(state.drops).toHaveLength(8);
  for (const { x, y, speedX, speedY } of state.drops) {
    expect(Math.hypot(x - 10, y - 20)).toBeCloseTo(50);
    expect((x - 10) * speedX + (y - 20) * speedY).toBeCloseTo(5000);
  }
});

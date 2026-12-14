import { beforeEach, expect, test, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type FlySwarm } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createFruitfliesView, dangerOf } from "./fruitflies-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas.
  const context = new Proxy({}, { get: () => vi.fn(), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

test("shows each fly of the cloud in the field, and a dead one for a moment", () => {
  const view = createFruitfliesView();
  const state = createState(1, WAVES.fruitflies);
  view.update(state, 0, 0.016, []);
  // All flies wait at the side: it draws only the one of size 0 that gets the graphics card ready.
  expect(view.object.count).toBe(1);
  while (state.tick < 240) step(state, NO_INPUT);
  view.update(state, 0.5, 0.016, []);
  expect(view.object.count).toBe(60);
  const [first] = state.enemies.splice(0, 1);
  const died = { type: "enemy-died", id: first!.id, kind: "fruitfly", x: 0, y: 0 } as const;
  // Another kind has its own figure.
  view.update(state, 0.5, 0.016, [died, { ...died, kind: "housefly" }]);
  expect(view.object.count).toBe(60);
  view.update(state, 0.5, 1, []);
  view.update(state, 0.5, 0.016, []);
  expect(view.object.count).toBe(59);
  // A frightened cloud trembles.
  for (const swarm of state.attacks.fruitfly.swarms) swarm.frightened = true;
  view.update(state, 0.5, 0.016, [died]);
  expect(view.object.count).toBe(60);
  view.reset();
  view.update(state, 0.5, 0.016, []);
  expect(view.object.count).toBe(59);
  view.dispose();
});

test("a cloud glows while it makes its shape, blinks in its warning, and glows in its attack", () => {
  const swarm = { phase: "resting", ticks: 6 } as FlySwarm;
  expect(dangerOf(undefined)).toEqual({ glow: 0, flash: 0 });
  expect(dangerOf(swarm)).toEqual({ glow: 0, flash: 0 });
  const gathering = dangerOf({ ...swarm, phase: "gathering" });
  const warning = dangerOf({ ...swarm, phase: "warning" });
  expect(gathering.flash).toBe(0);
  expect(warning.flash).toBeGreaterThan(0.5);
  expect(warning.glow).toBeGreaterThan(gathering.glow);
  expect(dangerOf({ ...swarm, phase: "striking" }).glow).toBeGreaterThan(gathering.glow);
});

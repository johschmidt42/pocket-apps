import { InstancedMesh, type Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { CELLAR_LAMPS } from "../content/lamps.ts";
import { WAVES } from "../content/waves.ts";
import { hurt } from "../sim/hits.ts";
import { flare } from "../sim/lamps.ts";
import { createState, type GameState } from "../sim/state.ts";
import { runFor, runUntil } from "../sim/testing.ts";
import { createMealmothsView } from "./mealmoths-view.ts";
import { BODY_POINTS, createSilverfishBodies } from "./silverfish-body.ts";
import { halfAt } from "./silverfish-painter.ts";
import { createSilverfishView } from "./silverfish-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas.
  const context = new Proxy(
    {},
    { get: () => vi.fn(() => ({ addColorStop: vi.fn() })), set: () => true },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

function game(choice: "mealmoths" | "silverfish", lamps = true): GameState {
  const wave = WAVES[choice];
  const state = createState(1, lamps ? { ...wave, lamps: CELLAR_LAMPS.vault } : wave);
  state.player.immortal = true;
  return state;
}

/** The number of the pictures or of the points of a mesh. An empty batch has one picture. */
function countOf(groups: Object3D[], name: string): number {
  const mesh = groups.map((group) => group.getObjectByName(name)).find((one) => one !== undefined);
  if (mesh instanceof InstancedMesh) return mesh.count;
  return (mesh as Mesh).geometry.drawRange.count;
}

describe("the picture of the meal moths", () => {
  test("draws each moth, its shining eyes in the dark, and the dust of a line with its rim", () => {
    const view = createMealmothsView();
    const count = (name: string) => countOf([view.object, view.dust], name);
    const state = game("mealmoths");
    view.update(state, 0, 0.016, []);
    expect(count("mealmoth-swarm")).toBe(1);
    runUntil(state, () => state.enemies.every((enemy) => enemy.state !== "waiting"), 5);
    view.update(state, 0.5, 0.016, []);
    expect(count("mealmoth-swarm")).toBeGreaterThan(30);
    expect(count("mealmoth-swarm")).toBeLessThanOrEqual(60);
    runUntil(state, () => state.attacks.mealmoth.dust.length > 12, 9);
    view.update(state, 0.5, 0.016, []);
    // A rim and a puff.
    expect(count("mealmoth-puffs")).toBeGreaterThan(state.attacks.mealmoth.dust.length);
    flare(state.lamps[0]!, []);
    for (const lamp of state.lamps) flare(lamp, []);
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "lured"), 2);
    view.update(state, 0.5, 0.016, []);
    for (const lamp of state.lamps) lamp.flareTicks = Math.min(lamp.flareTicks, 1);
    runFor(state, 0.1);
    view.update(state, 0.5, 0.016, []);
    expect(count("mealmoth-lights")).toBe(1);
    view.dispose();
  });

  test("a hit puffs scales out of the wings, and a dead moth falls for a moment", () => {
    const view = createMealmothsView();
    const count = (name: string) => countOf([view.object, view.dust], name);
    const state = game("mealmoths", false);
    runUntil(state, () => state.enemies.every((enemy) => enemy.state !== "waiting"), 5);
    state.attacks.mealmoth.dust = [];
    view.update(state, 0.5, 0.016, []);
    // In the garden: the moths, and the eyes of the six leaders with their light.
    expect(count("mealmoth-swarm")).toBe(36);
    expect(count("mealmoth-lights")).toBe(6);
    const leader = state.enemies.find((enemy) => enemy.kind === "mealmoth" && enemy.moon)!;
    hurt(state, leader, 1, []);
    const at = { id: leader.id, kind: "mealmoth", x: 0, y: 0 } as const;
    view.update(state, 0.5, 0.016, [
      { type: "enemy-hit", ...at },
      { type: "enemy-hit", ...at, id: 999 },
      { type: "enemy-hit", ...at, kind: "ant" },
      { type: "enemy-died", ...at },
      { type: "enemy-died", ...at, kind: "ant" },
    ]);
    // Two puffs with 4 scales each, and the moth that falls.
    expect(count("mealmoth-puffs")).toBe(2);
    expect(count("mealmoth-swarm")).toBe(36 + 8 + 1);
    for (let picture = 0; picture < 5; picture++) view.update(state, 0.5, 0.4, []);
    expect(count("mealmoth-swarm")).toBe(36);
    view.update(state, 0.5, 0.016, [{ type: "enemy-died", ...at }]);
    view.reset();
    view.update(state, 0.5, 0.016, []);
    expect(count("mealmoth-swarm")).toBe(36);
    view.dispose();
  });
});

describe("the picture of the silverfish", () => {
  test("its body is a drop: broad behind the head, narrow at the tail", () => {
    expect(halfAt(0.3)).toBeGreaterThan(halfAt(0.05));
    expect(halfAt(1)).toBeLessThan(halfAt(0.3) / 4);
  });

  test("draws a band for each fish, and the glitter in the lane of a rush", () => {
    const view = createSilverfishView();
    const count = (name: string) => countOf([view.object, view.floor], name);
    const perFish = (BODY_POINTS - 1) * 6;
    const state = game("silverfish");
    view.update(state, 0, 0.016, []);
    expect(count("silverfish-bodies")).toBe(0);
    state.attacks.silverfish.ticks = 1e6;
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "swimming"), 5);
    view.update(state, 0.5, 0.016, []);
    expect(count("silverfish-bodies")).toBe(10 * perFish);
    const wake = count("silverfish-glints");
    expect(wake).toBeGreaterThan(30);
    expect(count("silverfish-grooves")).toBe(0);
    for (const axis of ["x", "y"] as const) {
      state.attacks.silverfish.ticks = 0;
      const warning = () =>
        state.attacks.silverfish.shoals.some(
          (shoal) => shoal.lane?.axis === axis && shoal.state === "warning" && shoal.ticks > 40,
        );
      runUntil(state, warning, 25);
      view.update(state, 0.5, 0.016, []);
      expect(count("silverfish-glints")).toBeGreaterThan(wake + 30);
      expect(count("silverfish-grooves")).toBeGreaterThan(100);
    }
    runUntil(
      state,
      () => state.attacks.silverfish.shoals.some(({ state: s }) => s === "rushing"),
      2,
    );
    view.update(state, 0.5, 0.016, []);
    view.dispose();
  });

  test("a dead fish melts where it was, also a dull one", () => {
    const view = createSilverfishView();
    const bodies = () => countOf([view.object], "silverfish-bodies") / ((BODY_POINTS - 1) * 6);
    const state = game("silverfish", false);
    state.attacks.silverfish.ticks = 1e6;
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "swimming"), 5);
    for (const enemy of state.enemies) Object.assign(enemy, { dull: enemy.id < 4 });
    view.update(state, 0.5, 0.016, []);
    const [first] = state.enemies.splice(0, 1);
    const at = { id: first!.id, kind: "silverfish", x: first!.x, y: first!.y } as const;
    view.update(state, 0.5, 0.016, [
      { type: "enemy-hit", ...at, id: state.enemies[0]!.id },
      { type: "enemy-died", ...at },
      { type: "enemy-died", ...at, id: 999 },
      { type: "enemy-died", ...at, kind: "ant" },
    ]);
    expect(bodies()).toBe(10);
    for (let picture = 0; picture < 4; picture++) view.update(state, 0.5, 0.4, []);
    expect(bodies()).toBe(9);
    view.reset();
    view.update(state, 0.5, 0.016, [{ type: "enemy-died", ...at, id: state.enemies[0]!.id }]);
    expect(bodies()).toBe(9);
    view.dispose();
  });

  test("the mesh of the bodies draws only as many fish as it has room for", () => {
    const bodies = createSilverfishBodies(1);
    const points = Array.from({ length: BODY_POINTS }, (_, x) => ({ x, y: 0, sideX: 0, sideY: 4 }));
    const look = { dull: false, flash: 0, danger: 0, dark: 0, alpha: 1, gleam: 0.5 };
    bodies.begin();
    bodies.add(points, look);
    bodies.add(points, look);
    bodies.end();
    expect(bodies.object.geometry.drawRange.count).toBe((BODY_POINTS - 1) * 6);
    bodies.dispose();
  });
});

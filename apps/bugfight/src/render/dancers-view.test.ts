import { InstancedMesh, type Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createState, type Damselfly, type GameState, type Mayfly } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createDamselflyMarksView } from "./damselfly-marks-view.ts";
import { createMayfliesView } from "./mayflies-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas.
  const context = new Proxy(
    {},
    { get: () => vi.fn(() => ({ addColorStop: vi.fn() })), set: () => true },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

function game(choice: "damselflies" | "mayflies"): GameState {
  const state = createState(1, WAVES[choice]);
  state.player.immortal = true;
  return state;
}

/** The number of the pictures in a batch, or of the points of the lines. */
function countOf(object: Object3D, name: string): number {
  const mesh = object.getObjectByName(name);
  return mesh instanceof InstancedMesh ? mesh.count : (mesh as Mesh).geometry.drawRange.count;
}

describe("the picture of the mayflies", () => {
  const swarm = (view: ReturnType<typeof createMayfliesView>) =>
    countOf(view.object, "mayfly-swarm");

  test("draws each mayfly, a light around a bright one, and the empty skins", () => {
    const view = createMayfliesView();
    const state = game("mayflies");
    view.update(state, 0, 0.016, []);
    expect(swarm(view)).toBe(1);
    const flies = state.enemies as Mayfly[];
    runUntil(state, () => flies.every(({ state: s }) => s !== "waiting" && s !== "rising"), 8);
    view.update(state, 0.5, 0.016, []);
    expect(swarm(view)).toBe(36);
    flies[0]!.bright = true;
    Object.assign(flies[1]!, { state: "moulting", stateTicks: 1 });
    const skin = { x: 0, y: 0, prevX: 0, prevY: 0, startX: 0, age: 600, look: 0.3 };
    state.attacks.mayfly.skins = [skin];
    view.update(state, 0.5, 0.016, []);
    view.update(state, 0.5, 0.3, []);
    expect(swarm(view)).toBe(38);
    view.dispose();
  });

  test("shows the marks of the falls, and the ball of light", () => {
    const view = createMayfliesView();
    const state = game("mayflies");
    const names = new Set<string>();
    runUntil(
      state,
      () => {
        if (state.tick % 30 === 0) view.update(state, 0.5, 0.25, []);
        for (const enemy of state.enemies) names.add(enemy.state);
        return names.has("climbing") && state.enemies.some((enemy) => enemy.state === "hanging");
      },
      12,
    );
    view.update(state, 0.5, 0.016, []);
    expect(countOf(view.water, "mayfly-marks")).toBeGreaterThan(1);
    state.enemies.splice(5);
    runUntil(state, () => state.attacks.mayfly.ball !== null, 6);
    state.attacks.mayfly.skins = [];
    view.update(state, 0.5, 0.016, []);
    // Five mayflies with their lights, and the large light.
    expect(swarm(view)).toBe(11);
    expect(countOf(view.water, "mayfly-marks")).toBe(1);
    view.dispose();
  });

  test("shows a hit, and a dead mayfly for a moment", () => {
    const view = createMayfliesView();
    const state = game("mayflies");
    state.enemies = [];
    const at = { id: 3, kind: "mayfly", x: 0, y: 0 } as const;
    const events = [
      { type: "enemy-hit", ...at },
      { type: "enemy-died", ...at },
      { type: "enemy-died", ...at, x: 90 },
    ] as const;
    view.update(state, 0.5, 0.016, [...events]);
    expect(swarm(view)).toBe(2);
    view.update(state, 0.5, 1, []);
    view.update(state, 0.5, 1, []);
    expect(swarm(view)).toBe(1);
    view.update(state, 0.5, 0.016, [...events]);
    view.reset();
    view.update(state, 0.5, 0.016, []);
    expect(swarm(view)).toBe(1);
    view.dispose();
  });
});

describe("the marks of the damselflies", () => {
  test("a step aside leaves afterimages that go out", () => {
    const view = createDamselflyMarksView();
    const state = game("damselflies");
    view.update(state, 0.5, 0.016, [
      { type: "damselfly-dodge", x: 0, y: 0, toX: 100, toY: 0 },
      { type: "water-ring", x: 0, y: 0, size: 1 },
    ]);
    expect(countOf(view.object, "damselfly-ghosts")).toBe(5);
    view.update(state, 0.5, 0.2, []);
    expect(countOf(view.object, "damselfly-ghosts")).toBeLessThan(5);
    view.update(state, 0.5, 0.2, []);
    view.update(state, 0.5, 0.2, []);
    expect(countOf(view.object, "damselfly-ghosts")).toBe(1);
    view.dispose();
  });

  test("draws the ring of the weak moment, the trail of the wheel and the lines of the dart", () => {
    const view = createDamselflyMarksView();
    const state = game("damselflies");
    const lines = () => countOf(view.object, "damselfly-lines");
    const flies = state.enemies as Damselfly[];
    view.update(state, 0.5, 0.016, []);
    expect(lines()).toBe(0);
    Object.assign(flies[0]!, { state: "winded", stateTicks: 20 });
    view.update(state, 0.5, 0.016, []);
    const ring = lines();
    expect(ring).toBeGreaterThan(100);
    Object.assign(flies[0]!, { state: "circling", stateTicks: 1 });
    for (let picture = 0; picture < 9; picture++) view.update(state, 0.5, 0.016, []);
    const trail = lines();
    expect(trail).toBeGreaterThan(0);
    runUntil(state, () => flies[0]!.state === "darting", 3);
    view.update(state, 0.5, 0.016, []);
    expect(lines()).toBeGreaterThan(trail);
    state.enemies = [];
    view.update(state, 0.5, 0.016, []);
    expect(lines()).toBe(0);
    view.reset();
    view.dispose();
  });
});

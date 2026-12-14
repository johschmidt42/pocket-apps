import { InstancedBufferGeometry, InstancedMesh, Texture, type Mesh } from "three";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createState, type GameState } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createSpriteBatch } from "./sprite-batch.ts";
import { createStridersView } from "./striders-view.ts";
import { createWaterLines } from "./water-lines.ts";
import { createWhirligigsView, windOf } from "./whirligigs-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas.
  const context = new Proxy({}, { get: () => vi.fn(), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

function game(choice: "whirligigs" | "striders"): GameState {
  const state = createState(1, WAVES[choice]);
  state.player.immortal = true;
  return state;
}

type View = { water: Mesh["parent"]; object?: Mesh["parent"]; over?: Mesh["parent"] };
/** The number of the pictures in a batch, and of the points of the lines. */
function countOf(view: View, name: string): number {
  const groups = [view.water, view.object, view.over];
  const mesh = groups.map((group) => group?.getObjectByName(name)).find((one) => one !== undefined);
  if (mesh instanceof InstancedMesh) return mesh.count;
  const { geometry } = mesh as Mesh;
  if (geometry instanceof InstancedBufferGeometry) return geometry.instanceCount;
  return geometry.drawRange.count;
}

describe("the pictures and the lines", () => {
  test("a batch draws one picture of size 0 when it is empty, and never more than it has room for", () => {
    const batch = createSpriteBatch({ name: "test", sheet: new Texture(), most: 2 });
    expect(batch.object.count).toBe(1);
    batch.begin();
    for (let index = 0; index < 4; index++) batch.add({ x: index, y: 0, wide: 1, high: 1 });
    batch.end();
    expect(batch.object.count).toBe(2);
    batch.dispose();
  });

  test("a line has two triangles between two points, and stops when the mesh is full", () => {
    const lines = createWaterLines("test", 2);
    const color = [1, 1, 1, 1] as const;
    const at = (x: number) => ({ x, y: 0, half: 2, color });
    lines.begin();
    lines.line([at(0), at(10)]);
    lines.end();
    expect(lines.object.geometry.drawRange.count).toBe(6);
    lines.line([at(0), at(10), at(20), at(30)]);
    lines.end();
    expect(lines.object.geometry.drawRange.count).toBe(12);
    lines.dispose();
  });
});

describe("the picture of the whirligig beetles", () => {
  test("draws each beetle with its wake, and its bubbles while it dives", () => {
    const view = createWhirligigsView();
    const state = game("whirligigs");
    view.update(state, 0, 0.016, []);
    expect(countOf(view, "whirligig-beetles")).toBe(1);
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "whirling"), 5);
    for (let picture = 0; picture < 8; picture++) view.update(state, 0.5, 0.016, []);
    expect(countOf(view, "whirligig-beetles")).toBe(38);
    expect(countOf(view, "whirligig-bubbles")).toBe(1);
    expect(countOf(view, "whirligig-wakes")).toBeGreaterThan(1000);
    for (const enemy of state.enemies) {
      Object.assign(enemy, { state: "diving", stateTicks: 40, diveTicks: 90 });
    }
    for (let picture = 0; picture < 8; picture++) view.update(state, 0.5, 0.016, []);
    // A silver bubble at each tail, and the trails.
    expect(countOf(view, "whirligig-bubbles")).toBeGreaterThan(38);
    // The trails burst.
    state.enemies = [];
    view.update(state, 0.5, 1, []);
    view.update(state, 0.5, 0.016, []);
    expect(countOf(view, "whirligig-bubbles")).toBe(1);
    view.dispose();
  });

  test("shows the marks of a skip, a hit, and a dead beetle for a moment", () => {
    const view = createWhirligigsView();
    const state = game("whirligigs");
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "loosing"), 9);
    view.update(state, 0.5, 0.016, []);
    expect(countOf(view, "whirligig-bubbles")).toBeGreaterThanOrEqual(3);
    const [first] = state.enemies.splice(0, 1);
    const at = { id: first!.id, kind: "whirligig", x: 0, y: 0 } as const;
    view.update(state, 0.5, 0.016, [
      { type: "enemy-hit", ...at, id: state.enemies[0]!.id },
      { type: "enemy-died", ...at },
      { type: "enemy-died", ...at, kind: "ant" },
    ]);
    expect(countOf(view, "whirligig-beetles")).toBe(38);
    view.update(state, 0.5, 1, []);
    view.update(state, 0.5, 1, []);
    expect(countOf(view, "whirligig-beetles")).toBe(37);
    view.update(state, 0.5, 0.016, [{ type: "enemy-died", ...at }]);
    view.reset();
    view.update(state, 0.5, 0.016, []);
    expect(countOf(view, "whirligig-beetles")).toBe(37);
    view.dispose();
  });

  test("a whirl glows more and more while it winds up", () => {
    const whirl = { ...({} as Parameters<typeof windOf>[0] & object), ticks: 60 };
    expect(windOf(undefined)).toBe(0);
    expect(windOf({ ...whirl, phase: "roaming" })).toBe(0);
    const part = windOf({ ...whirl, phase: "spinning" });
    expect(part).toBeGreaterThan(0.3);
    expect(part).toBeLessThan(0.7);
    expect(windOf({ ...whirl, phase: "locking" })).toBe(1);
  });
});

describe("the water of the water striders", () => {
  test("draws the rings, the foam before a spout, and the spout over the enemies", () => {
    const view = createStridersView();
    const state = game("striders");
    const draw = () => {
      view.update(state, 0.5, 0.016);
    };
    draw();
    expect(countOf(view, "strider-rings")).toBe(0);
    const { strider } = state.attacks;
    runUntil(state, () => strider.rings.filter(({ ticks }) => ticks > 30).length > 1, 8);
    draw();
    expect(countOf(view, "strider-rings")).toBeGreaterThan(1000);
    runUntil(state, () => strider.spouts.filter(({ ticks }) => ticks > 2).length > 1, 4);
    draw();
    expect(countOf(view, "strider-boil")).toBeGreaterThan(1);
    expect(countOf(view, "strider-splash")).toBeGreaterThan(1);
    view.dispose();
  });

  test("draws the wave of the last one with its gap, and the mark of its leap", () => {
    const view = createStridersView();
    const state = game("striders");
    state.enemies.splice(1);
    const { strider } = state.attacks;
    runUntil(state, () => strider.rings.some(({ ticks }) => ticks > 90), 9);
    view.update(state, 0.5, 0.016);
    const wave = countOf(view, "strider-rings");
    strider.rings[0]!.gap = null;
    view.update(state, 0.5, 0.016);
    expect(countOf(view, "strider-rings")).not.toBe(wave);
    strider.rings[0]!.fadeTicks = 10;
    view.update(state, 0.5, 0.016);
    runUntil(state, () => state.enemies[0]!.state === "crouching", 9);
    view.update(state, 0.5, 0.016);
    expect(countOf(view, "strider-marks")).toBe(1);
    view.dispose();
  });
});

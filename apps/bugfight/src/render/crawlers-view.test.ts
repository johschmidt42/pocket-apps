import type { InstancedBufferGeometry, Mesh } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "../sim/events.ts";
import { createState } from "../sim/state.ts";
import { createCrawlersView, type CrawlersView } from "./crawlers-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas.
  const context = new Proxy({}, { get: () => vi.fn(), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

const marksOf = (view: CrawlersView) =>
  (view.floor.children[0] as Mesh<InstancedBufferGeometry>).geometry.instanceCount;
const headsOf = (view: CrawlersView) => view.over.children[1]!.children.length;

describe("the view of the runners on the floor", () => {
  it("draws a shade under each one in the field, and a streak behind a fast one", () => {
    const view = createCrawlersView();
    const state = createState(1, { ...WAVES.woodlice, ...WAVES.cockroaches });
    view.update(state, 0.5, 0.016, []);
    expect(view.floor.visible).toBe(false);
    const [louse, slow] = state.enemies;
    const roach = state.enemies.find(({ kind }) => kind === "cockroach")!;
    Object.assign(louse!, { state: "rolling", speedX: 0, speedY: -500, bowling: true });
    Object.assign(slow!, { state: "rolling", speedX: 20, speedY: 0 });
    Object.assign(roach, { state: "rushing" });
    view.update(state, 0.5, 0.016, []);
    expect(marksOf(view)).toBe(5);
    view.dispose();
  });

  it("shows the number of a chain, and a head that flies off and is gone after a while", () => {
    const view = createCrawlersView();
    const state = createState(1, WAVES.cockroaches);
    const clack = (count: number): SimEvent => ({
      type: "woodlouse-clack",
      ...{ x: 0, y: 0, speed: 300, count, chain: 1, grains: 0 },
    });
    const numbers = view.over.children[0]!;
    view.update(state, 0, 0.016, [clack(1)]);
    expect(numbers.children).toHaveLength(0);
    const pop = (id: number): SimEvent => ({
      type: "cockroach-headless",
      ...{ id, x: 0, y: 0, aimX: 0, aimY: 1 },
    });
    view.update(state, 0, 0.016, [clack(2), pop(1), pop(2)]);
    expect(numbers.children).toHaveLength(1);
    expect(headsOf(view)).toBe(2);
    for (let frame = 0; frame < 30; frame++) view.update(state, 0, 0.1, []);
    expect(headsOf(view)).toBe(0);
    view.update(state, 0, 0.016, [pop(3)]);
    view.reset();
    expect(headsOf(view)).toBe(0);
    view.update(state, 0, 0.016, [pop(4)]);
    view.dispose();
  });
});

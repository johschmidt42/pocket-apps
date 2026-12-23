import { InstancedMesh, Mesh, PlaneGeometry } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { groundPlane } from "./background.ts";
import { baleEffects, isBaleEvent, type BaleEvent } from "./bale-effects.ts";
import { createBalesView, type BalesView } from "./bales-view.ts";

/** jsdom has no canvas: a fake one that takes each call and each property. */
beforeEach(() => {
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_target, name) =>
        String(name).startsWith("create") ? () => gradient : () => undefined,
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context) as never);
});

/** The marks that the picture draws: the shades, the bales and the dust. */
function marksOf(view: BalesView): number {
  let most = 0;
  view.object.children[0]?.traverse((object) => {
    if (object instanceof InstancedMesh) most = object.count;
    else if (object instanceof Mesh) {
      const { instanceCount } = object.geometry as { instanceCount?: number };
      most = instanceCount ?? 0;
    }
  });
  return most;
}

function play(view: BalesView, state: GameState, seconds: number, more: SimEvent[] = []): void {
  for (let frame = 0; frame < seconds * 15; frame++) {
    const events: SimEvent[] = [...more];
    for (let tick = 0; tick < TICKS_PER_SECOND / 15; tick++) events.push(...step(state, NO_INPUT));
    view.update(state, 0.5, 1 / 15, events);
  }
}

describe("the picture of the rolling bales", () => {
  it("does not show in other levels", () => {
    const view = createBalesView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("shows the dust of a lane, then the bale with its shade, while the dust blows away", () => {
    const view = createBalesView();
    const state = createState(1, waveOfHazard("bales"), { view: "side" });
    play(view, state, 1.4);
    expect(marksOf(view)).toBe(1);
    play(view, state, 0.9);
    // The bale, its shade, and the old dust.
    expect(marksOf(view)).toBe(3);
    play(view, state, 0.8);
    expect(marksOf(view)).toBe(2);
    const flat: SimEvent = { type: "bale-flattened", x: 0, y: 0, chain: 1 };
    play(view, state, 0.1, [flat, { ...flat, chain: 2 }]);
    expect(view.object.children[1]?.children.some(({ visible }) => visible)).toBe(true);
    view.reset();
    view.dispose();
  });
});

describe("the effects of the rolling bales", () => {
  const at = { x: 12, y: 34 };
  function shown(event: BaleEvent) {
    const burst = vi.fn();
    return { shake: baleEffects(event, { burst } as never), bursts: burst.mock.calls.length };
  }

  it("knows its events", () => {
    expect(isBaleEvent({ type: "bale-hit", ...at })).toBe(true);
    expect(isBaleEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("a big bale bursts the hardest, and a stone only throws a wisp of straw", () => {
    const big = shown({ type: "bale-burst", ...at, size: "big" });
    expect(big.bursts).toBe(2);
    expect(shown({ type: "bale-burst", ...at, size: "small" }).shake).toBeLessThan(big.shake);
    expect(shown({ type: "bale-hit", ...at })).toEqual({ shake: 0, bursts: 1 });
    expect(shown({ type: "bale-knock", ...at }).shake).toBeLessThan(big.shake);
    expect(shown({ type: "bale-flattened", ...at, chain: 1 }).bursts).toBe(2);
    expect(shown({ type: "bale-gust", ...at })).toEqual({ shake: 0, bursts: 0 });
    expect(shown({ type: "bale-rolls", ...at, size: "big" }).bursts).toBe(0);
    expect(shown({ type: "bales-calm", ...at }).bursts).toBe(0);
  });
});

describe("the floor of a level from the side", () => {
  it("covers the turned field with the middle of the painting", () => {
    const front = groundPlane("front");
    const side = groundPlane("side");
    for (const plane of [front, side]) {
      expect(plane).toBeInstanceOf(PlaneGeometry);
      plane.computeBoundingBox();
    }
    const wide = side.boundingBox!.max.x - side.boundingBox!.min.x;
    const high = side.boundingBox!.max.y - side.boundingBox!.min.y;
    expect(high).toBeGreaterThan(wide);
    const uv = side.getAttribute("uv");
    expect(uv.getX(0)).toBeGreaterThan(front.getAttribute("uv").getX(0));
  });
});

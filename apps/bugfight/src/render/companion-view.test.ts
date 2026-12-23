import { beforeEach, describe, expect, it, vi } from "vitest";
import { COMPANION } from "../content/gifts.ts";
import { createCompanion } from "../sim/companion.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { createState } from "../sim/state.ts";
import { createCompanionView, lightOf } from "./companion-view.ts";

const FULL = COMPANION.seconds * TICKS_PER_SECOND;

describe("the picture of the little firefly", () => {
  beforeEach(() => {
    // jsdom has no 2D canvas: the glow paints into this fake.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
    } as never);
  });

  it("shows only with the gift, at its place", () => {
    const view = createCompanionView();
    const state = createState();
    view.update(state, [], 0, 0.02);
    expect(view.object.visible).toBe(false);
    state.player.companion = { ...createCompanion({ x: 200, y: 0 }) };
    view.update(state, [], 1, 0.02);
    expect(view.object.visible).toBe(true);
    expect(view.object.position.x).toBeCloseTo(200 - COMPANION.beside);
    expect(view.object.getObjectByName("scarf")).toBeDefined();
    // The other companion has its own figure.
    state.player.companion = createCompanion({ x: 200, y: 0 }, "butterfly");
    view.update(state, [], 1, 0.02);
    expect(view.object.getObjectByName("antenna-roll-right")).toBeDefined();
    expect(view.object.getObjectByName("lantern")).toBeUndefined();
    view.reset();
    view.dispose();
  });

  it("gets brighter until its next shot, and its light goes out when Seven dies", () => {
    expect(lightOf(FULL)).toBe(0);
    expect(lightOf(FULL / 2)).toBeCloseTo(0.5);
    expect(lightOf(0)).toBe(1);
    const view = createCompanionView();
    const state = createState();
    state.player.companion = { ...createCompanion({ x: 0, y: 0 }), waitTicks: 0 };
    const lit = () => view.object.getObjectByName("lantern-lit")!.scale.x;
    view.update(state, [], 1, 0.02);
    const bright = lit();
    state.over = "lost";
    view.update(state, [], 1, 1);
    expect(lit()).toBeLessThan(bright);
    view.dispose();
  });

  it("jumps for joy after a wave, and a shot does not stop the jump", () => {
    const view = createCompanionView();
    const state = createState();
    state.player.companion = createCompanion({ x: 0, y: 0 });
    const turn = () => Math.abs(view.object.getObjectByName("torso")!.rotation.z);
    view.update(state, [], 1, 0.02);
    view.update(state, [{ type: "wave-done", number: 1, last: false } as never], 1, 0.02);
    view.update(state, [{ type: "companion-shot", x: 0, y: 0, angle: 0 }], 1, 0.35);
    expect(turn()).toBeGreaterThan(0.8);
    view.dispose();
  });
});

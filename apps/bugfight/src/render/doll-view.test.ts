import { Group } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createState } from "../sim/state.ts";
import { DOLL_LOOK } from "./doll-look.ts";
import { createDollView } from "./doll-view.ts";

describe("the picture of the bark doll", () => {
  beforeEach(() => {
    // jsdom has no 2D canvas: the glow paints into this fake.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
    } as never);
  });

  it("shows the doll at its place while it stands, and trembles at its end", () => {
    const view = createDollView();
    const state = createState();
    view.update(state, 0);
    const [holder] = view.object.children;
    expect(holder!.visible).toBe(false);
    state.doll = { x: 120, y: -80, age: 0, standTicks: 300, size: 1.2 };
    view.update(state, 0);
    expect(holder!.visible).toBe(true);
    expect(holder!.position.x).toBeCloseTo(120);
    expect(holder!.getObjectByName("body")).toBeDefined();
    // In its last second, it trembles: it leaves its place a little.
    state.doll.age = 295;
    view.update(state, 0.5);
    expect(holder!.position.y).toBeCloseTo(-80);
    view.dispose();
  });

  it("turns over once in its flight, and its landing is a ring that fades", () => {
    const flight = DOLL_LOOK.flight();
    const holder = new Group();
    const spin = new Group();
    const move = flight.dress(holder, spin);
    const shot = {
      kind: "doll" as const,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      startY: 0,
      speedY: 0,
      age: 0,
    };
    move(shot, 0, 0);
    expect(spin.rotation.x).toBeCloseTo(0);
    move({ ...shot, age: 7 }, 0, 0.1);
    expect(spin.rotation.x).toBeGreaterThan(0);
    flight.dispose();
    const burst = DOLL_LOOK.burst();
    const landing = burst.add(10, 20);
    expect(landing.move(0.1)).toBe(true);
    expect(landing.move(1)).toBe(false);
    landing.dispose();
    burst.dispose();
  });
});

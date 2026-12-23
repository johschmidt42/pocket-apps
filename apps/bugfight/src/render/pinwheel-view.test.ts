import { Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { PINWHEEL } from "../content/pinwheel.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { movePinwheel } from "../sim/pinwheel.ts";
import { createState } from "../sim/state.ts";
import { createPinwheelView, flightOf } from "./pinwheel-view.ts";

/** jsdom has no canvas: a fake one that takes each call and each property. */
function fakeCanvas() {
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_target, name) =>
        String(name).startsWith("create") ? () => gradient : () => undefined,
      set: () => true,
    },
  );
  return vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((() => context) as never);
}

const isMesh = (object: Object3D): object is Mesh => object instanceof Mesh;
function countOf(root: Object3D, name: string): number {
  const mesh = root.getObjectByName(name);
  return mesh !== undefined && isMesh(mesh) ? mesh.count : 0;
}

function level() {
  const state = createState(1, waveOfHazard("pinwheel"));
  movePinwheel(state, []);
  const view = createPinwheelView();
  const show = (events: SimEvent[] = []) => {
    view.update(state, 0.5, 1 / 30, events);
  };
  return { state, wheel: state.pinwheel!, view, show };
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the pinwheel", () => {
  it("paints nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createPinwheelView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.children).toHaveLength(0);
    expect(view.over.children).toHaveLength(0);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it("shows four sails with their shadows, and more pictures of a fast wheel", () => {
    const { wheel, view, show } = level();
    show();
    expect(countOf(view.floor, "pinwheelSails")).toBe(8);
    wheel.speed = PINWHEEL.most;
    wheel.bent = { sail: 1, ticks: 3 };
    show();
    // The light rim and the pale copies behind each sail.
    expect(countOf(view.floor, "pinwheelSails")).toBeGreaterThanOrEqual(8 + 4 + 8);
    view.dispose();
  });

  it("shows the sign with the count, and hides it after the level", () => {
    const { state, wheel, view, show } = level();
    show();
    const [sign] = view.over.children;
    expect(sign?.name).toBe("pinwheelSign");
    wheel.mown = 7;
    show();
    expect(view.over.children).toEqual([sign]);
    expect(sign!.scale.x).toBeGreaterThan(1);
    wheel.mown = PINWHEEL.goal + 5;
    show();
    show();
    state.pinwheel = null;
    show();
    expect(view.over.children).toHaveLength(0);
    expect(countOf(view.floor, "pinwheelSails")).toBeLessThanOrEqual(1);
    view.reset();
    view.dispose();
  });

  it("shows the arrows and the streaks of a wind, the rings of air and the scraps", () => {
    const { wheel, view, show } = level();
    show();
    const hub = countOf(view.floor, "pinwheelAir");
    for (const side of [-1, 1] as const) {
      wheel.gale = { side, storm: side === 1, ticks: -60 };
      show();
      expect(countOf(view.floor, "pinwheelAir")).toBeGreaterThanOrEqual(hub + 3);
      wheel.gale.ticks = 30;
      for (let frame = 0; frame < 40; frame++) show();
      expect(countOf(view.floor, "pinwheelAir")).toBeGreaterThan(hub + 10);
      view.reset();
    }
    wheel.gale = null;
    wheel.gusts = [20, 40];
    show([
      { type: "pinwheel-push", x: 0, y: 0, side: 1 },
      { type: "pinwheel-mow", x: 0, y: 0, killed: true },
      { type: "pinwheel-mow", x: 0, y: 0, killed: false },
    ]);
    expect(countOf(view.floor, "pinwheelAir")).toBe(hub + 2 + 2 + 6 + 3);
    wheel.gusts = [];
    for (let frame = 0; frame < 30; frame++) show();
    expect(countOf(view.floor, "pinwheelAir")).toBe(hub);
    view.dispose();
  });

  it("flies away at the end: larger, up and then clear", () => {
    const { wheel, view, show } = level();
    expect(flightOf(null)).toEqual({ size: 1, y: 0, alpha: 1 });
    const end = PINWHEEL.endSeconds * TICKS_PER_SECOND;
    // It crouches first.
    expect(flightOf(end * 0.1).size).toBeLessThan(1);
    expect(flightOf(end * 0.6)).toMatchObject({ alpha: 1 });
    expect(flightOf(end * 0.6).size).toBeGreaterThan(1.2);
    expect(flightOf(end)).toMatchObject({ alpha: 0 });
    wheel.endTicks = end * 0.5;
    show();
    expect(countOf(view.floor, "pinwheelSails")).toBeGreaterThan(8);
    view.dispose();
  });
});

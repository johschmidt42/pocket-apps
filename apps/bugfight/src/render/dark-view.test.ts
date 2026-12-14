import { Mesh, type MeshBasicMaterial, type PlaneGeometry } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { arenaLamps, CELLAR_LAMPS } from "../content/lamps.ts";
import { moveLamps } from "../sim/lamps.ts";
import { createState } from "../sim/state.ts";
import { createDarkView, flicker } from "./dark-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas.
  const gradient = { addColorStop: vi.fn() };
  const context = new Proxy({}, { get: () => vi.fn(() => gradient), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

const meshes = (view: ReturnType<typeof createDarkView>) =>
  view.lamps.children.filter((child) => child instanceof Mesh);

describe("the dark of the cellar", () => {
  it("shows nothing in a place with no lamps", () => {
    const view = createDarkView();
    view.update(createState(1, {}), 1, 0.1);
    expect(view.object.children[0]!.visible).toBe(false);
    expect(meshes(view).some((lamp) => lamp.visible)).toBe(false);
    view.dispose();
  });

  it("shows the dark and each lamp at its place, brighter in its flare", () => {
    const view = createDarkView();
    const state = createState(1, { lamps: arenaLamps(CELLAR_LAMPS.well) }, { again: true });
    moveLamps(state);
    view.update(state, 1, 0.1);
    expect(view.object.children[0]!.visible).toBe(true);
    const shown = meshes(view).filter((lamp) => lamp.visible);
    expect(shown.map((lamp) => lamp.position.x)).toEqual([-470, 470, 0]);
    const light = () => (shown[0] as Mesh<PlaneGeometry, MeshBasicMaterial>).material.color.r;
    const calm = light();
    state.lamps[0]!.flareTicks = 100;
    view.update(state, 1, 0.1);
    expect(light()).toBeGreaterThan(calm);
    view.dispose();
  });

  it("flickers only a little", () => {
    for (let time = 0; time < 20; time += 0.07) {
      expect(Math.abs(flicker("candle", 3, time) - 1)).toBeLessThan(0.05);
      expect(Math.abs(flicker("bulb", 3, time) - 1)).toBeLessThan(0.02);
    }
  });
});

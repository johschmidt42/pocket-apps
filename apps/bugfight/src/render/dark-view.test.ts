import { Mesh, type MeshBasicMaterial, type PlaneGeometry } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { arenaLamps, CELLAR_LAMPS, LAMP_KINDS, type LampPlan } from "../content/lamps.ts";
import { moveLamps } from "../sim/lamps.ts";
import { createState } from "../sim/state.ts";
import { createDarkView, flicker, LIGHTS, wavesAt } from "./dark-view.ts";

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
    // Not brighter than it is painted: else the glow of the stage makes a white spot of it.
    expect(light()).toBeLessThanOrEqual(1);
    view.dispose();
  });

  it("puts a halo around each lamp: strong in a flare, weak in the rest after it", () => {
    const view = createDarkView();
    const state = createState(1, { lamps: arenaLamps(CELLAR_LAMPS.wine) }, { again: true });
    moveLamps(state);
    const halo = () => {
      view.update(state, 1, 0);
      const mesh = view.object.getObjectByName("halo") as Mesh<PlaneGeometry, MeshBasicMaterial>;
      expect(mesh.visible).toBe(true);
      expect(mesh.position.x).toBe(state.lamps[0]!.x);
      return mesh.material.opacity;
    };
    const calm = halo();
    state.lamps[0]!.flareTicks = 200;
    const flare = halo();
    Object.assign(state.lamps[0]!, { flareTicks: 0, restTicks: 600 });
    const rest = halo();
    expect(flare).toBeGreaterThan(2 * calm);
    expect(rest).toBeLessThan(calm);
    view.dispose();
  });

  it("hangs the lamps over the figures in a flight, and stands them on the floor in an arena", () => {
    const depthOf = (lamps: LampPlan) => {
      const view = createDarkView();
      const state = createState(1, { lamps }, { again: true });
      moveLamps(state);
      view.update(state, 1, 0);
      return view.object.getObjectByName("halo")!.position.z;
    };
    expect(depthOf(CELLAR_LAMPS.wine)).toBeGreaterThan(0);
    expect(depthOf(arenaLamps(CELLAR_LAMPS.wine))).toBeLessThan(0);
  });

  it("gives each kind of lamp its own light, always warm or white: no blue and no pink", () => {
    for (const kind of LAMP_KINDS) {
      const { r, g, b } = LIGHTS[kind];
      expect(Math.min(r, g)).toBeGreaterThan(b);
    }
    const lights = LAMP_KINDS.map((kind) => LIGHTS[kind].getHexString());
    expect(new Set(lights).size).toBe(LAMP_KINDS.length);
  });

  it("gives a pool the waves of its edge for any place of its lamp", () => {
    for (const x of [-470, 0, 33.3]) {
      const [a, b, c, d] = wavesAt(x);
      for (const angle of [-2.5, 0, 0.4, 3]) {
        const edge =
          a * Math.cos(3 * angle) +
          b * Math.sin(3 * angle) +
          c * Math.cos(5 * angle) +
          d * Math.sin(5 * angle);
        expect(edge).toBeCloseTo(
          0.025 * Math.sin(3 * angle + x) + 0.018 * Math.sin(5 * angle + 2 * x),
          10,
        );
      }
    }
  });

  it("flickers only a little", () => {
    for (let time = 0; time < 20; time += 0.07) {
      expect(Math.abs(flicker("candle", 3, time) - 1)).toBeLessThan(0.05);
      expect(Math.abs(flicker("bulb", 3, time) - 1)).toBeLessThan(0.02);
    }
  });
});

import { Color, Matrix4, Vector3, type Mesh, type ShaderMaterial, type Vector2 } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { Film, Marks } from "./scene-art.ts";
import { LAYER } from "./stage.ts";
import { createFilmsView, filmShift } from "./water-films-view.ts";
import { patternOf } from "./water-patterns.ts";
import { createDriftersView, createFishView, createMarksView } from "./water-things-view.ts";

const FILM: Film = {
  pattern: () => patternOf(4, 4, (u) => u),
  ...{ join: "one", size: { x: 800, y: 400 }, flow: 1, color: "#8fb0c8", strength: 0.4 },
  drifts: [
    { x: 0, y: -100 },
    { x: 10, y: 0 },
  ],
  ...{ from: 0.1, to: 0.9, mode: "light", over: "ground" },
};
const RAIN: Marks = {
  ...{ kind: "rain", count: 9, seconds: 0.8, size: 20, color: "#9fb8cc", strength: 0.3 },
};

beforeEach(() => {
  const context = new Proxy(
    {},
    {
      get: () => () => ({ addColorStop: () => undefined }),
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context) as never);
});

describe("the films on the water", () => {
  it("lie on their layers, behind all figures", () => {
    const view = createFilmsView(
      [FILM, { ...FILM, join: "least", over: "plants" }, { ...FILM, join: "both", over: "near" }],
      cosmeticRandom(2),
    );
    const depths = view.object.children.map(({ position }) => position.z);
    expect(depths).toEqual(depths.toSorted((one, other) => one - other));
    expect(depths[0]).toBeGreaterThan(LAYER.background);
    expect(Math.max(...depths)).toBeLessThan(0);
  });

  it("go with their drift and with the ground, and never jump: the shift stays from 0 to 1", () => {
    const view = createFilmsView([FILM], cosmeticRandom(2));
    const { uniforms } = (view.object.children[0] as Mesh).material as ShaderMaterial;
    const first = uniforms.first!.value as Vector2;
    expect(first.y).toBeCloseTo(0, 6);
    view.update(1, 0);
    // 100 units down of a pattern of 400.
    expect(first.y).toBeCloseTo(0.75, 6);
    view.update(1, 100);
    expect(first.y).toBeCloseTo(0.5, 6);
    expect(filmShift(-30, 100)).toBeCloseTo(0.7, 6);
    expect(filmShift(230, 100)).toBeCloseTo(0.3, 6);
    expect(uniforms.cover!.value).toBe(0);
    const dispose = vi.spyOn((view.object.children[0] as Mesh).geometry, "dispose");
    view.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });
});

describe("the small moving things of the water", () => {
  const placeOf = (
    view: { object: { getMatrixAt: (index: number, matrix: Matrix4) => void } },
    index: number,
  ) => {
    const matrix = new Matrix4();
    view.object.getMatrixAt(index, matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  };

  it.each(["rain", "bubbles"] as const)("are one mesh behind the figures: %s", (kind) => {
    const view = createMarksView(cosmeticRandom(3), { ...RAIN, kind });
    expect(view.object.count).toBe(9);
    expect(view.object.position.z).toBeLessThan(0);
    const before = placeOf(view, 0);
    view.update(0.01, 30);
    expect(placeOf(view, 0).distanceTo(before)).toBeGreaterThan(20);
    const color = new Color();
    const most = new Color(RAIN.color).b * RAIN.strength;
    for (let index = 0; index < 9; index++) {
      view.object.getColorAt(index, color);
      expect(color.b).toBeLessThanOrEqual(most + 1e-6);
    }
    const dispose = vi.spyOn(view.object.geometry, "dispose");
    view.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("are the shades of bats over the things on the ground: their wings beat", () => {
    const look = { paint: vi.fn(), length: 200, slim: 1, schools: 2, each: 3, speed: 190 };
    const bats = createFishView(cosmeticRandom(3), { ...look, opacity: 0.5, wings: true });
    const shader = (view: typeof bats) => (view.object.material as ShaderMaterial).vertexShader;
    expect(bats.object.position.z).toBeGreaterThan(LAYER.plants);
    expect(shader(bats)).toContain("beat");
    const fish = createFishView(cosmeticRandom(3), { ...look, opacity: 0.5 });
    expect(shader(fish)).not.toContain("beat");
    bats.dispose();
    fish.dispose();
  });

  it("are fish under the things on the water, and all leaves in one mesh over them", () => {
    const paint = vi.fn();
    const fish = createFishView(cosmeticRandom(3), {
      ...{ paint, length: 60, slim: 0.4, schools: 2, each: 3, speed: 50, opacity: 0.6 },
    });
    expect(paint).toHaveBeenCalledOnce();
    expect(fish.object.count).toBe(6);
    const before = placeOf(fish, 0);
    fish.update(1, 0);
    expect(placeOf(fish, 0).distanceTo(before)).toBeGreaterThan(30);
    const leaf = vi.fn();
    const drifters = createDriftersView(cosmeticRandom(3), {
      paints: [leaf, leaf, leaf],
      ...{ count: 7, sizes: [40, 80], down: 200, side: 5, swing: 20, turns: 0.1 },
    });
    expect(leaf).toHaveBeenCalledTimes(3);
    expect(drifters.object.count).toBe(7);
    expect(drifters.object.position.z).toBeGreaterThan(LAYER.plants);
    expect(fish.object.position.z).toBeLessThan(LAYER.plants);
    fish.dispose();
    drifters.dispose();
  });
});

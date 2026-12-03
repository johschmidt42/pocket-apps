import { Matrix4, Quaternion, Vector3, type ShaderMaterial, type Texture } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIELD } from "../sim/field.ts";
import type { Fliers, Moth } from "./fliers.ts";
import { createFliersView, DRAGONFLY_SIZE, MOTH_SIZE } from "./fliers-view.ts";
import { LAYER } from "./stage.ts";

/** jsdom has no 2D canvas. The sheet of the fliers paints into this fake. */
function fakeCanvas() {
  const context = {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    clip: vi.fn(),
    closePath: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    filter: "none",
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context) as never);
  return context;
}

/** A moth that circles a lamp at the place `lamp` on the floor. */
function moth(lamp: { x: number; y: number }): Moth {
  return {
    kind: "moth",
    look: "brown-moth",
    lamp,
    radius: 60,
    turns: 0.3,
    phases: [0, 0, 0, 0, 0, 0],
  };
}

/**
 * A dragonfly that hovers in the middle of the field at the start (the floor shows its part from 700 to 1600 at the
 * start), and a moth at a lamp out of the field at the start.
 */
function testFliers(): Fliers {
  const at = { x: 800, y: 1150 };
  return {
    speed: 30,
    tile: 1600,
    lift: 0.2,
    light: { kind: "sun" },
    fliers: [
      {
        kind: "stops",
        look: "chaser",
        offset: 0,
        flight: {
          seconds: 4,
          legs: [
            {
              kind: "hover",
              start: 0,
              seconds: 4,
              from: at,
              to: at,
              bend: at,
              heights: { from: 1, to: 1 },
              peak: 0,
              swing: 0,
              turns: 0,
              angles: { from: -Math.PI / 2, to: -Math.PI / 2 },
            },
          ],
        },
      },
      moth({ x: 800, y: 300 }),
    ],
  };
}

describe("the fliers", () => {
  let context: ReturnType<typeof fakeCanvas>;
  beforeEach(() => {
    context = fakeCanvas();
  });

  it("draws all fliers and their shadows in one mesh, over the walkers and under the near layer", () => {
    const view = createFliersView(testFliers());
    expect(view.object.isInstancedMesh).toBe(true);
    expect(view.object.position.z).toBe(LAYER.fliers);
    expect(LAYER.fliers).toBeGreaterThan(LAYER.workers);
    expect(LAYER.fliers).toBeLessThan(LAYER.nearPlants);
    expect(LAYER.fliers).toBeLessThan(LAYER.haze);
    expect(view.object.count).toBe(0);
    // A flier is smaller on the screen than its picture: the picture has smaller copies.
    const material = view.object.material as ShaderMaterial;
    const texture = material.uniforms.map!.value as Texture;
    expect(texture.generateMipmaps).toBe(true);
    // The sheet has ten looks (two dragonflies, two moths, three butterflies, a bumblebee, a house fly, a gnat) and four
    // shadows: fourteen pictures, all out of focus.
    expect(context.translate).toHaveBeenCalledTimes(14);
    expect(context.filter).toBe("none");
    view.dispose();
  });

  it("puts each flier in the field over its shadow, and hides the fliers out of the field", () => {
    const view = createFliersView(testFliers());
    view.update(0, 0);
    const mesh = view.object;
    // The dragonfly and its shadow. The moth and its shadow are out of the field.
    expect(mesh.count).toBe(2);
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const decompose = (index: number) => {
      const place = new Vector3();
      const size = new Vector3();
      mesh.getMatrixAt(index, matrix);
      matrix.decompose(place, turn, size);
      return { place, size };
    };
    const shadow = decompose(0);
    const body = decompose(1);
    const cells = mesh.geometry.getAttribute("cell");
    // The shadow first (the picture of the shadow of a dragonfly), then the dragonfly (its picture as a chaser).
    expect(cells.getX(0)).toBe(10);
    expect(cells.getX(1)).toBe(1);
    // The dragonfly hovers at 1150 on the floor: 0 in the field at the start, x 0. It is higher: 450 units over the
    // bottom edge, times the lift (0.2) and its height (1). Its shadow is to the bottom right.
    expect(body.place.x).toBeCloseTo(0, 0);
    expect(body.place.y).toBeCloseTo(90, 0);
    expect(shadow.place.x).toBeGreaterThan(body.place.x + 10);
    expect(shadow.place.y).toBeLessThan(body.place.y - 10);
    expect(body.size.x).toBeCloseTo(DRAGONFLY_SIZE, 6);
    // A high flier casts a larger, fainter shadow.
    expect(shadow.size.x).toBeGreaterThan(DRAGONFLY_SIZE);
    const opacities = mesh.geometry.getAttribute("opacity");
    expect(opacities.getX(0)).toBeLessThan(opacities.getX(1));
    expect(mesh.geometry.getAttribute("flap").getX(1)).toBeGreaterThan(0.89);

    // 30 seconds later, the floor moved the dragonfly out of the field at the bottom edge, and the lamp of the moth
    // into the field: the moth and its shadow show (the picture of the shadow of a moth, then of a brown moth).
    view.update(30, 30);
    expect(mesh.count).toBe(2);
    expect([cells.getX(0), cells.getX(1)]).toEqual([11, 3]);
    expect(decompose(1).size.x).toBeCloseTo(MOTH_SIZE, 4);
    view.dispose();
  });

  it("moves a flier down faster than its shadow", () => {
    const view = createFliersView(testFliers());
    const mesh = view.object;
    const yOf = (index: number) => {
      const matrix = new Matrix4();
      mesh.getMatrixAt(index, matrix);
      return new Vector3().setFromMatrixPosition(matrix).y;
    };
    view.update(1, 1);
    const [shadow, body] = [yOf(0), yOf(1)];
    view.update(2, 2);
    // The floor moves 30 units in a second. The hovering dragonfly drifts a little: at most 2 units.
    expect(Math.abs(shadow - yOf(0) - 30)).toBeLessThan(4);
    expect(body - yOf(1) - (shadow - yOf(0))).toBeGreaterThan(3);
    expect(Math.abs(yOf(1))).toBeLessThan(FIELD.height / 2);
    // In the arena of a boss, the floor stops: one second later, the shadow did not move with the floor. It moves only
    // with the small drift of the hovering dragonfly.
    const stopped = yOf(0);
    view.update(3, 2);
    expect(Math.abs(yOf(0) - stopped)).toBeLessThan(4);
    view.dispose();
  });

  it("frees its picture, its shape and its material", () => {
    const view = createFliersView(testFliers());
    const material = view.object.material as ShaderMaterial;
    const texture = material.uniforms.map!.value as Texture;
    const disposals = [texture, view.object.geometry, material].map((thing) =>
      vi.spyOn(thing, "dispose"),
    );
    view.dispose();
    for (const dispose of disposals) expect(dispose).toHaveBeenCalledOnce();
  });
});

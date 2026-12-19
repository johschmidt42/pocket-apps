import type { Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { Color } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PICNIC_FORMS } from "../content/scenes.ts";
import { paintCombFloor, paintOpenCell, paintQueenCap } from "./comb-floor-painter.ts";
import { createCombFloorView } from "./comb-floor-view.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";
import { paintPaperHex } from "./paper-hex-painter.ts";
import { PICNIC_ARTS } from "./picnic-forms.ts";
import { PICNIC_ART } from "./picnic-painter.ts";

/** The colors that the painters used: their strings with `hsl(…)`. */
const colors = new Set<string>();

/** A fake 2D canvas (jsdom has none): its methods do nothing, and it collects the colors. */
function fakeContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const gradient = {
    addColorStop: (_: number, color: string) => {
      colors.add(color);
    },
  };
  const nothing = () => undefined;
  const context: Record<string, unknown> = { canvas };
  for (const name of [
    ...[
      "save",
      "restore",
      "translate",
      "rotate",
      "scale",
      "setTransform",
      "beginPath",
      "closePath",
    ],
    ...[
      "moveTo",
      "lineTo",
      "quadraticCurveTo",
      "bezierCurveTo",
      "arc",
      "arcTo",
      "ellipse",
      "rect",
      "clip",
    ],
    ...["fill", "stroke", "fillRect", "clearRect", "drawImage", "roundRect", "setLineDash"],
  ]) {
    context[name] = nothing;
  }
  context.createLinearGradient = () => gradient;
  context.createRadialGradient = () => gradient;
  for (const name of ["fillStyle", "strokeStyle"]) {
    Object.defineProperty(context, name, {
      set: (color: unknown) => {
        if (typeof color === "string") colors.add(color);
      },
    });
  }
  return context as never;
}

/** The hue, the saturation, the lightness and the opacity of a color that `hsl()` made. */
function toneOf(color: string): Tone & { alpha: number } {
  const [hue, saturation, lightness, alpha] = (color.match(/-?[\d.]+/g) ?? []).map(Number);
  return {
    hue: hue ?? 0,
    saturation: saturation ?? 0,
    lightness: lightness ?? 0,
    alpha: alpha ?? 1,
  };
}

/** The colors that a player can see as a color of their own: not the faint ones of lights and shades. */
function clearColors(): Tone[] {
  return [...colors].map(toneOf).filter(({ alpha }) => alpha >= 0.5);
}

beforeEach(() => {
  colors.clear();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return fakeContext(this);
  } as never);
});

/** The most light that a surface can get, as red, green and blue. */
function mostLight(lights: SceneLights): number[] {
  const sum = new Color(0, 0, 0);
  for (const light of [...lights.beams, lights.around]) {
    sum.add(new Color(light.color).multiplyScalar(light.strength));
  }
  return sum.toArray();
}

const pinkOrGolden = () => clearColors().filter((tone) => looksPink(tone) || looksGolden(tone));

describe("the forms of the picnic", () => {
  it.each(PICNIC_FORMS)("paints the form %s: nothing in it is pink or golden", (form) => {
    const art = PICNIC_ARTS[form];
    const random = cosmeticRandom(7);
    const layers = [art.ground.paint, art.plants.paint, art.near, art.blur].map((paint) =>
      paint(random),
    );
    for (const { tile } of layers) expect(tile).toBeGreaterThan(900);
    expect(colors.size).toBeGreaterThan(50);
    expect(pinkOrGolden()).toEqual([]);
    // The small animals: they walk and fly in the tile of their floor.
    const tile = layers[0]?.tile;
    expect([tile, undefined]).toContain(art.workers?.().tile);
    expect([tile, undefined]).toContain(art.fliers?.().tile);
  });

  it("gives each form its own floor, its own haze and its own light", () => {
    const arts = [PICNIC_ART, ...PICNIC_FORMS.map((form) => PICNIC_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ lights }) => lights)).size).toBeGreaterThanOrEqual(
      PICNIC_FORMS.length,
    );
  });

  it.each(PICNIC_FORMS)(
    "lights the figures of the form %s well: not brighter than the day, not dark",
    (form) => {
      const most = mostLight(PICNIC_ARTS[form].lights);
      const day = mostLight(DAY_LIGHTS);
      most.forEach((value, channel) => {
        expect(value).toBeLessThanOrEqual((day[channel] ?? 0) + 1e-6);
      });
      expect(Math.max(...most)).toBeGreaterThan((day[0] ?? 0) * 0.66);
    },
  );

  it("has sparks only over the grill", () => {
    const glowing = PICNIC_FORMS.filter((form) => PICNIC_ARTS[form].sparks !== undefined);
    expect(glowing).toEqual(["grill"]);
  });
});

describe("the hall of combs", () => {
  it("is gray and brown paper: nothing is pink or golden", () => {
    const context = fakeContext(document.createElement("canvas"));
    for (const paint of [paintCombFloor, paintQueenCap, paintOpenCell]) paint(context);
    for (const wear of [0, 1, 2] as const) paintPaperHex(wear);
    expect(colors.size).toBeGreaterThan(50);
    expect(pinkOrGolden()).toEqual([]);
  });

  it("comes with the ground, and it is painted one time, only if the game needs it", () => {
    const view = createCombFloorView();
    view.update(false, 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.update(true, 600);
    expect(view.object.visible).toBe(true);
    expect(view.object.position.y).toBe(600);
    view.update(true, 0);
    // The solid part hides the ground behind it. The soft edges lie behind the solid part.
    expect(view.object.children).toHaveLength(2);
    const [solid, edges] = view.object.children as Mesh<PlaneGeometry, MeshBasicMaterial>[];
    expect(solid!.material).toMatchObject({ transparent: false, depthWrite: true });
    expect(edges!.material).toMatchObject({ transparent: true, map: solid!.material.map });
    expect(edges!.position.z).toBeLessThan(solid!.position.z);
    view.dispose();
  });
});

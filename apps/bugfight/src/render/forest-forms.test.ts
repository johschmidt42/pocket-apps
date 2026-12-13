import { beforeEach, describe, expect, it, vi } from "vitest";
import { FOREST_FORMS } from "../content/scenes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOREST_ARTS } from "./forest-forms.ts";
import { FOREST_ART } from "./forest-painter.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";
import { paintSapStump, SAP_STUMP_PICTURE } from "./sap-stump-painter.ts";
import { createSapStumpView } from "./sap-stump-view.ts";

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
    ...["moveTo", "lineTo", "quadraticCurveTo", "bezierCurveTo", "arc", "ellipse", "rect", "clip"],
    ...["fill", "stroke", "fillRect", "clearRect", "drawImage"],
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

describe("the forms of the forest", () => {
  it.each(FOREST_FORMS)("paints the form %s: nothing in it is pink or golden", (form) => {
    const art = FOREST_ARTS[form];
    const random = cosmeticRandom(7);
    const layers = [art.ground.paint, art.plants.paint, art.near, art.blur].map((paint) =>
      paint(random),
    );
    for (const { tile } of layers) expect(tile).toBeGreaterThan(900);
    expect(colors.size).toBeGreaterThan(50);
    expect(clearColors().filter((tone) => looksPink(tone) || looksGolden(tone))).toEqual([]);
    // The small animals, if it has some.
    art.workers?.();
    art.fliers?.();
  });

  it("gives each form its own floor and its own haze, and the forest of the free play another one", () => {
    const arts = [FOREST_ART, ...FOREST_FORMS.map((form) => FOREST_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
  });
});

describe("the stump of the stag beetle", () => {
  it("is nearly as wide as the field, and nothing on it is pink or golden", () => {
    expect(2 * SAP_STUMP_PICTURE.radius).toBeLessThan(1600);
    expect(2 * SAP_STUMP_PICTURE.radius).toBeGreaterThan(1400);
    paintSapStump(fakeContext(document.createElement("canvas")));
    expect(colors.size).toBeGreaterThan(50);
    expect(clearColors().filter((tone) => looksPink(tone) || looksGolden(tone))).toEqual([]);
  });

  it("comes with the ground, and it is painted one time, only if the game needs it", () => {
    const view = createSapStumpView();
    view.update(false, 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.update(true, 600);
    expect(view.object.visible).toBe(true);
    expect(view.object.position.y).toBe(600);
    view.update(true, 0);
    expect(view.object.position.y).toBe(0);
    expect(view.object.children).toHaveLength(1);
    view.dispose();
  });
});

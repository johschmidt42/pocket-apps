import { Color } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CAVE_FORMS, CAVE_SHAFT } from "../content/scenes.ts";

import { RELIEF } from "./cave-form-kit.ts";
import { CAVE_ARTS } from "./cave-forms.ts";
import { LAIR_SHAFT } from "./cave-lair-painter.ts";
import { paintBlindFish } from "./cave-lake-painter.ts";
import { CAVE_ART } from "./cave-painter.ts";
import { heapHeight, paintBatShade } from "./cave-roost-painter.ts";
import { paintBeetleWalker, paintShrimpWalker } from "./cave-walkers.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE } from "./forest-kit.ts";
import { DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { WIDTH } from "./paint-canvas.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";
import { SCENE_SCALE } from "./scene-art.ts";
import { artOf } from "./scenes.ts";

/** The colors that the painters used: their strings with `hsl(…)`. */
const colors = new Set<string>();
/** The reliefs that the painters made, as pixels. */
const reliefs: Uint8ClampedArray[] = [];
const fullRelief = { ...RELIEF };

beforeEach(() => {
  colors.clear();
  reliefs.length = 0;
  // A relief in full size has a million pixels: a small one goes through the same functions.
  Object.assign(RELIEF, { wide: 32, high: 64 });
  vi.stubGlobal(
    "ImageData",
    class {
      readonly data: Uint8ClampedArray;
      constructor(pixels: Uint8ClampedArray) {
        this.data = pixels;
        reliefs.push(pixels);
      }
    },
  );
  const gradient = { addColorStop: (_: number, color: string) => colors.add(color) };
  // jsdom has no 2D canvas: this one does nothing, and it collects the colors.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      new Proxy(
        {},
        {
          get: () => () => gradient,
          set: (_, name, value) => {
            if ((name === "fillStyle" || name === "strokeStyle") && typeof value === "string")
              colors.add(value);
            return true;
          },
        },
      ) as never,
  );
});

afterEach(() => {
  Object.assign(RELIEF, fullRelief);
  vi.unstubAllGlobals();
});

/** The colors that a player can see as a color of their own: not the faint ones of lights and shades. */
function wrongColors(): Tone[] {
  return [...colors]
    .map((color) => (color.match(/-?[\d.]+/g) ?? []).map(Number))
    .filter(([, , , alpha = 1]) => alpha >= 0.5)
    .map(([hue = 0, saturation = 0, lightness = 0]) => ({ hue, saturation, lightness }))
    .filter((tone) => looksPink(tone) || looksGolden(tone));
}

/** The most light that a surface can get, as red, green and blue. */
function mostLight(lights: SceneLights): number[] {
  const sum = new Color(0, 0, 0);
  for (const light of [...lights.beams, lights.around]) {
    sum.add(new Color(light.color).multiplyScalar(light.strength));
  }
  return sum.toArray();
}

function testContext(): CanvasRenderingContext2D {
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) throw new Error("The test has no canvas.");
  return context;
}

describe("the forms of the cave", () => {
  it.each(CAVE_FORMS)("paints the form %s: nothing in it is pink or golden", (form) => {
    const art = CAVE_ARTS[form];
    const random = cosmeticRandom(7);
    const layers = [art.ground.paint, art.plants.paint, art.near, art.blur].map((paint) =>
      paint(random),
    );
    for (const { tile } of layers) expect(tile).toBeGreaterThan(900);
    expect(colors.size).toBeGreaterThan(50);
    expect(wrongColors()).toEqual([]);
    expect([layers[0]?.tile, undefined]).toContain(art.workers?.().tile);
    expect([layers[0]?.tile, undefined]).toContain(art.fliers?.().tile);
    // The ground is a relief: many shades, and dull (no channel is full).
    const pixels = reliefs[0] ?? new Uint8ClampedArray();
    const shown = [...pixels].filter((_, index) => index % 4 !== 3);
    expect(new Set(shown).size).toBeGreaterThan(20);
    expect(Math.max(...shown)).toBeLessThan(200);
  });

  it("paints without a relief where the browser has no pictures", () => {
    vi.unstubAllGlobals();
    CAVE_ARTS.lair.ground.paint(cosmeticRandom(7));
    expect(reliefs).toHaveLength(0);
  });

  it("gives each form its own floor, its own haze and its own light", () => {
    const arts = [CAVE_ART, ...CAVE_FORMS.map((form) => CAVE_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ plants }) => plants.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ lights }) => lights)).size).toBe(arts.length);
  });

  it("shows the art of the form, and the free play without a form", () => {
    for (const form of CAVE_FORMS) expect(artOf("cave", form)).toBe(CAVE_ARTS[form]);
    expect(artOf("cave", null)).toBe(CAVE_ART);
  });

  it.each(CAVE_FORMS)(
    "lights the figures of the form %s well: not brighter than the day, not dark",
    (form) => {
      const most = mostLight(CAVE_ARTS[form].lights);
      const day = mostLight(DAY_LIGHTS);
      most.forEach((value, channel) => {
        expect(value).toBeLessThanOrEqual((day[channel] ?? 0) + 1e-6);
      });
      expect(Math.max(...most)).toBeGreaterThan((day[0] ?? 0) * 0.66);
    },
  );

  it("moves the things on the ground with the ground, and keeps the walkers in the field", () => {
    for (const form of CAVE_FORMS) {
      const { ground, plants, workers } = CAVE_ARTS[form];
      expect(plants.speed).toBe(ground.speed);
      for (const { x, y } of (workers?.().trails ?? []).flatMap(({ loop }) => loop)) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(WIDTH);
        expect(y).toBeGreaterThan(-FORM_TILE);
        expect(y).toBeLessThan(2 * FORM_TILE);
      }
    }
  });

  it("stops the flight only over the shaft of the lair, at the place that the content names", () => {
    const { lair } = CAVE_ARTS;
    expect(lair.arena).toBe(FORM_TILE / 2);
    expect(LAIR_SHAFT.x).toBeCloseTo(WIDTH / 2 + CAVE_SHAFT.x / SCENE_SCALE, 6);
    expect(LAIR_SHAFT.y).toBeCloseTo(FORM_TILE / 2 - CAVE_SHAFT.y / SCENE_SCALE, 6);
    expect(LAIR_SHAFT.radius * SCENE_SCALE).toBeCloseTo(CAVE_SHAFT.radius, 6);
    for (const form of CAVE_FORMS.filter((one) => one !== "lair")) {
      expect(CAVE_ARTS[form].arena).toBeUndefined();
    }
  });

  it("paints the small life: the shades of the bats, the blind fish, the beetle, the shrimp, the leaves", () => {
    const paints = [
      paintBatShade,
      paintBlindFish,
      (context: CanvasRenderingContext2D) => {
        for (const step of [0, 1]) paintBeetleWalker(context, 0, step);
      },
      (context: CanvasRenderingContext2D) => {
        for (const step of [0, 1]) paintShrimpWalker(context, 0, step);
      },
      (context: CanvasRenderingContext2D) => {
        for (const paint of CAVE_ARTS.mouth.water?.drifters?.paints ?? [])
          paint(context, cosmeticRandom(3));
      },
    ];
    for (const paint of paints) {
      colors.clear();
      paint(testContext());
      expect(colors.size).toBeGreaterThan(0);
      expect(wrongColors()).toEqual([]);
    }
    expect(CAVE_ARTS.roost.water?.fish?.wings).toBe(true);
    expect(CAVE_ARTS.lake.water?.fish?.wings).toBeUndefined();
  });

  it("heaps the guano: high in the middle of a heap, flat between the heaps", () => {
    expect(heapHeight(330, 380)).toBeCloseTo(90, 6);
    expect(heapHeight(330, 500)).toBeGreaterThan(0);
    expect(heapHeight(330, 500)).toBeLessThan(90);
    expect(heapHeight(800, 380)).toBe(0);
    expect(heapHeight(330, 0)).toBe(heapHeight(330, FORM_TILE));
  });
});

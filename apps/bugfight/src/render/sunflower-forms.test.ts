import { Color } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SUNFLOWER_FORMS } from "../content/scenes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE } from "./forest-kit.ts";
import { DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { WIDTH } from "./paint-canvas.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";
import { PLANTS_SPEED } from "./scene-art.ts";
import { artOf } from "./scenes.ts";
import { BLOSSOM_SPEED } from "./sunflower-blossoms-painter.ts";
import { TOP_LEFT } from "./sunflower-form-kit.ts";
import { SUNFLOWER_ARTS } from "./sunflower-forms.ts";
import { SIDE_LIGHT } from "./sunflower-gale-painter.ts";
import { SUNFLOWER_ART } from "./sunflower-painter.ts";
import { ROWS_OPEN_BAND } from "./sunflower-rows-painter.ts";
import { GREAT_FLOWER } from "./sunflower-sunset-painter.ts";

/** The colors that the painters used: their strings with `hsl(…)`. */
const colors = new Set<string>();

beforeEach(() => {
  colors.clear();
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

/** The colors that a player can see as a color of their own: not the faint ones of lights and shades. */
function clearColors(): Tone[] {
  return [...colors]
    .map((color) => (color.match(/-?[\d.]+/g) ?? []).map(Number))
    .filter(([, , , alpha = 1]) => alpha >= 0.5)
    .map(([hue = 0, saturation = 0, lightness = 0]) => ({ hue, saturation, lightness }));
}

/** The most light that a surface can get, as red, green and blue. */
function mostLight(lights: SceneLights): number[] {
  const sum = new Color(0, 0, 0);
  for (const light of [...lights.beams, lights.around]) {
    sum.add(new Color(light.color).multiplyScalar(light.strength));
  }
  return sum.toArray();
}

/** The places of all ants of a form on their loops. */
function antPlaces(form: (typeof SUNFLOWER_FORMS)[number]) {
  return (SUNFLOWER_ARTS[form].workers?.().trails ?? []).flatMap(({ loop }) => loop);
}

describe("the forms of the sunflower field", () => {
  it.each(SUNFLOWER_FORMS)("paints the form %s: nothing in it is pink or golden", (form) => {
    const art = SUNFLOWER_ARTS[form];
    const random = cosmeticRandom(7);
    const layers = [art.ground.paint, art.plants.paint, art.near, art.blur].map((paint) =>
      paint(random),
    );
    for (const { tile } of layers) expect(tile).toBeGreaterThan(900);
    expect(colors.size).toBeGreaterThan(50);
    expect(clearColors().filter((tone) => looksPink(tone) || looksGolden(tone))).toEqual([]);
    expect([layers[0]?.tile, undefined]).toContain(art.workers?.().tile);
    expect([layers[0]?.tile, undefined]).toContain(art.fliers?.().tile);
  });

  it("gives each form its own floor, its own haze and its own light", () => {
    const arts = [SUNFLOWER_ART, ...SUNFLOWER_FORMS.map((form) => SUNFLOWER_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ plants }) => plants.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ lights }) => lights)).size).toBe(arts.length);
  });

  it("shows the art of the form, and the free play without a form", () => {
    for (const form of SUNFLOWER_FORMS) {
      expect(artOf("sunflowers", form)).toBe(SUNFLOWER_ARTS[form]);
    }
    expect(artOf("sunflowers", null)).toBe(SUNFLOWER_ART);
  });

  it.each(SUNFLOWER_FORMS)(
    "lights the figures of the form %s well: not brighter than the day, not dark",
    (form) => {
      const most = mostLight(SUNFLOWER_ARTS[form].lights);
      const day = mostLight(DAY_LIGHTS);
      most.forEach((value, channel) => {
        expect(value).toBeLessThanOrEqual((day[channel] ?? 0) + 1e-6);
      });
      expect(Math.max(...most)).toBeGreaterThan((day[0] ?? 0) * 0.66);
    },
  );

  it("moves the things on the ground with the ground, and only the tall flowers faster", () => {
    const high = new Map([
      ["rows", PLANTS_SPEED],
      ["blossoms", BLOSSOM_SPEED],
    ]);
    for (const form of SUNFLOWER_FORMS) {
      const { ground, plants } = SUNFLOWER_ARTS[form];
      expect(plants.speed).toBe(high.get(form) ?? ground.speed);
      expect(plants.speed).toBeGreaterThanOrEqual(ground.speed);
    }
  });

  it("lets the ants walk in the field, and in the rows only where no tall plant hangs over them", () => {
    const rows = antPlaces("rows");
    expect(rows.length).toBeGreaterThan(100);
    for (const { x } of rows) {
      expect(x).toBeGreaterThan(ROWS_OPEN_BAND.left);
      expect(x).toBeLessThan(ROWS_OPEN_BAND.right);
    }
    for (const form of ["edge", "wildflowers", "stubble", "scarecrow"] as const) {
      const places = antPlaces(form);
      expect(places.length).toBeGreaterThan(100);
      for (const { x, y } of places) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(WIDTH);
        expect(y).toBeGreaterThan(-FORM_TILE);
        expect(y).toBeLessThan(2 * FORM_TILE);
      }
    }
  });

  it("paints the storm for the turned camera: the light is at the top left of the screen", () => {
    // The camera turns by 90 degrees: down in the painting is left on the screen, and right in it is down.
    const onScreen = { x: -SIDE_LIGHT.y, y: SIDE_LIGHT.x };
    expect(onScreen.x).toBeCloseTo(TOP_LEFT.x, 6);
    expect(onScreen.y).toBeCloseTo(TOP_LEFT.y, 6);
    // No insect flies or walks in the storm.
    expect(SUNFLOWER_ARTS.gale.fliers).toBeNull();
    expect(SUNFLOWER_ARTS.gale.workers).toBeNull();
  });

  it("blows gusts, dust and straw down the slope, never in the color of a shot or of pollen", () => {
    const storm = SUNFLOWER_ARTS.gale.water;
    const films = storm?.films ?? [];
    expect(films).toHaveLength(2);
    for (const { color } of films) {
      const { h, s, l } = new Color(color).getHSL({ h: 0, s: 0, l: 0 }, "srgb");
      const tone = { hue: h * 360, saturation: s * 100, lightness: l * 100 };
      expect(looksPink(tone) || looksGolden(tone)).toBe(false);
    }
    const drifters = storm?.drifters;
    expect(drifters?.down).toBeGreaterThan(SUNFLOWER_ARTS.gale.ground.speed);
    const context = document.createElement("canvas").getContext("2d");
    if (context === null) throw new Error("The test has no canvas.");
    colors.clear();
    for (const paint of drifters?.paints ?? []) paint(context, cosmeticRandom(3));
    expect(colors.size).toBeGreaterThan(0);
    expect(clearColors().filter((tone) => looksPink(tone) || looksGolden(tone))).toEqual([]);
  });

  it("stops the flight on the disc of the largest flower at sunset, with nothing that flies or walks", () => {
    const { sunset } = SUNFLOWER_ARTS;
    expect(sunset.arena).toBe(FORM_TILE / 2);
    expect(GREAT_FLOWER.center).toEqual({ x: WIDTH / 2, y: sunset.arena });
    expect(sunset.fliers).toBeNull();
    expect(sunset.workers).toBeNull();
    // The other forms have no arena: the fight with the end boss is only at sunset.
    for (const form of SUNFLOWER_FORMS.filter((one) => one !== "sunset")) {
      expect(SUNFLOWER_ARTS[form].arena).toBeUndefined();
    }
  });
});

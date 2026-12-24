import { Color } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTUMN_FORMS } from "../content/scenes.ts";
import { AUTUMN_ARTS } from "./autumn-forms.ts";
import { AUTUMN_ART } from "./autumn-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE } from "./forest-kit.ts";
import { DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { WIDTH } from "./paint-canvas.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";
import { artOf } from "./scenes.ts";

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

/** A bright blue is the color of ice as an enemy or a shield shows it. */
const looksBlue = ({ hue, saturation, lightness }: Tone) =>
  hue > 175 && hue < 260 && saturation > 25 && lightness > 25;

/** The most light that a surface can get, as red, green and blue. */
function mostLight(lights: SceneLights): number[] {
  const sum = new Color(0, 0, 0);
  for (const light of [...lights.beams, lights.around]) {
    sum.add(new Color(light.color).multiplyScalar(light.strength));
  }
  return sum.toArray();
}

const ARENAS = ["woodpile", "fog", "leafpile"] as const;

describe("the forms of the autumn garden", () => {
  it.each(AUTUMN_FORMS)(
    "paints the form %s: nothing in it is pink, golden or bright blue",
    (form) => {
      const art = AUTUMN_ARTS[form];
      const random = cosmeticRandom(7);
      const layers = [art.ground.paint, art.plants.paint, art.near, art.blur].map((paint) =>
        paint(random),
      );
      for (const { tile } of layers) expect(tile).toBeGreaterThan(900);
      expect(colors.size).toBeGreaterThan(50);
      expect(
        clearColors().filter((tone) => looksPink(tone) || looksGolden(tone) || looksBlue(tone)),
      ).toEqual([]);
      expect([layers[0]?.tile, undefined]).toContain(art.workers?.().tile);
      expect([layers[0]?.tile, undefined]).toContain(art.fliers?.().tile);
    },
  );

  it("gives each form its own floor, its own haze and its own light", () => {
    const arts = [AUTUMN_ART, ...AUTUMN_FORMS.map((form) => AUTUMN_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ plants }) => plants.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ lights }) => lights)).size).toBe(arts.length);
  });

  it("shows the art of the form, and the free play without a form", () => {
    for (const form of AUTUMN_FORMS) expect(artOf("autumn", form)).toBe(AUTUMN_ARTS[form]);
    expect(artOf("autumn", null)).toBe(AUTUMN_ART);
  });

  it.each(AUTUMN_FORMS)(
    "lights the figures of the form %s well: not brighter than the day, not dark",
    (form) => {
      const most = mostLight(AUTUMN_ARTS[form].lights);
      const day = mostLight(DAY_LIGHTS);
      most.forEach((value, channel) => {
        expect(value).toBeLessThanOrEqual((day[channel] ?? 0) + 1e-6);
      });
      expect(Math.max(...most)).toBeGreaterThan((day[0] ?? 0) * 0.66);
    },
  );

  it("moves the things with the ground, only the garden deep below the wall of ivy is slower", () => {
    expect(AUTUMN_ARTS.ivy.ground.speed).toBeLessThan(AUTUMN_ARTS.ivy.plants.speed);
    for (const form of AUTUMN_FORMS.filter((one) => one !== "ivy")) {
      const { ground, plants } = AUTUMN_ARTS[form];
      expect(ground.speed).toBe(plants.speed);
    }
  });

  it("lets the small animals walk and fly in the field", () => {
    for (const form of ["orchard", "oak", "chestnuts", "pumpkins", "frost", "feast"] as const) {
      const places = (AUTUMN_ARTS[form].workers?.().trails ?? []).flatMap(({ loop }) => loop);
      expect(places.length).toBeGreaterThan(20);
      for (const { x, y } of places) {
        expect(x).toBeGreaterThan(-120);
        expect(x).toBeLessThan(WIDTH + 120);
        expect(y).toBeGreaterThan(-FORM_TILE);
        expect(y).toBeLessThan(2 * FORM_TILE);
      }
    }
    for (const form of ["orchard", "ivy", "pumpkins", "feast"] as const) {
      expect(AUTUMN_ARTS[form].fliers?.().fliers.length).toBeGreaterThan(3);
    }
  });

  it("stops the flight at the arenas of the three bosses, with nothing that flies or walks", () => {
    for (const form of ARENAS) {
      const { arena, fliers, workers } = AUTUMN_ARTS[form];
      expect(arena).toBe(FORM_TILE / 2);
      expect(fliers).toBeNull();
      expect(workers).toBeNull();
    }
    for (const form of AUTUMN_FORMS.filter((one) => !ARENAS.some((arena) => arena === one))) {
      expect(AUTUMN_ARTS[form].arena).toBeUndefined();
    }
  });

  it("blows leaves over the meadow, and keeps the fog and the steam thin", () => {
    const films = AUTUMN_FORMS.flatMap((form) => AUTUMN_ARTS[form].water?.films ?? []);
    expect(films.length).toBeGreaterThan(4);
    for (const { color, strength } of films) {
      const { h, s, l } = new Color(color).getHSL({ h: 0, s: 0, l: 0 }, "srgb");
      const tone = { hue: h * 360, saturation: s * 100, lightness: l * 100 };
      expect(looksPink(tone) || looksGolden(tone)).toBe(false);
      // Fog and steam never hide what is under them. The dark shade of the clouds can be stronger.
      expect(strength).toBeLessThan(tone.lightness > 20 ? 0.4 : 0.6);
    }
    const drifters = AUTUMN_ARTS.meadow.water?.drifters;
    expect(drifters?.down).toBeGreaterThan(AUTUMN_ARTS.meadow.ground.speed);
    const context = document.createElement("canvas").getContext("2d");
    if (context === null) throw new Error("The test has no canvas.");
    colors.clear();
    for (const paint of drifters?.paints ?? []) paint(context, cosmeticRandom(3));
    expect(colors.size).toBeGreaterThan(0);
    expect(clearColors().filter((tone) => looksPink(tone) || looksGolden(tone))).toEqual([]);
  });
});

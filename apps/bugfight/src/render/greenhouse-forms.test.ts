import { Color } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GREENHOUSE_FORMS } from "../content/scenes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE } from "./forest-kit.ts";
import { GREENHOUSE_ARTS } from "./greenhouse-forms.ts";
import { GREENHOUSE_ART } from "./greenhouse-painter.ts";
import { PALM_OPEN_BAND } from "./greenhouse-palmhouse-painter.ts";
import { OPEN_BAND } from "./greenhouse-shapes.ts";
import { DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { WIDTH } from "./paint-canvas.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";
import { PLANTS_SPEED } from "./scene-art.ts";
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

/** The most light that a surface can get, as red, green and blue. */
function mostLight(lights: SceneLights): number[] {
  const sum = new Color(0, 0, 0);
  for (const light of [...lights.beams, lights.around]) {
    sum.add(new Color(light.color).multiplyScalar(light.strength));
  }
  return sum.toArray();
}

/** The places of all ants of a form on their loops. */
function antPlaces(form: (typeof GREENHOUSE_FORMS)[number]) {
  return (GREENHOUSE_ARTS[form].workers?.().trails ?? []).flatMap(({ loop }) => loop);
}

describe("the forms of the greenhouse", () => {
  it.each(GREENHOUSE_FORMS)("paints the form %s: nothing in it is pink or golden", (form) => {
    const art = GREENHOUSE_ARTS[form];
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
    const arts = [GREENHOUSE_ART, ...GREENHOUSE_FORMS.map((form) => GREENHOUSE_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ plants }) => plants.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ lights }) => lights)).size).toBe(arts.length);
  });

  it("shows the art of the form, and the free play without a form", () => {
    for (const form of GREENHOUSE_FORMS) {
      expect(artOf("greenhouse", form)).toBe(GREENHOUSE_ARTS[form]);
    }
    expect(artOf("greenhouse", null)).toBe(GREENHOUSE_ART);
  });

  it.each(GREENHOUSE_FORMS)(
    "lights the figures of the form %s well: not brighter than the day, not dark",
    (form) => {
      const most = mostLight(GREENHOUSE_ARTS[form].lights);
      const day = mostLight(DAY_LIGHTS);
      most.forEach((value, channel) => {
        expect(value).toBeLessThanOrEqual((day[channel] ?? 0) + 1e-6);
      });
      expect(Math.max(...most)).toBeGreaterThan((day[0] ?? 0) * 0.66);
    },
  );

  it("moves the things on the floor with the floor, and only high leaves faster", () => {
    const high = new Map([
      ["tomatoes", PLANTS_SPEED],
      ["orchids", 46],
      ["palmhouse", PLANTS_SPEED],
    ]);
    for (const form of GREENHOUSE_FORMS) {
      const { ground, plants } = GREENHOUSE_ARTS[form];
      expect(plants.speed).toBe(high.get(form) ?? ground.speed);
      expect(plants.speed).toBeGreaterThanOrEqual(ground.speed);
    }
  });

  it("lets the ants walk only where no high leaf hangs over them", () => {
    const tomatoes = antPlaces("tomatoes");
    expect(tomatoes.length).toBeGreaterThan(100);
    for (const { x } of tomatoes) {
      expect(x).toBeGreaterThan(OPEN_BAND.left);
      expect(x).toBeLessThan(OPEN_BAND.right);
    }
    const palms = antPlaces("palmhouse");
    expect(palms.length).toBeGreaterThan(100);
    for (const { x } of palms) {
      expect(x).toBeGreaterThan(PALM_OPEN_BAND.left);
      expect(x).toBeLessThan(PALM_OPEN_BAND.right);
    }
    // In the other forms, the ants walk on the floor in the field.
    for (const form of ["potting", "cacti", "carnivores"] as const) {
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

  it("lets the spiders of the orchids walk on the open floor in the middle", () => {
    const trails = GREENHOUSE_ARTS.orchids.workers?.().trails ?? [];
    expect(trails.length).toBeGreaterThan(0);
    for (const { x } of trails.flatMap(({ loop }) => loop)) {
      expect(x).toBeGreaterThan(500);
      expect(x).toBeLessThan(WIDTH - 500);
    }
  });

  it("has a soft mist in the orchid house that never hides a thing", () => {
    const films = GREENHOUSE_ARTS.orchids.water?.films ?? [];
    expect(films.length).toBe(1);
    for (const { color, strength } of films) {
      expect(strength).toBeLessThan(0.25);
      const { h, s, l } = new Color(color).getHSL({ h: 0, s: 0, l: 0 }, "srgb");
      const tone = { hue: h * 360, saturation: s * 100, lightness: l * 100 };
      expect(looksPink(tone) || looksGolden(tone)).toBe(false);
    }
  });

  it("stops the flight on the crown of the giant bromeliad under the dome, with nothing that flies or walks", () => {
    const dome = GREENHOUSE_ARTS.dome;
    expect(dome.arena).toBe(FORM_TILE / 2);
    expect(dome.fliers).toBeNull();
    expect(dome.workers).toBeNull();
    // The other forms have no arena: the fight with the mantis is only under the dome.
    for (const form of GREENHOUSE_FORMS.filter((one) => one !== "dome")) {
      expect(GREENHOUSE_ARTS[form].arena).toBeUndefined();
    }
  });
});

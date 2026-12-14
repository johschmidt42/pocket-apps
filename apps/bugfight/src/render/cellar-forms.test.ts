import { Color } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ARENA_LAMPS, CELLAR_LAMPS, LAMPS } from "../content/lamps.ts";
import { CELLAR_FORMS, WELL_COVER } from "../content/scenes.ts";
import { FIELD } from "../sim/field.ts";
import { createBackground } from "./background.ts";
import { CELLAR_ARTS } from "./cellar-forms.ts";
import { CELLAR_ART } from "./cellar-painter.ts";
import { WELL_MIDDLE } from "./cellar-well-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { WIDTH } from "./paint-canvas.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";
import { SCENE_SCALE } from "./scene-art.ts";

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

describe("the forms of the cellar", () => {
  it.each(CELLAR_FORMS)("paints the form %s: nothing in it is pink or golden", (form) => {
    const art = CELLAR_ARTS[form];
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

  it("moves its water, its steam and its sparks with colors that are not pink or golden", () => {
    const looks = CELLAR_FORMS.map((form) => CELLAR_ARTS[form]).flatMap(({ water, sparks }) => [
      ...(water?.films ?? []),
      ...(water?.marks === undefined ? [] : [water.marks]),
      ...(sparks === undefined ? [] : [sparks]),
    ]);
    expect(looks.length).toBeGreaterThan(5);
    for (const { color } of looks) {
      const { h, s, l } = new Color(color).getHSL({ h: 0, s: 0, l: 0 }, "srgb");
      const tone = { hue: h * 360, saturation: s * 100, lightness: l * 100 };
      expect(looksPink(tone) || looksGolden(tone)).toBe(false);
    }
  });

  it("gives each form its own floor, its own haze and its own light", () => {
    const arts = [CELLAR_ART, ...CELLAR_FORMS.map((form) => CELLAR_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ plants }) => plants.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ lights }) => lights)).size).toBe(arts.length);
  });

  it.each(CELLAR_FORMS)(
    "lights the figures of the form %s well: not brighter than the day, not dark",
    (form) => {
      const most = mostLight(CELLAR_ARTS[form].lights);
      const day = mostLight(DAY_LIGHTS);
      most.forEach((value, channel) => {
        expect(value).toBeLessThanOrEqual((day[channel] ?? 0) + 1e-6);
      });
      expect(Math.max(...most)).toBeGreaterThan((day[0] ?? 0) * 0.66);
    },
  );

  it.each(CELLAR_FORMS)("moves the floor of the form %s as fast as its lamps", (form) => {
    const { ground, plants } = CELLAR_ARTS[form];
    expect(ground.speed * SCENE_SCALE).toBeCloseTo(LAMPS.groundSpeed, 6);
    expect(plants.speed).toBe(ground.speed);
  });

  it("puts the cover of the well where the boss looks for it, when the flight ends", () => {
    const arena = CELLAR_ARTS.well.arena ?? 0;
    expect((WELL_MIDDLE.x - WIDTH / 2) * SCENE_SCALE).toBeCloseTo(WELL_COVER.x, 6);
    expect((arena - WELL_MIDDLE.y) * SCENE_SCALE).toBeCloseTo(WELL_COVER.y, 6);
    expect(WELL_MIDDLE.radius * SCENE_SCALE).toBeCloseTo(WELL_COVER.radius, 6);
    // No lamp hangs over the cover: the fight is there.
    expect(CELLAR_LAMPS.well.places).toBe(ARENA_LAMPS);
    for (const { x, y } of ARENA_LAMPS) {
      expect(Math.hypot(x - WELL_COVER.x, y - WELL_COVER.y)).toBeGreaterThan(
        WELL_COVER.radius + 45,
      );
      expect(Math.abs(y)).toBeLessThan(FIELD.height / 2 - 40);
    }
  });

  it("has moving water in the drain, steam over the pipes and glitter on the coal", () => {
    const filmsOf = (form: "drain" | "boiler" | "coal" | "vault") => {
      const background = createBackground("cellar", 3, form);
      background.update(0.5, 1);
      const films = background.object.getObjectByName("water-films")?.children.length ?? 0;
      background.dispose();
      return films;
    };
    expect(filmsOf("drain")).toBe(2);
    expect(filmsOf("boiler")).toBe(1);
    expect(filmsOf("coal")).toBe(1);
    expect(filmsOf("vault")).toBe(0);
    // The ledges of the drain lie over its water.
    for (const { over } of CELLAR_ARTS.drain.water?.films ?? []) expect(over).toBe("ground");
    // The steam never hides a thing.
    for (const { strength } of CELLAR_ARTS.boiler.water?.films ?? []) {
      expect(strength).toBeLessThan(0.25);
    }
  });
});

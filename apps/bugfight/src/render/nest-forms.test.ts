import { Color } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NEST_FORMS } from "../content/scenes.ts";
import { ANTNEST_ART } from "./antnest-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { NEST_ARTS } from "./nest-forms.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";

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
    .filter((color) => color.startsWith("hsl"))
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

describe("the forms of the ant nest", () => {
  it.each(NEST_FORMS)("paints the form %s: nothing in it is pink or golden", (form) => {
    const art = NEST_ARTS[form];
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

  it("gives each form its own floor, its own things, its own haze and its own light", () => {
    const arts = [ANTNEST_ART, ...NEST_FORMS.map((form) => NEST_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ plants }) => plants.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ lights }) => lights)).size).toBe(arts.length);
  });

  it.each(NEST_FORMS)(
    "lights the figures of the form %s well: not brighter than the day, not dark",
    (form) => {
      const most = mostLight(NEST_ARTS[form].lights);
      const day = mostLight(DAY_LIGHTS);
      most.forEach((value, channel) => {
        expect(value).toBeLessThanOrEqual((day[channel] ?? 0) + 1e-6);
      });
      expect(Math.max(...most)).toBeGreaterThan((day[0] ?? 0) * 0.66);
    },
  );

  it.each(NEST_FORMS)("moves the things of the form %s with its floor, and has ants", (form) => {
    const { ground, plants, workers } = NEST_ARTS[form];
    expect(plants.speed).toBe(ground.speed);
    expect(workers?.().workers.length ?? 0).toBeGreaterThan(20);
  });
});

import { AmbientLight, Color, DirectionalLight, type Light } from "three";
import { describe, expect, it } from "vitest";
import { createLights, DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { ANTNEST_LIGHTS } from "./antnest-painter.ts";
import { CELLAR_LIGHTS } from "./cellar-painter.ts";
import { GREENHOUSE_LIGHTS } from "./greenhouse-painter.ts";
import { NIGHT_LIGHTS } from "./night-painter.ts";

/** The most light that a surface can get from a set of lights, as red, green and blue: all lights at full strength. */
function mostLight(lights: SceneLights): [number, number, number] {
  const sum = new Color(0, 0, 0);
  for (const light of [...lights.beams, lights.around]) {
    sum.add(new Color(light.color).multiplyScalar(light.strength));
  }
  return [sum.r, sum.g, sum.b];
}

describe("the lights of a scene", () => {
  it("dims all lights to a part of their strength, and a new scene keeps the part of its own lights", () => {
    const lights = createLights(DAY_LIGHTS);
    lights.dim(0.5);
    const [sun, around] = lights.object.children as Light[];
    expect(sun?.intensity).toBeCloseTo(1.1);
    expect(around?.intensity).toBeCloseTo(0.45);
    lights.dim(1);
    expect(sun?.intensity).toBeCloseTo(2.2);
    lights.set(NIGHT_LIGHTS);
    lights.dim(1);
    const strengths = (lights.object.children as Light[]).map((light) => light.intensity);
    expect(strengths).toEqual([
      ...NIGHT_LIGHTS.beams.map((beam) => beam.strength),
      NIGHT_LIGHTS.around.strength,
    ]);
  });

  it("keeps the light of the day: the white sun from the top left, and white light from all sides", () => {
    expect(DAY_LIGHTS).toEqual({
      beams: [{ color: "#ffffff", strength: 2.2, from: [-0.6, 0.8, 1] }],
      around: { color: "#ffffff", strength: 0.9 },
    });
  });

  it("makes one three.js light for each light of the set", () => {
    const lights = createLights(DAY_LIGHTS);
    expect(lights.object.children).toHaveLength(2);
    const [sun, around] = lights.object.children as Light[];
    expect(sun).toBeInstanceOf(DirectionalLight);
    expect(sun!.intensity).toBe(2.2);
    expect(sun!.color.getHexString()).toBe("ffffff");
    expect(sun!.position.toArray()).toEqual([-0.6, 0.8, 1]);
    expect(around).toBeInstanceOf(AmbientLight);
    expect(around!.intensity).toBe(0.9);
    expect(around!.color.getHexString()).toBe("ffffff");
  });

  it("puts the lights of the night in place of the lights of the day, and back", () => {
    const lights = createLights(DAY_LIGHTS);
    const day = [...lights.object.children];
    lights.set(NIGHT_LIGHTS);
    expect(lights.object.children).toHaveLength(3);
    for (const light of day) expect(lights.object.children).not.toContain(light);
    const [moon, lantern, around] = lights.object.children as Light[];
    expect(moon).toBeInstanceOf(DirectionalLight);
    expect(lantern).toBeInstanceOf(DirectionalLight);
    expect(around).toBeInstanceOf(AmbientLight);
    // The moon is where the sun is by day. The lantern is low at the right.
    expect(moon!.position.toArray()).toEqual([-0.6, 0.8, 1]);
    expect(lantern!.position.x).toBeGreaterThan(0);
    expect(lantern!.position.y).toBeLessThan(0);

    lights.set(DAY_LIGHTS);
    expect(lights.object.children).toHaveLength(2);
    expect((lights.object.children[0] as Light).intensity).toBe(2.2);
  });

  it("makes the moon cool and the lantern warm", () => {
    const [moon, lantern] = NIGHT_LIGHTS.beams.map((beam) => new Color(beam.color));
    expect(moon!.b).toBeGreaterThan(moon!.r);
    expect(lantern!.r).toBeGreaterThan(lantern!.b);
    // The moon is the main light of the night: it is the stronger one, and it shines on the front of a figure.
    expect(NIGHT_LIGHTS.beams[0]!.strength).toBeGreaterThan(NIGHT_LIGHTS.beams[1]!.strength);
    expect(NIGHT_LIGHTS.beams[0]!.from[2]).toBeGreaterThan(0);
    // The lantern is behind the figures: it lights only their right edge.
    expect(NIGHT_LIGHTS.beams[1]!.from[2]).toBeLessThan(0);
  });

  it("lights the cellar with a cool window and a warm lamp, and never more than the day: no figure glows", () => {
    const [window, lamp] = CELLAR_LIGHTS.beams.map((beam) => new Color(beam.color));
    expect(window!.b).toBeGreaterThan(window!.r);
    expect(lamp!.r).toBeGreaterThan(lamp!.b);
    // The window is the main light: it comes from where the sun is by day.
    expect(CELLAR_LIGHTS.beams[0]!.from).toEqual(DAY_LIGHTS.beams[0]!.from);
    expect(CELLAR_LIGHTS.beams[0]!.strength).toBeGreaterThan(CELLAR_LIGHTS.beams[1]!.strength);
    const day = mostLight(DAY_LIGHTS);
    mostLight(CELLAR_LIGHTS).forEach((value, channel) => {
      expect(value).toBeLessThan(day[channel]!);
      // The figures stay easy to read on the dark stone: the cellar has more than 85 % of the light of the day.
      expect(value).toBeGreaterThan(0.85 * day[channel]!);
    });
  });

  it("lights the ant nest with a dim, warm light from above, and never more than the day: no figure glows", () => {
    const [light] = ANTNEST_LIGHTS.beams;
    // The light falls through the holes in the roof, from where the sun is by day, a little weaker than the sun.
    expect(ANTNEST_LIGHTS.beams).toHaveLength(1);
    expect(light!.from).toEqual(DAY_LIGHTS.beams[0]!.from);
    expect(light!.strength).toBeLessThan(DAY_LIGHTS.beams[0]!.strength);
    // Warm: more red than green, more green than blue.
    for (const color of [light!.color, ANTNEST_LIGHTS.around.color].map((one) => new Color(one))) {
      expect(color.r).toBeGreaterThan(color.g);
      expect(color.g).toBeGreaterThan(color.b);
    }
    const day = mostLight(DAY_LIGHTS);
    mostLight(ANTNEST_LIGHTS).forEach((value, channel) => {
      expect(value).toBeLessThan(day[channel]!);
      // The figures stay easy to read on the dark loam: more than 70 % of the light of the day.
      expect(value).toBeGreaterThan(0.7 * day[channel]!);
    });
  });

  it("lights the greenhouse with a softer sun and more light from all sides, and never more than the day", () => {
    const [sun] = GREENHOUSE_LIGHTS.beams;
    // The glass scatters the sun: the sun is weaker than outside, the light from all sides is stronger.
    expect(GREENHOUSE_LIGHTS.beams).toHaveLength(1);
    expect(sun!.from).toEqual(DAY_LIGHTS.beams[0]!.from);
    expect(sun!.strength).toBeLessThan(DAY_LIGHTS.beams[0]!.strength);
    expect(GREENHOUSE_LIGHTS.around.strength).toBeGreaterThan(DAY_LIGHTS.around.strength);
    // A little warm and green: more green than blue.
    const around = new Color(GREENHOUSE_LIGHTS.around.color);
    expect(around.g).toBeGreaterThan(around.b);
    const day = mostLight(DAY_LIGHTS);
    mostLight(GREENHOUSE_LIGHTS).forEach((value, channel) => {
      expect(value).toBeLessThan(day[channel]!);
      expect(value).toBeGreaterThan(0.8 * day[channel]!);
    });
  });

  it("gives no surface more light at night than by day: no figure starts to glow", () => {
    const day = mostLight(DAY_LIGHTS);
    const night = mostLight(NIGHT_LIGHTS);
    night.forEach((value, channel) => {
      expect(value).toBeLessThan(day[channel]!);
      // The figures stay easy to read: the night has more than two thirds of the light of the day.
      expect(value).toBeGreaterThan((2 / 3) * day[channel]!);
    });
  });
});

import { Color, type Mesh, type ShaderMaterial, type Vector2, type Vector3 } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POND_FORMS, POND_MOON } from "../content/scenes.ts";
import { FIELD } from "../sim/field.ts";
import { createBackground } from "./background.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { DAY_LIGHTS, type SceneLights } from "./lights.ts";
import { WIDTH } from "./paint-canvas.ts";
import { looksGolden, looksPink, type Tone } from "./paint-shapes.ts";
import { BROOK_ROCKS } from "./pond-brook-painter.ts";
import { MIRROR_MOON } from "./pond-mirror-painter.ts";
import { POND_ARTS } from "./pond-forms.ts";
import { POND_ART } from "./pond-painter.ts";
import { SCENE_SCALE } from "./scene-art.ts";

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

describe("the forms of the pond", () => {
  it.each(POND_FORMS)("paints the form %s: nothing in it is pink or golden", (form) => {
    const art = POND_ARTS[form];
    const random = cosmeticRandom(7);
    const layers = [art.ground.paint, art.plants.paint, art.near, art.blur].map((paint) =>
      paint(random),
    );
    for (const { tile } of layers) expect(tile).toBeGreaterThan(900);
    // What drifts on the water, and the fish under it.
    const context = fakeContext(document.createElement("canvas"));
    for (const paint of art.water?.drifters?.paints ?? []) paint(context, random);
    art.water?.fish?.paint(context);
    expect(colors.size).toBeGreaterThan(50);
    expect(pinkOrGolden()).toEqual([]);
    expect([layers[0]?.tile, undefined]).toContain(art.fliers?.().tile);
  });

  it("moves its water with colors that are not pink or golden", () => {
    const looks = POND_FORMS.map((form) => POND_ARTS[form]).flatMap(({ water, sparks }) => [
      ...(water?.films ?? []),
      ...(water?.marks === undefined ? [] : [water.marks]),
      ...(sparks === undefined ? [] : [sparks]),
    ]);
    expect(looks.length).toBeGreaterThan(8);
    for (const { color } of looks) {
      const { h, s, l } = new Color(color).getHSL({ h: 0, s: 0, l: 0 }, "srgb");
      const tone = { hue: h * 360, saturation: s * 100, lightness: l * 100 };
      expect(looksPink(tone) || looksGolden(tone)).toBe(false);
    }
  });

  it("gives each form its own floor, its own haze and its own light", () => {
    const arts = [POND_ART, ...POND_FORMS.map((form) => POND_ARTS[form])];
    expect(new Set(arts.map(({ haze }) => haze.getHexString())).size).toBe(arts.length);
    expect(new Set(arts.map(({ ground }) => ground.paint)).size).toBe(arts.length);
    expect(new Set(arts.map(({ lights }) => lights)).size).toBe(arts.length);
  });

  it.each(POND_FORMS)(
    "lights the figures of the form %s well: not brighter than the day, not dark",
    (form) => {
      const most = mostLight(POND_ARTS[form].lights);
      const day = mostLight(DAY_LIGHTS);
      most.forEach((value, channel) => {
        expect(value).toBeLessThanOrEqual((day[channel] ?? 0) + 1e-6);
      });
      expect(Math.max(...most)).toBeGreaterThan((day[0] ?? 0) * 0.66);
    },
  );

  it("has fireflies only in the evening, and they wander: they do not rise as the sparks of a fire", () => {
    const glowing = POND_FORMS.filter((form) => POND_ARTS[form].sparks !== undefined);
    expect(glowing).toEqual(["dusk"]);
    expect(POND_ARTS.dusk.sparks?.flight).toBe("wander");
  });

  it("puts the moon of the arena where the boss looks for it, when the flight ends", () => {
    // The arena is the place of the tile in the middle of the field. The scene is a little larger than the field.
    const arena = POND_ARTS.mirror.arena ?? 0;
    expect((MIRROR_MOON.x - WIDTH / 2) * SCENE_SCALE).toBeCloseTo(POND_MOON.x, 6);
    expect((arena - MIRROR_MOON.y) * SCENE_SCALE).toBeCloseTo(POND_MOON.y, 6);
    expect(MIRROR_MOON.radius * SCENE_SCALE).toBeCloseTo(POND_MOON.radius, 6);
    // The ring around it moves with it.
    expect(POND_ARTS.mirror.plants.speed).toBe(POND_ARTS.mirror.ground.speed);
  });

  it("lets the brook stream down the field, and keeps its stones out of the middle", () => {
    const { water, arena = 0 } = POND_ARTS.brook;
    for (const { drifts } of water?.films ?? []) {
      for (const { y } of drifts) expect(y).toBeLessThanOrEqual(0);
      expect(Math.min(...drifts.map(({ y }) => y))).toBeLessThan(-200);
    }
    expect(water?.drifters?.down).toBeGreaterThan(200);
    const near = BROOK_ROCKS.filter(({ center }) => Math.abs(center.y - arena) < FIELD.height / 2);
    expect(near.length).toBeGreaterThan(3);
    for (const { center, radius } of near) {
      expect(Math.abs(center.x - WIDTH / 2) - radius).toBeGreaterThan(300);
    }
  });

  it("moves the water of a form: the layers sway, the films run and the leaves go down", () => {
    const background = createBackground("pond", 3, "brook");
    background.update(0.5, 1);
    const films = background.object.getObjectByName("water-films")?.children as Mesh[];
    const materialOf = (mesh: Mesh) => mesh.material as ShaderMaterial;
    const first = () =>
      films.map((film) => (materialOf(film).uniforms.first!.value as Vector2).toArray());
    const before = first();
    expect(films).toHaveLength(2);
    // The floor is the first layer.
    const ground = background.object.children[0] as Mesh;
    expect(materialOf(ground).fragmentShader).toContain("+ swayOf(vUv");
    const turn = () => (materialOf(ground).uniforms.wave!.value as Vector3).z;
    const still = turn();
    background.update(0.1, 1);
    expect(turn()).not.toBe(still);
    expect(first()).not.toEqual(before);
    expect(background.object.getObjectByName("water-drifters")).toBeDefined();
    expect(background.object.getObjectByName("water-fish")).toBeUndefined();
    background.dispose();
  });

  it("has fish at noon, rain in the storm and bubbles in the swamp. The garden has no moving water", () => {
    const namesOf = (form?: "lilies" | "storm" | "swamp") => {
      const background =
        form === undefined ? createBackground("garden", 3) : createBackground("pond", 3, form);
      const names = ["water-fish", "water-marks", "water-films"].filter(
        (name) => background.object.getObjectByName(name) !== undefined,
      );
      background.dispose();
      return names;
    };
    expect(namesOf("lilies")).toContain("water-fish");
    expect(namesOf("storm")).toContain("water-marks");
    expect(POND_ARTS.storm.water?.marks?.kind).toBe("rain");
    expect(namesOf("swamp")).toContain("water-marks");
    expect(POND_ARTS.swamp.water?.marks?.kind).toBe("bubbles");
    expect(namesOf()).toEqual([]);
  });

  it("joins the layers of the ground only where nothing lies between them", () => {
    const joined = (background: ReturnType<typeof createBackground>) =>
      ["joined-floor", "joined-front"].map(
        (name) => background.object.getObjectByName(name)?.visible,
      );
    const garden = createBackground("garden", 3);
    expect(joined(garden)).toEqual([true, true]);
    garden.setBetween({ floor: true, haze: false });
    expect(joined(garden)).toEqual([false, true]);
    garden.setBetween({ floor: false, haze: true });
    expect(joined(garden)).toEqual([true, false]);
    garden.dispose();
    for (const form of POND_FORMS) {
      const { films = [], fish } = POND_ARTS[form].water ?? {};
      const pond = createBackground("pond", 3, form);
      expect(joined(pond)).toEqual([
        fish === undefined && !films.some(({ over }) => over === "ground"),
        !films.some(({ over }) => over === "near"),
      ]);
      pond.dispose();
    }
  });
});

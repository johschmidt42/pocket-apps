import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { SceneLights } from "./lights.ts";
import type { SceneArt } from "./scene-art.ts";
import {
  createSheet,
  drawMoved,
  fill,
  fillStrokes,
  FULL,
  glow,
  paintBlurLeaves,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
  type Stroke,
} from "./paint-canvas.ts";
import {
  bladeRim,
  bloom,
  bud,
  dewOn,
  frond,
  lanternLight,
  leafRim,
  moonAt,
  nightStones,
  postAngles,
  roof,
  towardMoon,
  type Lantern,
} from "./night-shapes.ts";
import {
  away,
  between,
  blade,
  blob,
  fan,
  flowAt,
  heartLeaf,
  heartMiddle,
  hsl,
  leaf,
  leafVeins,
  litRim,
  moved,
  clearOf,
  near,
  sideX,
  tuft,
  wrapShifts,
  type Blade,
  type Leaf,
  type Point,
  type Spot,
} from "./paint-shapes.ts";
import { lampMoths, type Fliers } from "./fliers.ts";
import { loneSpiders, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the garden at night: the camera looks down on a lawn in the light of the moon.
 * It paints each layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The night is violet and silver, dark and dull: only the weapon capsule is bright blue. The one warm color
 * is the light of the lantern at the right edge. Nothing is a small bright dot: only the pollen is.
 */

/** The ground and the plants repeat after this distance. */
const TILE = 1600;

/** The color of all shade at night: a violet black. */
const SHADE = hsl(262, 45, 3);
/** The color of the lawn in the shade. */
const LAWN = hsl(262, 24, 9);

/** The silver of the moon on an edge or on a drop of dew. `light` is its lightness (0 to 100). */
const silver = (light: number, alpha: number): string => hsl(238, 24, light, alpha);

/** The lantern of the garden. It stands in the right part of the field: its light does not reach the middle. */
const LANTERN: Lantern = { center: { x: 1330, y: 560 }, reach: 350, posts: 6, turn: 0.26 };
/** The radius of the roof of the lantern. The roof has one flat side between each two posts. */
const ROOF = 34;
/** The foot of the lantern: no plant grows out of its roof. */
const LANTERN_FOOT: Spot = { center: LANTERN.center, radius: ROOF * 1.3 };
/** The lawn and the plants need the same stones and the same moonlight. They get them from the same seeds. */
const STONE_SEED = 1631;
const MOON_SEED = 1637;
const SPIDER_SEED = 1657;
const MOTH_SEED = 1663;

function stonesOf(): Spot[] {
  return nightStones(cosmeticRandom(STONE_SEED), TILE);
}

function moonlightOf(): HTMLCanvasElement {
  return paintMoonlight(cosmeticRandom(MOON_SEED));
}

/** The wolf spiders that hunt alone on the lawn. */
function workersOf(): Workers {
  const trails = loneSpiders(cosmeticRandom(SPIDER_SEED), {
    tile: TILE,
    count: 6,
    left: 200,
    right: WIDTH - 200,
    keepFree: [LANTERN_FOOT],
  });
  return workersOn(TILE, trails, SPIDER_SEED + 1);
}

/**
 * The moths that flutter around the lamp of the lantern. The lamp is their light: their shadows fall away from it, on
 * the lawn in its pool of light. They are there only when the lantern is.
 */
function mothsOf(): Fliers {
  return {
    speed: LAWN_SPEED,
    tile: TILE,
    light: { kind: "lamp", at: LANTERN.center },
    // The lamp is low, and the roof of the lantern moves with the lawn: the moths at the lamp move only a little faster.
    // Else they would leave the lamp behind on the screen.
    lift: 0.05,
    fliers: lampMoths(cosmeticRandom(MOTH_SEED), LANTERN.center, 4),
  };
}

/** The light of the lantern on the lawn has this number of steps, from faint to strong. */
const WARM_STEPS = 4;

/**
 * The tones of the lawn in the moonlight, from the shade to the light, as hue, saturation and lightness:
 * violet in the shade, silver and a dull green in the light.
 */
const LAWN_TONES: [number, number, number][] = [
  [274, 30, 4.5],
  [272, 28, 6.5],
  [270, 25, 9],
  [268, 20, 12],
  [264, 14, 15.5],
  [258, 8, 19.5],
  [200, 6, 24.5],
  [165, 10, 31],
  [150, 13, 38],
];

/**
 * The shade of the trees in the moonlight: large, soft areas of shade, most of them at the sides, and some
 * large, pale pools of light in the middle of the field. The painter puts it on top of the lawn and of the plants.
 */
function paintMoonlight(random: () => number): HTMLCanvasElement {
  const shade = createSheet(256, 256, TILE);
  // All areas of shade are one path. Thus two areas on top of each other are not darker than one.
  fill(shade.context, hsl(264, 50, 3, 0.46), () => {
    for (let index = 0; index < 12; index++) {
      const center = { x: sideX(random, 0.75), y: random() * TILE };
      const radius = between(random, 170, 320);
      const shape = blob(random, center, radius, 0.35, 8, between(random, 0.6, 1), random() * FULL);
      for (const shift of wrapShifts(center.y, radius * 1.4, TILE)) {
        traceBlob(shade.context, shape, shift);
      }
    }
  });
  const sheet = createSheet(256, 256, TILE);
  sheet.context.drawImage(soften(shade, 6), 0, 0, WIDTH, TILE);
  // The pools of light are one path too: where two pools meet, the lawn is not lighter than in one pool.
  fill(sheet.context, silver(72, 0.2), () => {
    for (let index = 0; index < 9; index++) {
      const center = { x: between(random, 380, WIDTH - 380), y: random() * TILE };
      const radius = between(random, 150, 260);
      const shape = blob(random, center, radius, 0.3, 7, between(random, 0.55, 0.9), 0.6);
      for (const shift of wrapShifts(center.y, radius * 1.3, TILE)) {
        traceBlob(sheet.context, shape, shift);
      }
    }
  });
  return soften(sheet, 5);
}

/**
 * The far layer: the lawn at night as short strokes of a brush, a row of stepping stones at the right,
 * small pale flowers far below, and the shade of the trees. It is soft, because it is far from the camera.
 */
function paintLawn(random: () => number): Painting {
  // First the large areas of color, small and blurred: each part of the lawn gets its own dark tone.
  const under = createSheet(256, 256, TILE);
  under.context.fillStyle = LAWN;
  under.context.fillRect(0, 0, WIDTH, TILE);
  for (let index = 0; index < 70; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * TILE };
    const radius = between(random, 90, 260);
    const lit = moonAt(center.x, center.y, TILE);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    const color = hsl(between(random, 250, 282), between(random, 12, 24), 5 + 19 * lit, 0.5);
    fill(under.context, color, () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, TILE)) {
        traceBlob(under.context, shape, shift);
      }
    });
  }

  const sheet = createSheet(1024, 1024, TILE);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, TILE);

  // The strokes of the brush. Dark tones come first, light tones lie on top, as a painter works.
  const tones = LAWN_TONES.length;
  const strokes: Stroke[][] = Array.from({ length: tones }, () => []);
  for (let index = 0; index < 4200; index++) {
    const center = { x: random() * WIDTH, y: random() * TILE };
    const lit = moonAt(center.x, center.y, TILE);
    const tone = Math.min(Math.floor((0.3 * random() + 0.72 * lit) * tones), tones - 1);
    strokes[tone]?.push({
      center,
      length: between(random, 18, 42),
      width: between(random, 4.5, 7.5),
      angle: flowAt(center.x, center.y, TILE) + between(random, -0.5, 0.5),
    });
  }
  strokes.forEach((list, tone) => {
    const [hue, saturation, lightness] = LAWN_TONES[tone] ?? [0, 0, 0];
    fillStrokes(sheet, list, hsl(hue, saturation, lightness, 0.6));
  });

  // Groups of small pale flowers far below, most of them at the sides: five petals and a dark center.
  for (let group = 0; group < 6; group++) {
    const middle = { x: sideX(random, 0.75), y: random() * TILE };
    const count = Math.floor(between(random, 3, 7));
    for (let index = 0; index < count; index++) {
      const center = near(random, middle, 100, TILE);
      const radius = between(random, 7, 10);
      const shifts = wrapShifts(center.y, radius * 2, TILE);
      const petals = fan(random, 5, 0.2);
      fill(context, hsl(255, 14, 46, 0.75), () => {
        for (const angle of petals) {
          for (const shift of shifts) {
            const place = away(center, angle, radius * 0.62);
            traceOval(context, place, radius * 0.5, radius * 0.36, angle, shift);
          }
        }
      });
      fill(context, hsl(265, 24, 16), () => {
        for (const shift of shifts) traceOval(context, center, radius / 4, radius / 4, 0, shift);
      });
    }
  }

  context.drawImage(moonlightOf(), 0, 0, WIDTH, TILE);

  // Stepping stones in a row, in the light of the moon: the lightest things on the lawn.
  // The moon is at the top left: each stone has a silver side and casts a shade.
  for (const { center, radius } of stonesOf()) {
    const shape = blob(random, center, radius, 0.14, 8, between(random, 0.78, 0.95), random() * 3);
    const layers: [Point[], string][] = [
      [moved(shape, center, 1, { x: 9, y: 12 }), hsl(266, 45, 2.5, 0.65)],
      [shape, hsl(between(random, 255, 275), 7, between(random, 22, 26))],
      [moved(shape, center, 0.8, { x: -5, y: -6 }), hsl(250, 9, 36, 0.85)],
    ];
    const shifts = wrapShifts(center.y, radius * 1.4, TILE);
    for (const [corners, color] of layers) {
      fill(context, color, () => {
        for (const shift of shifts) traceBlob(context, corners, shift);
      });
    }
  }
  return { canvas: softGround(sheet, 0.8, LAWN), tile: TILE };
}

/** Paints drops of dew: small, matte, pale dots with a dark side. They are much smaller than a grain of pollen. */
function paintDew(sheet: Sheet, random: () => number, places: Point[]): void {
  const { context, tile } = sheet;
  const drops = places.map((center) => ({ center, radius: between(random, 1.7, 3) }));
  const layers: [Point, number, string][] = [
    [{ x: 0.9, y: 1.1 }, 1, hsl(262, 45, 4, 0.55)],
    [{ x: 0, y: 0 }, 1, silver(60, 0.85)],
    [{ x: -0.5, y: -0.5 }, 0.45, silver(78, 0.8)],
  ];
  for (const [by, scale, color] of layers) {
    fill(context, color, () => {
      for (const drop of drops) {
        const center = { x: drop.center.x + by.x, y: drop.center.y + by.y };
        const radius = drop.radius * scale;
        for (const shift of wrapShifts(center.y, radius, tile)) {
          traceOval(context, center, radius, radius, 0, shift);
        }
      }
    });
  }
}

/**
 * Paints one tuft of grass at night: a dark heart, dark blades, and a silver rim on the edge of each front blade
 * that faces the moon. `dew` collects the places of the drops of dew on its blades.
 */
function paintTuft(
  sheet: Sheet,
  random: () => number,
  center: Point,
  size: number,
  tall: boolean,
  dew: Point[],
): void {
  const { context, tile } = sheet;
  const lit = moonAt(center.x, center.y, tile);
  const lean = flowAt(center.x, center.y, tile) + between(random, -0.7, 0.7);
  // A dull green or a violet: the grass has no clear color at night.
  const hue = random() < 0.4 + 0.4 * lit ? between(random, 150, 190) : between(random, 245, 272);
  const light = (tall ? 10 : 8) + 10 * lit + 2 * random();
  const count = Math.floor(tall ? between(random, 11, 18) : between(random, 5, 9));
  const width = tall ? between(random, 8, 11) : between(random, 6, 8);
  const stalks = tuft(random, center, lean, 1.25, count, size, width);
  const outlines = stalks.map((one) =>
    blade(one.base, one.angle, one.length, one.width, one.width * 0.7, one.bend),
  );
  const rims = outlines.map((outline) => bladeRim(outline, tall ? 0.5 : 0.4));
  const heart = blob(random, center, width * 1.6, 0.3, 6);
  const back = [hsl(hue, 24, light - 5), hsl(hue, 22, light - 2), hsl(hue, 20, light + 1)];
  const front = [hsl(hue, 24, light - 3), hsl(hue, 22, light + 1), hsl(hue, 20, light + 4)];
  const shine = [
    silver(34 + 10 * lit, 0.5),
    silver(50 + 12 * lit, 0.7),
    silver(62 + 12 * lit, 0.8),
  ];
  for (const shift of wrapShifts(center.y, size * 1.2 + width, tile)) {
    if (tall) {
      fill(context, hsl(264, 40, 4, 0.6), () => {
        traceBlob(context, heart, shift);
      });
    }
    // Each second blade is in the back and darker. The others lie on top and catch the moon.
    [back, front].forEach((colors, part) => {
      fill(context, glow(context, center, shift, size, colors), () => {
        outlines.forEach((outline, index) => {
          if (index % 2 === part) traceBlade(context, outline, shift);
        });
      });
    });
    fill(context, glow(context, center, shift, size, shine), () => {
      rims.forEach((rim, index) => {
        if (index % 2 === 1) traceBlade(context, rim, shift);
      });
    });
  }
  if (tall && random() < 0.5) {
    const one = stalks[1];
    if (one !== undefined) dew.push(...dewOn(random, one.base, one.angle, one.length, 4, 2));
  }
}

/**
 * Paints one heart-shaped leaf of a moonflower: dark, with faint veins, a dark line around it, and a silver line
 * along the part of the edge that faces the moon. `dew` collects the places of the drops of dew on the leaf.
 */
function paintHeartLeaf(
  sheet: Sheet,
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  hue: number,
  light: number,
  dew: Point[],
): void {
  const { context, tile } = sheet;
  const corners = 40;
  const width = length * between(random, 0.74, 0.9);
  const bend = length * between(random, -0.12, 0.12);
  const outline = heartLeaf(random, base, angle, length, width, bend, corners);
  const veins = leafVeins(base, angle, length, width, bend, 4);
  const rim = litRim(outline, heartMiddle(base, angle, length, bend), 0.97);
  const colors = [hsl(hue, 30, light - 4), hsl(hue, 28, light + 1), hsl(hue - 6, 26, light + 6)];
  for (const shift of wrapShifts(base.y, length * 1.3, tile)) {
    fill(context, glow(context, base, shift, length, colors), () => {
      traceLine(context, outline, shift, true);
    });
    stroke(context, silver(48, 0.3), length * 0.018, () => {
      traceLine(context, veins.middle, shift);
    });
    stroke(context, silver(46, 0.2), length * 0.011, () => {
      for (const vein of veins.sides) traceLine(context, vein, shift);
    });
    stroke(context, hsl(264, 40, 4, 0.65), length * 0.014, () => {
      traceLine(context, outline, shift, true);
    });
    stroke(context, silver(66, 0.75), length * 0.022, () => {
      for (const line of rim) traceLine(context, line, shift);
    });
  }
  dew.push(...dewOn(random, base, angle, length, width, Math.floor(between(random, 1, 4))));
}

/**
 * Paints a moonflower from above: a large pale flower of five petals that are one piece, with a star of five
 * folds and a dark throat. It opens at night. It is pale and matte: a silver white with violet shade.
 */
function paintMoonflower(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  const lobes = 5;
  const turn = random() * FULL;
  const outline = bloom(center, radius, lobes, turn, 0.1, 0.05, 50);
  const folds = Array.from({ length: lobes }, (_, index) => {
    const angle = turn + (FULL * index) / lobes;
    return blade(center, angle, radius * 0.95, radius * 0.05, radius * 0.1, 0);
  });
  const petals = [hsl(120, 14, 40), hsl(250, 16, 60), hsl(246, 18, 68), hsl(244, 20, 72)];
  // The moon is at the top left: the flower is a shallow cup, its bottom right is in the shade.
  const lit = [silver(90, 0.16), silver(70, 0), hsl(266, 40, 10, 0.4)];
  const toMoon = towardMoon(center, radius * Math.SQRT1_2);
  for (const shift of wrapShifts(center.y, radius * 1.1, tile)) {
    fill(context, glow(context, center, shift, radius, petals), () => {
      traceLine(context, outline, shift, true);
    });
    fill(context, hsl(100, 16, 50, 0.5), () => {
      for (const fold of folds) traceBlade(context, fold, shift);
    });
    fill(context, glow(context, toMoon, shift, radius * 1.9, lit), () => {
      traceLine(context, outline, shift, true);
    });
    stroke(context, hsl(262, 30, 30, 0.5), radius * 0.03, () => {
      traceLine(context, outline, shift, true);
    });
    fill(context, hsl(110, 22, 20), () => {
      traceOval(context, center, radius * 0.11, radius * 0.11, 0, shift);
    });
  }
}

/**
 * Paints an evening primrose from above: four broad pale petals with a small dent in each, and a cross in the
 * middle. It opens at night. Its yellow is pale and dull, and it has four petals: it must not look like a grain
 * of pollen.
 */
function paintPrimrose(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  const lobes = 4;
  const turn = random() * FULL;
  const outline = bloom(center, radius, lobes, turn, 0.26, -0.06, 40);
  const petals = [hsl(74, 20, 40), hsl(62, 18, 62), hsl(58, 18, 71)];
  const lit = [silver(92, 0.14), silver(70, 0), hsl(266, 40, 10, 0.4)];
  const toMoon = towardMoon(center, radius * Math.SQRT1_2);
  const quarter = FULL / lobes;
  for (const shift of wrapShifts(center.y, radius * 1.1, tile)) {
    fill(context, glow(context, center, shift, radius, petals), () => {
      traceLine(context, outline, shift, true);
    });
    fill(context, glow(context, toMoon, shift, radius * 1.9, lit), () => {
      traceLine(context, outline, shift, true);
    });
    // A thin dark line between each two petals, and the cross in the middle.
    stroke(context, hsl(80, 24, 24, 0.45), radius * 0.04, () => {
      for (let index = 0; index < lobes; index++) {
        const angle = turn + (index + 0.5) * quarter;
        traceLine(context, [center, away(center, angle, radius * 0.66)], shift);
      }
    });
    stroke(context, hsl(84, 26, 30), radius * 0.07, () => {
      for (let index = 0; index < lobes; index++) {
        traceLine(context, [center, away(center, turn + index * quarter, radius * 0.24)], shift);
      }
    });
  }
}

/**
 * Paints a closed flower: a daisy that sleeps, or a moonflower before it opens. The petals lie on each other
 * and end at one tip. The outer petals are darker.
 */
function paintBud(
  sheet: Sheet,
  random: () => number,
  base: Point,
  length: number,
  width: number,
): void {
  const { context, tile } = sheet;
  const angle = random() * FULL;
  const petals = bud(base, angle, length, width, 5);
  const tones = [0, 4, 9];
  for (const shift of wrapShifts(base.y, length * 1.2, tile)) {
    // From the two outer petals to the petal in the middle, which is the lightest.
    tones.forEach((tone, depth) => {
      fill(context, hsl(280 - 12 * depth, 16, 44 + tone * 1.6), () => {
        petals.forEach((petal, index) => {
          if (Math.min(index, petals.length - 1 - index) === depth) {
            traceBlade(context, petal, shift);
          }
        });
      });
    });
    fill(context, hsl(150, 20, 14), () => {
      traceOval(context, base, width * 0.3, width * 0.22, angle, shift);
    });
  }
}

/**
 * Paints a fern from above: fronds that grow from one middle to all sides. Each small leaf of a front frond
 * has a silver rim on the edge that faces the moon.
 */
function paintFern(sheet: Sheet, random: () => number, center: Point, size: number): void {
  const { context, tile } = sheet;
  const lit = moonAt(center.x, center.y, tile);
  const hue = between(random, 158, 188);
  const light = 9 + 4 * lit;
  const fronds = fan(random, Math.floor(between(random, 7, 10)), 0.5).map((angle) => {
    const length = size * between(random, 0.72, 1.08);
    return frond(center, angle, length, length * 0.27, length * between(random, -0.2, 0.2), 13);
  });
  for (const shift of wrapShifts(center.y, size * 1.3, tile)) {
    for (const part of [0, 1]) {
      const colors = [
        hsl(hue, 26, light - 4 + 2 * part),
        hsl(hue, 24, light + 2 * part),
        hsl(hue - 8, 22, light + 3 + 2 * part),
      ];
      fill(context, glow(context, center, shift, size, colors), () => {
        fronds.forEach((one, index) => {
          if (index % 2 !== part) return;
          for (const pinna of one.pinnae) traceBlade(context, pinna, shift);
        });
      });
      stroke(context, hsl(hue, 20, light + 9 + 3 * part, 0.8), size * 0.018, () => {
        fronds.forEach((one, index) => {
          if (index % 2 === part) traceLine(context, one.spine, shift);
        });
      });
    }
    fill(context, silver(56 + 12 * lit, 0.6), () => {
      fronds.forEach((one, index) => {
        if (index % 2 === 0) return;
        for (const pinna of one.pinnae) traceBlade(context, bladeRim(pinna, 0.5), shift);
      });
    });
    fill(context, hsl(264, 40, 4, 0.7), () => {
      traceOval(context, center, size * 0.07, size * 0.07, 0, shift);
    });
  }
}

/** Paints a flat star of broad leaves. Each leaf has a pale rib and a silver rim on the edge that faces the moon. */
function paintStar(
  sheet: Sheet,
  random: () => number,
  center: Point,
  size: number,
  dew: Point[],
): void {
  const { context, tile } = sheet;
  const lit = moonAt(center.x, center.y, tile);
  const hue = between(random, 236, 266);
  const light = 10 + 5 * lit;
  const leaves = fan(random, Math.floor(between(random, 7, 11)), 0.6).map((angle) => {
    const length = size * between(random, 0.75, 1.1);
    const bend = between(random, -7, 7);
    const outline = leaf(center, angle, length, length * 0.44, bend);
    dew.push(...dewOn(random, center, angle, length, length * 0.44, random() < 0.5 ? 1 : 0));
    return {
      outline,
      rim: leafRim(outline, 0.2),
      rib: blade(center, angle, length * 0.86, 2.5, 3.2, bend * 0.4),
    };
  });
  for (const shift of wrapShifts(center.y, size * 1.2, tile)) {
    for (const part of [0, 1]) {
      const colors = [
        hsl(hue + 8, 26, light - 5 + 2 * part),
        hsl(hue, 24, light + 2 * part),
        hsl(hue - 6, 22, light + 3 + 3 * part),
      ];
      fill(context, glow(context, center, shift, size, colors), () => {
        leaves.forEach((one, index) => {
          if (index % 2 === part) traceLeaf(context, one.outline, shift);
        });
      });
    }
    fill(context, silver(40, 0.4), () => {
      for (const one of leaves) traceBlade(context, one.rib, shift);
    });
    fill(context, silver(60 + 10 * lit, 0.7), () => {
      for (const one of leaves) traceLeaf(context, one.rim, shift);
    });
  }
}

/**
 * Paints the lantern and its light on top of the plants: short warm strokes of the lawn under the plants,
 * a large pool of warm light on the lawn and on the plants, the soft shade of its posts, a ring of light around
 * the roof, and the dark roof with one side in the moonlight. The pool is large and soft and the roof hides
 * the lamp: the lantern must not look like a grain of pollen, and nothing of it glows.
 */
function paintLantern(sheet: Sheet, random: () => number, lantern: Lantern): void {
  const { context, tile } = sheet;
  const { center, reach } = lantern;
  const shifts = wrapShifts(center.y, reach, tile);

  // The lawn in the light of the lantern: strokes in a warm olive. They go under all that is painted.
  context.globalCompositeOperation = "destination-over";
  const strokes: Stroke[][] = Array.from({ length: WARM_STEPS }, () => []);
  for (let index = 0; index < 700; index++) {
    // The root gives each part of the pool the same number of strokes per area.
    const place = away(center, random() * FULL, reach * Math.sqrt(random()));
    const step = Math.min(
      Math.floor(lanternLight(place, lantern, tile) * WARM_STEPS),
      WARM_STEPS - 1,
    );
    strokes[step]?.push({
      center: place,
      length: between(random, 18, 40),
      width: 5.2,
      angle: flowAt(place.x, place.y, tile) + between(random, -0.5, 0.5),
    });
  }
  strokes.forEach((list, step) => {
    const part = (step + 1) / WARM_STEPS;
    fillStrokes(
      sheet,
      list,
      hsl(50 - 12 * part, 34 + 16 * part, 12 + 21 * part, 0.25 + 0.45 * part),
    );
  });
  context.globalCompositeOperation = "source-over";

  const pool = [
    hsl(38, 88, 56, 0.62),
    hsl(34, 84, 50, 0.36),
    hsl(28, 78, 44, 0.14),
    hsl(24, 70, 40, 0),
  ];
  const posts = createSheet(256, 256, tile);
  fill(posts.context, hsl(270, 50, 4, 0.4), () => {
    for (const angle of postAngles(lantern)) {
      const shade = blade(away(center, angle, ROOF * 0.8), angle, reach * 0.7, 6, 30, 0);
      for (const shift of shifts) traceBlade(posts.context, shade, shift);
    }
  });
  const ring = [hsl(36, 85, 56, 0.85), hsl(36, 85, 56, 0.85), hsl(32, 80, 50, 0)];
  // The roof has two steps: a wide low part, and a small part on top of it. Each is a low pyramid.
  const steps = [1, 0.56].map((part) => roof(center, ROOF * part, lantern.posts, lantern.turn));
  for (const shift of shifts) {
    // "screen" makes the plants in the pool lighter and warm, and they keep their shapes.
    // Where the sheet is empty, it paints the pool on the lawn of the layer below.
    context.globalCompositeOperation = "screen";
    fill(context, glow(context, center, shift, reach, pool), () => {
      traceOval(context, center, reach, reach, 0, shift);
    });
    context.globalCompositeOperation = "source-over";
  }
  // Only the part of the small picture around the lantern goes on the sheet: this is much less work
  // than the full picture.
  const softPosts = soften(posts, 2.5);
  const perUnit = { x: softPosts.width / WIDTH, y: softPosts.height / tile };
  for (const shift of shifts) {
    const left = center.x - reach;
    const top = center.y + shift - reach;
    context.drawImage(
      softPosts,
      left * perUnit.x,
      top * perUnit.y,
      2 * reach * perUnit.x,
      2 * reach * perUnit.y,
      left,
      top,
      2 * reach,
      2 * reach,
    );
  }
  for (const shift of shifts) {
    fill(context, glow(context, center, shift, ROOF * 1.9, ring), () => {
      traceOval(context, center, ROOF * 1.9, ROOF * 1.9, 0, shift);
    });
    steps.forEach((sides, step) => {
      // The side that faces the moon is silver, the side across from it is nearly black. The top step is lighter.
      for (const side of sides) {
        fill(context, hsl(256, 14, 7 + 4 * step + 27 * side.lit), () => {
          traceLine(context, side.corners, shift, true);
        });
      }
      stroke(context, hsl(260, 30, 4, 0.35), 1, () => {
        for (const side of sides) traceLine(context, side.corners, shift, true);
      });
      stroke(context, hsl(260, 30, 4, 0.9), 2.5, () => {
        traceLine(
          context,
          sides.map((side) => side.corners[1]),
          shift,
          true,
        );
      });
    });
    fill(context, hsl(260, 24, 6), () => {
      traceOval(context, center, ROOF * 0.18, ROOF * 0.18, 0, shift);
    });
    fill(context, silver(44, 0.9), () => {
      traceOval(
        context,
        { x: center.x - 1.5, y: center.y - 1.5 },
        ROOF * 0.07,
        ROOF * 0.07,
        0,
        shift,
      );
    });
  }
}

/**
 * The middle layer: the plants that grow in the lawn at night. Low plants (short grass, flat stars of leaves,
 * ferns) and, on top of them, high plants (tufts of long grass, moonflowers with their leaves, evening primroses,
 * closed daisies), and the lantern with its pool of light. It is the sharp layer. The large plants
 * are at the sides of the field: the middle stays calm for the fight. The plants leave the stones and the lantern free.
 * Each plant casts a soft shade to the bottom right. The same shade of the trees and pools of moonlight as on the lawn
 * lie on the plants: the plants grow in the lawn and move with it.
 */
function paintNightPlants(random: () => number): Painting {
  const low = createSheet(2048, 2048, TILE);
  const high = createSheet(2048, 2048, TILE);
  const keep = [...stonesOf(), LANTERN_FOOT];
  const free = (place: Point, reach: number) => clearOf(place, reach, keep, TILE);
  const anywhere = (): Point => ({ x: random() * WIDTH, y: random() * TILE });
  const atSide = (sides: number): Point => ({ x: sideX(random, sides), y: random() * TILE });
  const lowDew: Point[] = [];
  const highDew: Point[] = [];

  // Short grass in loose groups.
  for (let group = 0; group < 34; group++) {
    const middle = anywhere();
    const count = Math.floor(between(random, 3, 8));
    for (let index = 0; index < count; index++) {
      const center = near(random, middle, 110, TILE);
      const size = between(random, 30, 52);
      if (free(center, size)) paintTuft(low, random, center, size, false, lowDew);
    }
  }
  for (let index = 0; index < 8; index++) {
    const center = atSide(0.7);
    const size = between(random, 52, 84);
    if (free(center, size * 1.6)) paintStar(low, random, center, size, lowDew);
  }
  for (let index = 0; index < 7; index++) {
    const center = atSide(1);
    const size = between(random, 110, 170);
    if (free(center, size * 1.4)) paintFern(low, random, center, size);
  }
  paintDew(low, random, lowDew);

  // Tufts of long grass in groups.
  for (let group = 0; group < 16; group++) {
    const middle = atSide(0.45);
    const count = Math.floor(between(random, 2, 6));
    for (let index = 0; index < count; index++) {
      const center = near(random, middle, 130, TILE);
      const size = between(random, 70, 120);
      if (free(center, size)) paintTuft(high, random, center, size, true, highDew);
    }
  }
  // Moonflowers at the sides: some heart-shaped leaves, one to three open flowers and sometimes a closed one.
  for (let group = 0; group < 6; group++) {
    const middle = atSide(1);
    const hue = between(random, 150, 200);
    if (!free(middle, 300)) continue;
    for (const angle of fan(random, Math.floor(between(random, 4, 7)), 0.7)) {
      const base = away(middle, angle, between(random, 10, 40));
      const place = { x: base.x, y: (base.y + TILE) % TILE };
      paintHeartLeaf(high, random, place, angle, between(random, 70, 110), hue, 13, highDew);
    }
    const count = Math.floor(between(random, 1, 4));
    for (let index = 0; index < count; index++) {
      paintMoonflower(high, random, near(random, middle, 80, TILE), between(random, 30, 42));
    }
    if (random() < 0.6) paintBud(high, random, near(random, middle, 90, TILE), 46, 15);
  }
  // Evening primroses in small groups, most of them at the sides.
  for (let group = 0; group < 5; group++) {
    const middle = atSide(0.8);
    const count = Math.floor(between(random, 2, 4));
    for (let index = 0; index < count; index++) {
      const center = near(random, middle, 70, TILE);
      const radius = between(random, 15, 21);
      if (free(center, radius * 2)) paintPrimrose(high, random, center, radius);
    }
  }
  // Daisies sleep at night: small closed flowers in groups.
  for (let group = 0; group < 9; group++) {
    const middle = atSide(0.5);
    const count = Math.floor(between(random, 2, 6));
    for (let index = 0; index < count; index++) {
      const center = near(random, middle, 70, TILE);
      const size = between(random, 17, 24);
      if (free(center, size * 2)) paintBud(high, random, center, size, 9);
    }
  }
  paintDew(high, random, highDew);

  // The shade of the low plants goes under them. The shade of the high plants also falls on the low plants.
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 1.5), { x: 5, y: 7 }, 0.5);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 2.5), { x: 11, y: 15 }, 0.5);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);

  // The shade of the trees and the pools of moonlight go only on what is painted: the same as on the lawn.
  low.context.globalCompositeOperation = "source-atop";
  drawMoved(low, moonlightOf(), { x: 0, y: 0 }, 1);
  low.context.globalCompositeOperation = "source-over";

  paintLantern(low, random, LANTERN);
  return { canvas: low.canvas, tile: TILE };
}

/**
 * The near layer: long blades, broad leaves and fronds of fern that reach into the picture from the left and
 * the right edge. They are nearly black and a little out of focus, because they are nearer to the camera than
 * the plants. The edge that faces the moon has a thin silver rim.
 */
function paintNightNear(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const groups = 8;
  for (let group = 0; group < groups; group++) {
    const right = group % 2 === 1;
    const base = {
      x: right ? WIDTH + between(random, 20, 90) : -between(random, 20, 90),
      y: ((group + between(random, 0.2, 0.8)) * tile) / groups,
    };
    const kind = group % 4 === 2 ? "fern" : random() < 0.35 ? "broad" : "grass";
    const count = Math.floor(kind === "grass" ? between(random, 4, 8) : between(random, 3, 5));
    const toward = right ? Math.PI : 0;
    const blades: Blade[] = [];
    const leaves: Leaf[] = [];
    const rims: Blade[] = [];
    const leafRims: Leaf[] = [];
    for (let index = 0; index < count; index++) {
      const angle = toward + between(random, -1.1, 1.1);
      if (kind === "fern") {
        const length = between(random, 300, 460);
        const bend = between(random, -0.2, 0.2) * length;
        const fern = frond(base, angle, length, length * 0.26, bend, 12);
        blades.push(...fern.pinnae);
        rims.push(...fern.pinnae.map((pinna) => bladeRim(pinna, 0.6)));
      } else if (kind === "broad") {
        const length = between(random, 230, 350);
        const bend = between(random, -0.12, 0.12) * length;
        const shape = leaf(base, angle, length, length * between(random, 0.36, 0.46), bend);
        leaves.push(shape);
        leafRims.push(leafRim(shape, 0.12));
      } else {
        const length = between(random, 280, 520);
        const bend = between(random, -0.12, 0.12) * length;
        const shape = blade(
          base,
          angle,
          length,
          between(random, 36, 54),
          between(random, 22, 34),
          bend,
        );
        blades.push(shape);
        rims.push(bladeRim(shape, 0.3));
      }
    }
    const hue = between(random, 250, 270);
    const light = between(random, 5, 8);
    const colors = [hsl(hue, 30, light - 2), hsl(hue, 28, light), hsl(hue, 26, light + 2)];
    for (const shift of wrapShifts(base.y, 560, tile)) {
      fill(context, glow(context, base, shift, 480, colors), () => {
        for (const one of blades) traceBlade(context, one, shift);
        for (const one of leaves) traceLeaf(context, one, shift);
      });
      fill(context, silver(58, 0.7), () => {
        for (const one of rims) traceBlade(context, one, shift);
        for (const one of leafRims) traceLeaf(context, one, shift);
      });
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 30, y: 42 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/**
 * Leaves very near to the camera, far out of focus: large violet black shapes at the left and the right edge.
 * They pass fast, which gives the picture depth.
 */
function paintNightBlur(random: () => number): Painting {
  return paintBlurLeaves(random, hsl(264, 40, 3.5, 0.62));
}

/**
 * The light of a night in the garden. The moon is where the sun is by day, and its light is a cool silver.
 * The lantern of the garden is low at the right and a little behind the figures. Thus only the right edge of
 * a figure gets its full light: a warm rim on the side that the moon does not light. The light from all sides
 * is violet and nearly as strong as by day: only the background is dark, the figures stay easy to read.
 * For each of red, green and blue, the sum of the three lights is less than the sum of the lights of the day.
 * Thus no surface is brighter than by day, and no figure starts to glow.
 */
export const NIGHT_LIGHTS: SceneLights = {
  beams: [
    { color: "#dfe6ff", strength: 1.9, from: [-0.6, 0.8, 1] },
    { color: "#ffb066", strength: 1, from: [1, -0.3, -0.35] },
  ],
  around: { color: "#c9c2ff", strength: 0.85 },
};

/** The speed of the lawn and of the plants that grow in it, in field units per second. */
const LAWN_SPEED = 30;

/**
 * The garden at night: the same lawn as by day, in the light of the moon, with the lantern and its pool of light, moths
 * that flutter around its lamp, and wolf spiders that hunt alone on the lawn. The plants and the lantern stand in the
 * lawn: they move with it, at the same speed. Else they slide over the lawn and seem to float.
 * On the dark ground, a dot of dust shows much more than by day: the dots are fainter here,
 * so that they do not look like things to collect.
 */
export const NIGHT_ART: SceneArt = {
  ground: { paint: paintLawn, speed: LAWN_SPEED },
  plants: { paint: paintNightPlants, speed: LAWN_SPEED },
  workers: workersOf,
  fliers: mothsOf,
  near: paintNightNear,
  blur: paintNightBlur,
  haze: new Color(0.024, 0.012, 0.04),
  lights: NIGHT_LIGHTS,
  dust: 0.1,
};

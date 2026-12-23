import { cosmeticRandom } from "./cosmetic-random.ts";
import { FORM_TILE, type Shafts } from "./forest-kit.ts";
import {
  daylightOf,
  lightOver,
  ORIGIN,
  paintAir,
  type Context,
  type Daylight,
  type Random,
} from "./greenhouse-form-kit.ts";
import {
  context2d,
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  fan,
  heartLeaf,
  heartMiddle,
  hsl,
  leafVeins,
  litRim,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { petalRing } from "./sunflower-form-shapes.ts";
import { seedSpiral } from "./sunflower-shapes.ts";
import { trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The tools that the eight forms of the sunflower field share (`sunflower-forms.ts`): the large painted head of a
 * sunflower with its petals and the spirals of its seeds, its heart-shaped leaves, the soft and the long shades, the
 * leaves near the camera and the air. All forms have the same flower and the same leaf in their own light: thus they read
 * as one field on one day. All is seen from above.
 * The petals are a dull ochre, darker than the pollen (`looksGolden`), and nothing is pink (the enemy shots).
 */

/** The speed of the ground of each form and of all that lies or stands low on it. */
export const FIELD_FORM_SPEED = 28;

/** The color of all shade in the field: a very dark warm brown. */
export const shade = (alpha: number) => hsl(24, 46, 4, alpha);

/** The direction from a thing to the light, of the length 1. */
export type ToLight = Point;

/** The light from the top left of the screen: the light of all forms that play from the bottom to the top. */
export const TOP_LEFT: ToLight = { x: -0.6, y: -0.8 };

/** How much a side in the direction `angle` faces the light: 1 to the light, -1 away from it. */
export function facing(angle: number, light: ToLight): number {
  return Math.cos(angle) * light.x + Math.sin(angle) * light.y;
}

/** Moves a line by `by` away from the light: the place of its shade. */
export function shifted(points: Point[], light: ToLight, by: number): Point[] {
  return points.map(({ x, y }) => ({ x: x - light.x * by, y: y - light.y * by }));
}

// ---------------------------------------------------------------------------------------------------------------
// The head of a sunflower
// ---------------------------------------------------------------------------------------------------------------

/** How a head of a sunflower looks. The lengths are parts of its radius. */
export type HeadLook = {
  /** The radius of the disc with the seeds. */
  disc: number;
  /** The rings of petals from the lowest to the top one: how many petals, and how far they reach. */
  rings: { count: number; reach: number }[];
  /** The largest width of a petal. */
  wide: number;
  /** The color of the petals in the sun, and at their base near the disc. */
  petal: Tone;
  base: Tone;
  /** The colors of the disc: its green heart, the dark ring, the seeds, and the ring of open florets at its edge. */
  heart: Tone;
  dark: Tone;
  seed: Tone;
  rim: Tone;
  /** The green leaves under the petals. */
  bract: Tone;
  /** Optional. The number of seeds. Without it, the size of the disc decides. */
  seeds?: number;
};

/** A head in full flower. */
export const BLOOM: HeadLook = {
  disc: 0.46,
  rings: [
    { count: 19, reach: 1 },
    { count: 19, reach: 0.95 },
    { count: 15, reach: 0.82 },
  ],
  wide: 0.21,
  petal: { hue: 39, saturation: 64, lightness: 34 },
  base: { hue: 22, saturation: 62, lightness: 23 },
  heart: { hue: 62, saturation: 24, lightness: 22 },
  dark: { hue: 22, saturation: 34, lightness: 9 },
  seed: { hue: 24, saturation: 34, lightness: 17 },
  rim: { hue: 32, saturation: 50, lightness: 30 },
  bract: { hue: 88, saturation: 28, lightness: 20 },
};

/** A ripe head: most petals fell, the others are dry, and the dark seeds are ready for the harvest. */
export const RIPE: HeadLook = {
  disc: 0.66,
  rings: [{ count: 13, reach: 1 }],
  wide: 0.13,
  petal: { hue: 34, saturation: 40, lightness: 29 },
  base: { hue: 24, saturation: 40, lightness: 19 },
  heart: { hue: 36, saturation: 20, lightness: 22 },
  dark: { hue: 26, saturation: 16, lightness: 9 },
  seed: { hue: 30, saturation: 14, lightness: 18 },
  rim: { hue: 34, saturation: 26, lightness: 27 },
  bract: { hue: 66, saturation: 24, lightness: 22 },
};

/** A look in another light: all its colors turned by `hue` and changed by `lighter`. */
export function headIn(look: HeadLook, hue: number, lighter: number): HeadLook {
  const turned = (tone: Tone): Tone => ({
    hue: tone.hue + hue,
    saturation: tone.saturation,
    lightness: Math.max(tone.lightness + lighter, 3),
  });
  return {
    ...look,
    petal: turned(look.petal),
    base: turned(look.base),
    heart: turned(look.heart),
    dark: turned(look.dark),
    seed: turned(look.seed),
    rim: turned(look.rim),
    bract: turned(look.bract),
  };
}

/** What changes from head to head: the light, and the wind in its petals. */
export type HeadAir = { light: ToLight; wind: { angle: number; force: number } };
export const CALM: HeadAir = { light: TOP_LEFT, wind: { angle: 0, force: 0 } };

/** Paints the rings of petals of a head around (0, 0). Each petal is a fold: one half lies in the shade. */
function paintPetals(
  context: Context,
  random: Random,
  radius: number,
  look: HeadLook,
  air: HeadAir,
): void {
  const { light } = air;
  look.rings.forEach(({ count, reach }, ring) => {
    const height = ring / Math.max(look.rings.length - 1, 1);
    const petals = petalRing(random, {
      count,
      from: radius * look.disc * 0.72,
      to: radius * reach,
      wide: radius * look.wide,
      wind: air.wind,
    });
    for (const { outline, base, tip, angle } of petals) {
      const sun = facing(angle, light);
      const lift = -6 + 5 * height + 3 * sun + between(random, -1.5, 1.5);
      fill(context, shade(0.26), () => {
        traceLine(context, shifted(outline, light, radius * 0.022), 0, true);
      });
      const along = context.createLinearGradient(base.x, base.y, tip.x, tip.y);
      along.addColorStop(0, toneColor(look.base, lift * 0.6));
      along.addColorStop(0.42, toneColor(look.petal, lift - 1));
      along.addColorStop(0.8, toneColor(look.petal, lift + 1.5));
      along.addColorStop(1, toneColor(look.base, lift + 5));
      fill(context, along, () => {
        traceLine(context, outline, 0, true);
      });
      // The half that faces away from the light is in the shade: the petal has a fold along its middle.
      const half = Math.floor(outline.length / 2);
      const left = facing(angle + Math.PI / 2, light) > 0;
      const dark = left ? outline.slice(half) : outline.slice(0, half + 1);
      fill(context, hsl(look.base.hue - 4, 50, 9, 0.24), () => {
        traceLine(context, [base, ...dark, tip], 0, true);
      });
      // Fine folds that run along the petal, each to its own end. A larger petal has more of them.
      const folds = radius > 200 ? 9 : 4;
      stroke(context, hsl(look.base.hue, 54, 12, 0.2), Math.max(radius * 0.0036, 0.8), () => {
        for (let fold = 0; fold < folds; fold++) {
          const across = ((fold + 0.5) / folds - 0.5) * radius * look.wide;
          const foot = away(base, angle + Math.PI / 2, across * 0.5);
          const over = away(
            away(base, angle, radius * reach * 0.24),
            angle + Math.PI / 2,
            across * 0.95,
          );
          const far = (reach - look.disc * 0.72) * between(random, 0.5, 0.86);
          const to = away(away(base, angle, radius * far), angle + Math.PI / 2, across * 0.42);
          context.moveTo(foot.x, foot.y);
          context.quadraticCurveTo(over.x, over.y, to.x, to.y);
        }
      });
    }
  });
}

/** The color and the shape of the seeds at a part of the disc: 0 is the heart, 1 is the edge. */
function seedTone(look: HeadLook, part: number): { tone: Tone; slim: number } {
  const stops: { at: number; tone: Tone }[] = [
    { at: 0, tone: look.heart },
    { at: 0.18, tone: toneMix(look.heart, look.dark, 0.35) },
    { at: 0.38, tone: { ...look.dark, lightness: look.dark.lightness + 5 } },
    { at: 0.62, tone: look.seed },
    { at: 0.82, tone: look.seed },
    { at: 1, tone: look.rim },
  ];
  const next = Math.max(
    stops.findIndex(({ at }) => at >= part),
    1,
  );
  const [low, high] = [stops[next - 1], stops[next]];
  if (low === undefined || high === undefined) return { tone: look.seed, slim: 0.6 };
  const mix = (part - low.at) / (high.at - low.at);
  return { tone: toneMix(low.tone, high.tone, mix), slim: 0.92 - 0.36 * part };
}

/** A tone between two tones: the hue takes the shorter way around the circle. */
export function toneMix(one: Tone, other: Tone, part: number): Tone {
  const turn = ((other.hue - one.hue + 540) % 360) - 180;
  return {
    hue: (one.hue + turn * part + 360) % 360,
    saturation: one.saturation + (other.saturation - one.saturation) * part,
    lightness: one.lightness + (other.lightness - one.lightness) * part,
  };
}

/** Paints the disc of a head around (0, 0): a low dome with its seeds in the two sets of spirals. */
function paintDisc(
  context: Context,
  random: Random,
  disc: number,
  look: HeadLook,
  light: ToLight,
): void {
  const seeds = look.seeds ?? Math.min(Math.round(90 + disc * disc * 0.022), 900);
  const circle = (size: number) => () => {
    traceOval(context, ORIGIN, size, size, 0, 0);
  };
  // The disc stands over the petals: it throws a soft shade on them.
  const under = { x: -light.x * disc * 0.08, y: -light.y * disc * 0.08 };
  fill(
    context,
    glow(context, under, 0, disc * 1.36, [
      shade(0.75),
      shade(0.75),
      shade(0.75),
      shade(0.62),
      shade(0.26),
      shade(0),
    ]),
    () => {
      traceOval(context, under, disc * 1.36, disc * 1.36, 0, 0);
    },
  );
  fill(
    context,
    glow(context, ORIGIN, 0, disc, [
      toneColor(look.heart, -9),
      toneColor(look.heart, -12),
      toneColor(look.dark, 0),
      toneColor(look.dark, 0),
      toneColor(look.seed, -6),
      toneColor(look.rim, -10),
    ]),
    circle(disc),
  );
  const list = seedSpiral(ORIGIN, disc * 0.985, seeds, random() * FULL);
  const size = Math.sqrt((Math.PI * disc * disc) / seeds) * 0.47;
  // The seeds change their color softly from the heart to the edge, in ten steps.
  const steps = 10;
  let from = 0;
  for (let step = 1; step <= steps; step++) {
    const part = (step - 0.5) / steps;
    const { tone, slim } = seedTone(look, part);
    const to = step / steps;
    const zone = list.filter((seed) => seed.part >= from && (seed.part < to || step === steps));
    from = to;
    const lay = (color: string, grow: number, by: number) => {
      fill(context, color, () => {
        for (const { center, angle } of zone) {
          const place = { x: center.x + light.x * by * size, y: center.y + light.y * by * size };
          traceOval(context, place, size * grow, size * grow * slim, angle, 0);
        }
      });
    };
    lay(shade(0.5), 1.05, -0.3);
    lay(toneColor(tone, 0), 0.95, 0);
    lay(toneColor(tone, 7, 0.6), 0.5, 0.28);
  }
  // The dome: a broad soft light on its side to the sun, a deep shade on the other side.
  const sun = { x: light.x * disc * 0.5, y: light.y * disc * 0.5 };
  fill(
    context,
    glow(context, sun, 0, disc * 1.6, [
      hsl(36, 40, 62, 0.15),
      hsl(34, 40, 40, 0.04),
      shade(0.16),
      shade(0.52),
    ]),
    circle(disc),
  );
}

/** Paints a head of a sunflower from above, around (0, 0). */
export function paintHead(
  context: Context,
  random: Random,
  radius: number,
  look: HeadLook,
  air: HeadAir = CALM,
): void {
  const { light } = air;
  const disc = radius * look.disc;
  for (const angle of fan(random, 15, 0.5)) {
    const one = blade(
      away(ORIGIN, angle, disc * 0.6),
      angle,
      radius * between(random, 0.36, 0.5) + disc * 0.2,
      radius * 0.1,
      radius * 0.1,
      0,
    );
    fill(context, toneColor(look.bract, 4 * facing(angle, light)), () => {
      traceBlade(context, one, 0);
    });
  }
  paintPetals(context, random, radius, look, air);
  paintDisc(context, random, disc, look, light);
}

// ---------------------------------------------------------------------------------------------------------------
// Leaves and plants
// ---------------------------------------------------------------------------------------------------------------

/**
 * Paints one heart-shaped leaf from `base` in the direction `angle`: one half in the shade, pale veins, a lit edge to the
 * light, and its own soft shade on what is under it. `fine` false: a far leaf without its side veins.
 */
export function paintFieldLeaf(
  context: Context,
  random: Random,
  base: Point,
  angle: number,
  length: number,
  tone: Tone,
  light: ToLight = TOP_LEFT,
  fine = true,
): void {
  const width = length * between(random, 0.84, 1.02);
  const bend = length * between(random, -0.16, 0.16);
  const corners = 32;
  const outline = heartLeaf(random, base, angle, length, width, bend, corners, 0.07);
  const veins = leafVeins(base, angle, length, width, bend, 5);
  const sun = facing(angle, light);
  const lift = 3 * sun + between(random, -2, 2);
  fill(context, shade(0.3), () => {
    traceLine(context, shifted(outline, light, length * 0.05), 0, true);
  });
  const tip = away(base, angle, length);
  const along = context.createLinearGradient(base.x, base.y, tip.x, tip.y);
  along.addColorStop(0, toneColor(tone, lift - 5));
  along.addColorStop(0.5, toneColor(tone, lift));
  along.addColorStop(1, toneColor({ ...tone, hue: tone.hue - 8 }, lift + 3));
  fill(context, along, () => {
    traceLine(context, outline, 0, true);
  });
  const leftInSun = facing(angle - Math.PI / 2, light) > 0;
  const shaded = leftInSun
    ? [...outline.slice(corners / 2), ...veins.middle]
    : [...outline.slice(0, corners / 2 + 1), ...[...veins.middle].reverse()];
  fill(context, hsl(tone.hue + 16, 40, 5, 0.27), () => {
    traceLine(context, shaded, 0, true);
  });
  // On a violet leaf of the evening, a stronger color would be pink.
  const saturation = Math.min(tone.saturation + 4, 22);
  const vein = { hue: tone.hue - 14, saturation, lightness: tone.lightness + 13 };
  stroke(context, toneColor(vein, lift, 0.55), length * 0.018, () => {
    traceLine(context, veins.middle, 0);
  });
  if (!fine) return;
  stroke(context, toneColor(vein, lift, 0.36), Math.max(length * 0.009, 0.8), () => {
    for (const side of veins.sides) traceLine(context, side, 0);
  });
  if (light !== TOP_LEFT) return;
  stroke(context, toneColor(tone, lift + 14, 0.4), Math.max(length * 0.011, 1), () => {
    for (const line of litRim(outline, heartMiddle(base, angle, length, bend), 0.985)) {
      traceLine(context, line, 0);
    }
  });
}

/** A plant of the field from above: its leaves around its stem, the lower ones first, and its head over them. */
export type Plant = {
  center: Point;
  /** The radius of the head. */
  radius: number;
  look: HeadLook;
  leaves: { tone: Tone; count: number; length: number };
};

/** How far a plant reaches from its middle. */
export function plantReach({ radius, leaves }: Omit<Plant, "center">): number {
  return Math.max(radius * 1.15, radius * 0.4 + leaves.length * 1.25);
}

/** Paints a plant around (0, 0). */
function drawPlant(context: Context, random: Random, plant: Omit<Plant, "center">): void {
  const { radius, look, leaves } = plant;
  fan(random, leaves.count, 0.5).forEach((angle, index) => {
    const tone = { ...leaves.tone, lightness: leaves.tone.lightness + (index % 3) * 1.5 };
    const length = leaves.length * between(random, 0.78, 1.12);
    paintFieldLeaf(context, random, away(ORIGIN, angle, radius * 0.3), angle, length, tone);
  });
  // The head is high over its leaves: its shade falls on them.
  headShade(context, radius, TOP_LEFT);
  paintHead(context, random, radius, look);
}

/** The soft shade that a head around (0, 0) throws on what is under it. */
export function headShade(context: Context, radius: number, light: ToLight): void {
  const middle = { x: -light.x * radius * 0.2, y: -light.y * radius * 0.2 };
  fill(
    context,
    glow(context, middle, 0, radius * 1.08, [shade(0.5), shade(0.5), shade(0.46), shade(0)]),
    () => {
      traceOval(context, middle, radius * 1.08, radius * 1.08, 0, 0);
    },
  );
}

/** Paints a plant at its place in the tile. */
export function paintPlant(sheet: Sheet, random: Random, plant: Plant): void {
  drawTurned(sheet, random, plant.center, 0, plantReach(plant), (context, own) => {
    drawPlant(context, own, plant);
  });
}

/**
 * A small picture of a thing that stands many times on a sheet (a plant of a row, an ear of wheat): painted one time, then
 * copied. A copy costs a tenth of the painting. A stamp is never turned: the light in it comes from one side.
 */
export type Stamp = { canvas: HTMLCanvasElement; reach: number };

/** Paints a stamp for a sheet: `draw` paints around (0, 0), and no part is farther than `reach` from there. */
export function stampFor(sheet: Sheet, reach: number, draw: (context: Context) => void): Stamp {
  const scale = sheet.canvas.width / WIDTH;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(2 * reach * scale);
  canvas.height = canvas.width;
  const context = context2d(canvas);
  context.setTransform(scale, 0, 0, scale, reach * scale, reach * scale);
  draw(context);
  return { canvas, reach };
}

/** Puts a stamp on the sheet, also at the other edge of the tile if it reaches over the seam. */
export function putStamp(sheet: Sheet, { canvas, reach }: Stamp, at: Point): void {
  for (const shift of wrapShifts(at.y, reach, sheet.tile)) {
    sheet.context.drawImage(canvas, at.x - reach, at.y - reach + shift, 2 * reach, 2 * reach);
  }
}

/** A stamp of a plant. */
export function plantStamp(sheet: Sheet, random: Random, plant: Omit<Plant, "center">): Stamp {
  return stampFor(sheet, plantReach(plant), (context) => {
    drawPlant(context, random, plant);
  });
}

/** Paints a young plant around (0, 0): some small leaves in pairs, and in its middle the green bud. */
export function paintYoung(context: Context, random: Random, size: number, tone: Tone): void {
  const start = random() * FULL;
  for (let pair = 0; pair < 3; pair++) {
    for (const side of [0, Math.PI]) {
      const angle = start + pair * 1.15 + side + between(random, -0.15, 0.15);
      paintFieldLeaf(
        context,
        random,
        away(ORIGIN, angle, size * 0.06),
        angle,
        size * (0.9 - pair * 0.2),
        {
          ...tone,
          lightness: tone.lightness + pair * 3,
        },
      );
    }
  }
  for (const [part, lift] of [
    [0.2, -4],
    [0.13, 4],
  ] as const) {
    for (const angle of fan(random, 9, 0.4)) {
      const one = blade(ORIGIN, angle, size * part * 1.35, size * 0.05, size * 0.05, 0);
      fill(context, toneColor(tone, lift + 4 * facing(angle, TOP_LEFT)), () => {
        traceBlade(context, one, 0);
      });
    }
  }
}

/** Loose petals on the ground around (0, 0): long, narrow and dull. They never look like a grain of pollen. */
export function paintFallenPetals(
  context: Context,
  random: Random,
  count: number,
  reach: number,
  tone: Tone,
): void {
  for (let index = 0; index < count; index++) {
    const at = away(ORIGIN, random() * FULL, reach * Math.sqrt(random()));
    const angle = random() * FULL;
    const long = between(random, 22, 38);
    const petal = (by: number) =>
      blade({ x: at.x + by, y: at.y + by * 1.3 }, angle, long, 3, between(random, 5, 8), 3);
    fill(context, shade(0.4), () => {
      traceBlade(context, petal(2.4), 0);
    });
    fill(context, toneColor(tone, between(random, -5, 3)), () => {
      traceBlade(context, petal(0), 0);
    });
  }
}

/** Paints pieces of straw in the units of the tile: thin straight lines, each with a shade and a light side. */
export function paintStraw(
  sheet: Sheet,
  random: Random,
  places: Point[],
  lengths: [number, number],
  tones: Tone[],
  angle: () => number,
): void {
  const { context, tile } = sheet;
  const groups = tones.map((tone): { tone: Tone; lines: [Point, Point][] } => ({
    tone,
    lines: [],
  }));
  for (const from of places) {
    const to = away(from, angle(), between(random, ...lengths));
    groups[Math.floor(random() * groups.length)]?.lines.push([from, to]);
  }
  for (const { tone, lines } of groups) {
    for (const [color, wide, by] of [
      [shade(0.4), 2.6, 1.8],
      [toneColor(tone, 0), 2.2, 0],
      [toneColor(tone, 8, 0.6), 0.8, -0.5],
    ] as const) {
      stroke(context, color, wide, () => {
        for (const [from, to] of lines) {
          for (const shift of wrapShifts(from.y, 80, tile)) {
            context.moveTo(from.x + by, from.y + by + shift);
            context.lineTo(to.x + by, to.y + by + shift);
          }
        }
      });
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Shade and light
// ---------------------------------------------------------------------------------------------------------------

/**
 * Finishes the sheet of the things: their soft shade on the ground, `by` far and away from the light, and the soft areas of
 * sun on them, the same as on the ground.
 */
export function finishThings(
  sheet: Sheet,
  daylight: HTMLCanvasElement,
  look: { by: number; alpha: number; soft?: number; light?: ToLight },
): void {
  const light = look.light ?? TOP_LEFT;
  const y = -light.y * look.by;
  // The shade can fall up the tile (the light of the level from the side): the part that leaves the tile comes back.
  const by = { x: -light.x * look.by, y: y < 0 ? y + sheet.tile : y };
  sheet.context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, shade(1), 512, look.soft ?? 1.6), by, look.alpha);
  sheet.context.globalCompositeOperation = "source-over";
  lightOver(sheet, daylight);
}

/** The long shades of a low sun: soft bands from each place, all in the direction `angle`. */
export type LongShades = {
  seed: number;
  places: Spot[];
  angle: number;
  length: [number, number];
  color: (alpha: number) => string;
  alpha: number;
};

/** Lays the long shades over a layer. All bands are one path: two shades on each other are not darker than one. */
export function layLongShades(sheet: Sheet, look: LongShades): void {
  const random = cosmeticRandom(look.seed);
  const soft = createSheet(384, 768, sheet.tile);
  fill(soft.context, look.color(look.alpha), () => {
    for (const { center, radius } of look.places) {
      const length = between(random, ...look.length);
      const band = blade(center, look.angle, length, radius * 0.9, radius * 0.5, 0);
      for (const shift of wrapShifts(center.y, length, sheet.tile)) {
        traceBlade(soft.context, band, shift);
      }
    }
  });
  sheet.context.drawImage(soften(soft, 3), 0, 0, WIDTH, sheet.tile);
}

/**
 * The far layer of a form whose plants are high above the ground: the soft ground, with the low things on it painted sharp
 * over it. They move with the ground, they cast their shade on it, and the same sun falls on them.
 */
export function groundWithThings(
  floor: Sheet,
  under: string,
  daylight: HTMLCanvasElement,
  paint: (things: Sheet) => void,
): Painting {
  const things = createSheet(1536, 3072, floor.tile);
  paint(things);
  finishThings(things, daylight, { by: 11, alpha: 0.5 });
  things.context.globalCompositeOperation = "destination-over";
  things.context.drawImage(softGround(floor, 0.7, under), 0, 0, WIDTH, floor.tile);
  things.context.globalCompositeOperation = "source-over";
  return { canvas: things.canvas, tile: floor.tile };
}

/** A finished painting as a sheet: to paint more on it in the units of the tile. */
export function sheetOf({ canvas, tile }: Painting): Sheet {
  const context = context2d(canvas);
  context.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / tile, 0, 0);
  return { canvas, context, tile };
}

/** The areas of sun of a form: `daylightOf` with no bars of a roof. */
export function sunOf(look: Omit<Daylight, "bars">): HTMLCanvasElement {
  return daylightOf({ ...look, bars: 0 });
}

// ---------------------------------------------------------------------------------------------------------------
// The layers near the camera, and the ants
// ---------------------------------------------------------------------------------------------------------------

/** How the near layer of a form looks: groups of large leaves of the field at the two edges, dark and a little blurred. */
export type NearLeaves = { groups: number; tones: Tone[]; lengths: [number, number] };

/** The near layer: thick stalks with large leaves that lean in from the two edges. `more` adds other things. */
export function paintNearLeaves(
  random: Random,
  look: NearLeaves,
  more?: (sheet: Sheet) => void,
): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  for (let group = 0; group < look.groups; group++) {
    const right = group % 2 === 1;
    const base = {
      x: right ? WIDTH + between(random, 80, 150) : -between(random, 80, 150),
      y: ((group + between(random, 0.2, 0.8)) * tile) / look.groups,
    };
    const tone = pick(random, look.tones, BLOOM.bract);
    const lean = (right ? Math.PI : 0) + between(random, 0.4, 1) * (random() < 0.5 ? -1 : 1);
    const long = between(random, 180, 280);
    drawTurned(sheet, random, base, 0, 620, (context, own) => {
      fill(context, toneColor(tone, -3), () => {
        traceBlade(context, blade(ORIGIN, lean, long, 36, 20, 0), 0);
      });
      for (const part of [0.5, 0.95]) {
        const from = away(ORIGIN, lean, long * part);
        paintFieldLeaf(
          context,
          own,
          from,
          lean + between(own, -0.9, 0.9),
          between(own, ...look.lengths),
          tone,
          TOP_LEFT,
          false,
        );
      }
    });
  }
  more?.(sheet);
  sheet.context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, shade(1), 256, 3), { x: 26, y: 36 }, 0.42);
  sheet.context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/** How the air near the camera looks: the light in it, the haze or the dust at the edges, and large blurred leaves. */
export type FieldAir = {
  shafts: Shafts | null;
  clouds: { count: number; color: Tone; strength: number; edge: number };
  leaves: { count: number; color: string } | null;
};

/** The nearest layer: soft light, dust and some very large leaves at the edges, far out of focus. */
export function paintFieldAir(random: Random, look: FieldAir): Painting {
  return paintAir(random, {
    shafts: look.shafts,
    clouds: look.clouds,
    more: (sheet, own) => {
      if (look.leaves === null) return;
      const { count, color } = look.leaves;
      for (let index = 0; index < count; index++) {
        const right = index % 2 === 1;
        const base = {
          x: right ? WIDTH + 260 : -260,
          y: ((index + between(own, 0.25, 0.75)) * sheet.tile) / count,
        };
        const length = between(own, 520, 700);
        const angle = (right ? Math.PI : 0) + between(own, -0.5, 0.5);
        const outline = heartLeaf(own, base, angle, length, length * 0.8, 0, 30);
        fill(sheet.context, color, () => {
          for (const shift of wrapShifts(base.y, length, sheet.tile)) {
            traceLine(sheet.context, outline, shift, true);
          }
        });
      }
    },
  });
}

/** Ants on lines of the ground, with a hole at each end of a line. `opacity` keeps the middle of the field calm. */
export function fieldAnts(lines: Point[][], seed: number, opacity = 0.9): Workers {
  const random = cosmeticRandom(seed);
  const trails = lines.map((points) =>
    trailAlong(points, {
      gap: 9,
      ends: "holes",
      speed: between(random, 13, 17),
      opacity,
      spacing: { least: 18, most: 52 },
      carriers: 0.35,
      load: "grain",
      carried: "out",
      walker: "ant",
      gait: null,
    }),
  );
  return workersOn(FORM_TILE, trails, seed + 1);
}

import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { BUMBLEBEE_PLAN, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import { DAY_LIGHTS } from "./lights.ts";
import { DAY_DUST, PLANTS_SPEED, type SceneArt } from "./scene-art.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  fillStrokes,
  FULL,
  glow,
  paintNestHole,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
  type Stroke,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  clearOf,
  lineSpots,
  blob,
  fan,
  heartLeaf,
  hsl,
  leafVeins,
  lightAt,
  moved,
  near,
  sideX,
  wrapShifts,
  type Blade,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  crack,
  FIELD_NEST_HOLES,
  FIELD_TILE,
  FIELD_TRAIL_LINES,
  fieldTrails,
  FIRST_FURROW,
  FURROW_GAP,
  furrowAngle,
  furrowShift,
  rowPlaces,
  sunflowerHeads,
  type Head,
  seedSpiral,
} from "./sunflower-shapes.ts";
import { workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the sunflower field: the camera looks down on a field in the warm light of late summer.
 * It paints each layer one time into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The gold of the petals stays matte and darker than the pollen: only the pollen is a bright yellow that glows.
 */

/** The color of all shade in the field: a very dark warm brown. */
const SHADE = hsl(24, 60, 4);
/** The color of the dry earth. */
const EARTH = hsl(36, 36, 18);
/** The fine crumbs of earth that the ants carry out of their nest: dry, and a little lighter than the earth. */
const CRUMBS: Tone = { hue: 34, saturation: 24, lightness: 27 };
const TRAIL_SEED = 2617;
const HEAD_SEED = 2621;
const BEE_SEED = 2633;

/** The heads of the sunflowers: the painter and the bumblebees need the same heads. */
function headsOf(): Head[] {
  return sunflowerHeads(cosmeticRandom(HEAD_SEED), FIELD_TILE);
}

/**
 * Two bumblebees: each one flies from head to head in one part of a row and lands on each head for a moment. The heads
 * are in the layer of the heads: the shadows of the bumblebees fall on the heads and their leaves, and a bumblebee that
 * sits on a head moves with it.
 */
function fliersOf(): Fliers {
  const random = cosmeticRandom(BEE_SEED);
  const heads = headsOf();
  return {
    speed: PLANTS_SPEED,
    tile: FIELD_TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, [
      flowerRoute(random, heads, { x: 260, y: 400 }, 420, FIELD_TILE),
      flowerRoute(random, heads, { x: WIDTH - 260, y: 1200 }, 420, FIELD_TILE),
    ]),
  };
}

/** The ants that walk on their trails in the furrow in the middle of the field. */
function workersOf(): Workers {
  return workersOn(FIELD_TILE, fieldTrails(cosmeticRandom(TRAIL_SEED)), TRAIL_SEED + 1);
}

/** The green of a leaf: its hue and how light it is. */
type Green = { hue: number; light: number };

/**
 * Paints one heart-shaped leaf: a dark heart, a lighter edge, one half in the shade, light veins and a dark rim.
 * The sun is at the top left: the half that faces the bottom right is in the shade, as if the leaf had a fold.
 */
function paintLeaf(
  sheet: Sheet,
  random: () => number,
  base: Point,
  angle: number,
  length: number,
  green: Green,
  shifts: number[],
): void {
  const { context } = sheet;
  const corners = 40;
  const width = length * between(random, 0.74, 0.9);
  const bend = length * between(random, -0.12, 0.12);
  const outline = heartLeaf(random, base, angle, length, width, bend, corners);
  const veins = leafVeins(base, angle, length, width, bend, 5);
  // The first half of the outline is at the left of the leaf, seen from its stalk. The shade is one half of
  // the outline, from the stalk to the tip or from the tip to the stalk, and the vein in the middle closes it.
  const leftInSun = Math.cos(angle) - Math.sin(angle) > 0;
  const shaded = leftInSun
    ? [...outline.slice(corners / 2), ...veins.middle]
    : [...outline.slice(0, corners / 2 + 1), ...[...veins.middle].reverse()];
  const { hue, light } = green;
  const colors = [hsl(hue + 8, 42, light - 7), hsl(hue, 42, light), hsl(hue - 8, 44, light + 6)];
  for (const shift of shifts) {
    fill(context, glow(context, base, shift, length, colors), () => {
      traceLine(context, outline, shift, true);
    });
    fill(context, hsl(hue + 14, 45, light - 12, 0.28), () => {
      traceLine(context, shaded, shift, true);
    });
    stroke(context, hsl(hue - 14, 30, light + 15, 0.5), length * 0.02, () => {
      traceLine(context, veins.middle, shift);
    });
    stroke(context, hsl(hue - 14, 30, light + 15, 0.34), length * 0.011, () => {
      for (const vein of veins.sides) traceLine(context, vein, shift);
    });
    stroke(context, hsl(hue + 12, 40, light - 11, 0.7), length * 0.012, () => {
      traceLine(context, outline, shift, true);
    });
  }
}

/**
 * A ring of petals or of green leaves around a center. Each one starts at the distance `from`
 * and ends near the distance `to`. `wide` is the largest width of one of them.
 */
function ring(
  random: () => number,
  center: Point,
  count: number,
  from: number,
  to: number,
  wide: number,
): Blade[] {
  return fan(random, count, 0.5).map((angle) =>
    blade(
      away(center, angle, from),
      angle,
      (to - from) * between(random, 0.86, 1.04),
      wide * 0.35,
      wide,
      wide * between(random, -0.25, 0.25),
    ),
  );
}

/** How a sunflower head looks. All lengths are parts of the radius of the head. */
type HeadLook = {
  /** The radius of the disc of seeds. */
  disc: number;
  /** The number of petals in the back ring and in the front ring. */
  petals: [number, number];
  /** The largest width of a petal. */
  wide: number;
  /** The colors of the back petals and of the front petals, from the disc to the tips. */
  back: string[];
  front: string[];
  /** The number of green leaves under the petals, and their colors. */
  bracts: number;
  green: string[];
  /** The colors of the disc under the seeds, from the center to the edge. */
  core: string[];
  /** The colors of the seeds: near the center, in the middle and at the edge of the disc. */
  seeds: [string, string, string];
};

/**
 * A head in full flower. Its gold is an ochre: it is matte, darker and less pure than the pollen that Seven
 * collects. The seeds are dark and small: they must not look like grains of pollen.
 */
const BLOOM: HeadLook = {
  disc: 0.47,
  petals: [17, 17],
  wide: 0.17,
  back: [hsl(26, 66, 26), hsl(38, 67, 39), hsl(43, 68, 46)],
  front: [hsl(30, 70, 32), hsl(41, 71, 46), hsl(45, 71, 52)],
  bracts: 13,
  green: [hsl(92, 34, 15), hsl(84, 34, 23)],
  core: [hsl(64, 32, 23), hsl(38, 34, 14), hsl(32, 36, 10), hsl(34, 40, 19)],
  seeds: [hsl(66, 34, 32), hsl(34, 30, 21), hsl(38, 44, 32)],
};

/**
 * An old head: most petals fell, the others are dry and brown, and the seeds are ripe: a dark gray brown.
 * It has much less color than the red brown of an earwig.
 */
const OLD: HeadLook = {
  disc: 0.6,
  petals: [6, 4],
  wide: 0.1,
  back: [hsl(26, 50, 20), hsl(32, 46, 28), hsl(36, 42, 32)],
  front: [hsl(28, 50, 24), hsl(34, 48, 32), hsl(38, 44, 37)],
  bracts: 19,
  green: [hsl(70, 30, 14), hsl(62, 30, 23)],
  core: [hsl(36, 18, 13), hsl(32, 18, 10), hsl(30, 18, 9), hsl(38, 20, 18)],
  seeds: [hsl(40, 12, 19), hsl(36, 12, 16), hsl(42, 14, 23)],
};

/**
 * Paints a sunflower head from above: green leaves under two rings of petals, and the disc with its seeds
 * in spirals. The disc is a low dome: it has a soft light at the top left and casts a shade on the petals.
 */
function paintHead(
  sheet: Sheet,
  random: () => number,
  center: Point,
  radius: number,
  look: HeadLook,
): void {
  const { context, tile } = sheet;
  const disc = radius * look.disc;
  const bracts = ring(random, center, look.bracts, disc * 0.7, radius * 0.72, radius * 0.11);
  const back = ring(random, center, look.petals[0], disc * 0.8, radius, radius * look.wide);
  const front = ring(random, center, look.petals[1], disc * 0.8, radius * 0.93, radius * look.wide);
  const seeds = seedSpiral(center, disc * 0.97, Math.round(disc * disc * 0.05), random() * FULL);
  const sun = { x: center.x - disc * 0.3, y: center.y - disc * 0.3 };
  for (const shift of wrapShifts(center.y, radius * 1.1, tile)) {
    fill(context, glow(context, center, shift, radius * 0.75, look.green), () => {
      for (const one of bracts) traceBlade(context, one, shift);
    });
    fill(context, glow(context, center, shift, radius, look.back), () => {
      for (const petal of back) traceBlade(context, petal, shift);
    });
    fill(context, glow(context, center, shift, radius, look.front), () => {
      for (const petal of front) traceBlade(context, petal, shift);
    });
    // A dark rim around each front petal parts it from the petals below.
    stroke(context, hsl(26, 60, 18, 0.4), radius * 0.01, () => {
      for (const petal of front) traceBlade(context, petal, shift);
    });
    // The sun is at the top left: the petals there are lighter, the petals at the bottom right are in the shade.
    const lit = [hsl(48, 70, 68, 0.13), hsl(40, 60, 40, 0), hsl(20, 60, 8, 0.32)];
    const toSun = away(center, -0.75 * Math.PI, radius * 0.7);
    fill(context, glow(context, toSun, shift, radius * 1.9, lit), () => {
      for (const petal of [...back, ...front]) traceBlade(context, petal, shift);
    });
    // A thin dark line along the middle of each petal gives it a fold.
    stroke(context, hsl(26, 55, 20, 0.4), radius * 0.012, () => {
      for (const petal of [...back, ...front]) {
        const base = {
          x: (petal.left.x + petal.right.x) / 2,
          y: (petal.left.y + petal.right.y) / 2,
        };
        const end = {
          x: base.x + (petal.tip.x - base.x) * 0.8,
          y: base.y + (petal.tip.y - base.y) * 0.8,
        };
        traceLine(context, [base, end], shift);
      }
    });
    // The shade of the disc on the petals: dark at the disc, then nothing.
    const dark = [0.6, 0.6, 0.55, 0].map((alpha) => hsl(22, 60, 5, alpha));
    fill(context, glow(context, center, shift, disc * 1.4, dark), () => {
      traceOval(context, center, disc * 1.4, disc * 1.4, 0, shift);
    });
    fill(context, glow(context, center, shift, disc, look.core), () => {
      traceOval(context, center, disc, disc, 0, shift);
    });
    look.seeds.forEach((color, zone) => {
      fill(context, color, () => {
        for (const seed of seeds) {
          if (Math.min(Math.floor(seed.part * 2.8), 2) !== zone) continue;
          const size = 2 + 1.5 * seed.part;
          traceOval(context, seed.center, size, size * 0.62, seed.angle, shift);
        }
      });
    });
    const dome = [hsl(42, 45, 60, 0.16), hsl(30, 30, 20, 0), hsl(22, 60, 4, 0.34)];
    fill(context, glow(context, sun, shift, disc * 1.4, dome), () => {
      traceOval(context, center, disc, disc, 0, shift);
    });
  }
}

/**
 * Paints a young head that starts to open: two rings of green leaves, and in the middle the first petals,
 * short and in a dull gold, around a green center.
 */
function paintBud(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  const outer = ring(random, center, 11, radius * 0.25, radius, radius * 0.22);
  const inner = ring(random, center, 9, radius * 0.15, radius * 0.74, radius * 0.22);
  const petals = ring(random, center, 9, radius * 0.06, radius * 0.5, radius * 0.19);
  const gold = [hsl(36, 50, 26), hsl(42, 50, 35), hsl(46, 48, 40)];
  for (const shift of wrapShifts(center.y, radius * 1.1, tile)) {
    fill(context, glow(context, center, shift, radius, [hsl(96, 34, 13), hsl(86, 34, 22)]), () => {
      for (const one of outer) traceBlade(context, one, shift);
    });
    fill(context, glow(context, center, shift, radius, [hsl(88, 34, 18), hsl(78, 36, 29)]), () => {
      for (const one of inner) traceBlade(context, one, shift);
    });
    fill(context, glow(context, center, shift, radius * 0.5, gold), () => {
      for (const petal of petals) traceBlade(context, petal, shift);
    });
    fill(context, hsl(80, 34, 22), () => {
      traceOval(context, center, radius * 0.13, radius * 0.13, 0, shift);
    });
  }
}

/** Paints the leaves of one plant: they grow from its stem to all sides, under the head. */
function paintPlantLeaves(
  sheet: Sheet,
  random: () => number,
  center: Point,
  count: number,
  from: number,
  length: number,
): void {
  const green = { hue: between(random, 74, 112), light: between(random, 20, 27) };
  const shifts = wrapShifts(center.y, from + length * 1.3, sheet.tile);
  for (const angle of fan(random, count, 0.7)) {
    const own = length * between(random, 0.75, 1.1);
    paintLeaf(sheet, random, away(center, angle, from), angle, own, green, shifts);
  }
}

/**
 * The far layer: the dry earth between the rows, as short strokes of a brush along the furrows. On it are
 * cracks, clods, leaves far below, some fallen petals, and the long shades that the plants cast in the low sun.
 * It is soft, because it is far.
 */
function paintEarth(random: () => number): Painting {
  const tile = FIELD_TILE;

  // First the large areas of color, small and blurred, and the furrows: dark lines with light ridges between them.
  const under = createSheet(256, 256, tile);
  under.context.fillStyle = EARTH;
  under.context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < 70; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
    const radius = between(random, 90, 260);
    const lit = lightAt(center.x, center.y, tile);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    const color = hsl(between(random, 28, 46), between(random, 28, 42), 11 + 15 * lit, 0.5);
    fill(under.context, color, () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
        traceBlob(under.context, shape, shift);
      }
    });
  }
  const furrow = (x: number): Point[] =>
    Array.from({ length: 36 }, (_, index) => {
      const y = index * 50 - 75;
      return { x: x + furrowShift(y, tile), y };
    });
  for (let x = FIRST_FURROW; x < WIDTH + FURROW_GAP; x += FURROW_GAP) {
    stroke(under.context, hsl(22, 45, 6, 0.4), 40, () => {
      traceLine(under.context, furrow(x), 0);
    });
    stroke(under.context, hsl(38, 42, 30, 0.2), 34, () => {
      traceLine(under.context, furrow(x + FURROW_GAP / 2), 0);
    });
  }

  const sheet = createSheet(1024, 1024, tile);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, tile);

  // The strokes of the brush follow the furrows. Dark tones come first, light tones lie on top.
  const tones = 9;
  const strokes: Stroke[][] = Array.from({ length: tones }, () => []);
  for (let index = 0; index < 3400; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const lit = lightAt(center.x, center.y, tile);
    // A stroke on a ridge between two furrows is lighter than a stroke in a furrow.
    const fromFurrow = center.x - furrowShift(center.y, tile) - FIRST_FURROW;
    const ridge = 0.5 - 0.5 * Math.cos((FULL * fromFurrow) / FURROW_GAP);
    const value = 0.45 * random() + 0.35 * lit + 0.2 * ridge;
    const tone = Math.min(Math.floor(value * tones), tones - 1);
    strokes[tone]?.push({
      center,
      length: between(random, 18, 44),
      width: between(random, 6, 11),
      angle: furrowAngle(center.y, tile) + between(random, -0.6, 0.6),
    });
  }
  strokes.forEach((list, tone) => {
    const light = tone / (tones - 1);
    fillStrokes(sheet, list, hsl(28 + 18 * light, 32 + 14 * light, 9 + 23 * light, 0.6));
  });

  // Cracks in the dry earth: three arms from one place, each with a branch.
  for (let index = 0; index < 34; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const turn = random() * FULL;
    const lines: Point[][] = [];
    for (let arm = 0; arm < 3; arm++) {
      const angle = turn + arm * 2.1 + between(random, -0.4, 0.4);
      const length = between(random, 60, 130);
      const line = crack(random, center, angle, length, 6);
      lines.push(line, crack(random, line[3] ?? center, angle + 1, length * 0.45, 3));
    }
    stroke(context, hsl(20, 45, 5, 0.55), 3, () => {
      for (const shift of wrapShifts(center.y, 200, tile)) {
        for (const line of lines) traceLine(context, line, shift);
      }
    });
  }

  // Small clods, and some larger ones with a light side and a shade.
  for (let tone = 0; tone < 4; tone++) {
    fill(context, hsl(26 + 4 * tone, 22, 13 + 5 * tone, 0.7), () => {
      for (let index = 0; index < 130; index++) {
        const center = { x: random() * WIDTH, y: random() * tile };
        const radius = between(random, 3, 8);
        const flat = between(random, 0.6, 1);
        const angle = random() * FULL;
        for (const shift of wrapShifts(center.y, radius, tile)) {
          traceOval(context, center, radius, radius * flat, angle, shift);
        }
      }
    });
  }
  for (let index = 0; index < 16; index++) {
    const center = { x: random() * WIDTH, y: random() * tile };
    const radius = between(random, 11, 21);
    const shape = blob(random, center, radius, 0.2, 7, between(random, 0.7, 0.95), random() * FULL);
    const shifts = wrapShifts(center.y, radius * 1.6, tile);
    const layers: [Point[], string][] = [
      [moved(shape, center, 1, { x: 4, y: 5 }), hsl(22, 50, 5, 0.55)],
      [shape, hsl(between(random, 26, 36), 20, between(random, 20, 25))],
      [moved(shape, center, 0.7, { x: -2, y: -3 }), hsl(36, 24, 32, 0.7)],
    ];
    for (const [corners, color] of layers) {
      fill(context, color, () => {
        for (const shift of shifts) traceBlob(context, corners, shift);
      });
    }
  }

  // The lowest leaves of the plants, far below and out of focus. They are at the sides of the field.
  const deep = createSheet(512, 512, tile);
  for (let group = 0; group < 16; group++) {
    const middle = { x: sideX(random, 1), y: random() * tile };
    const count = Math.floor(between(random, 2, 5));
    const green = { hue: between(random, 78, 104), light: between(random, 14, 18) };
    for (let index = 0; index < count; index++) {
      const base = near(random, middle, 90, tile);
      const length = between(random, 110, 180);
      const shifts = wrapShifts(base.y, length * 1.3, tile);
      paintLeaf(deep, random, base, random() * FULL, length, green, shifts);
    }
  }
  context.drawImage(soften(deep, 1.2), 0, 0, WIDTH, tile);

  // Fallen petals, dry and dull. They are long and narrow: they must not look like grains of pollen.
  for (let group = 0; group < 8; group++) {
    const middle = { x: sideX(random, 0.8), y: random() * tile };
    const count = Math.floor(between(random, 3, 7));
    for (let index = 0; index < count; index++) {
      const base = near(random, middle, 70, tile);
      const length = between(random, 20, 32);
      const petal = blade(base, random() * FULL, length, 3, between(random, 6, 8), 4);
      fill(context, hsl(between(random, 36, 43), 40, between(random, 32, 38), 0.85), () => {
        for (const shift of wrapShifts(base.y, length, tile)) traceBlade(context, petal, shift);
      });
    }
  }

  // The nest of the ants in the furrow in the middle, and seedlings between the rows (small leaves near the earth).
  // They stand on the earth: they are in its layer and move with it. The seedlings keep the trails of the ants free.
  const sprouts = createSheet(1024, 1024, tile);
  for (const { center, radius } of FIELD_NEST_HOLES) {
    drawTurned(sprouts, random, center, 0, radius * 1.8, (inner, own) => {
      paintNestHole(inner, own, radius, CRUMBS);
    });
  }
  const keep = [...FIELD_NEST_HOLES, ...lineSpots(FIELD_TRAIL_LINES, 14)];
  for (let index = 0; index < 12; index++) {
    const center = { x: between(random, 300, WIDTH - 300), y: random() * tile };
    if (clearOf(center, 90, keep, tile)) {
      paintPlantLeaves(sprouts, random, center, Math.floor(between(random, 2, 5)), 2, 38);
    }
  }
  sprouts.context.globalCompositeOperation = "destination-over";
  drawMoved(sprouts, shadeOf(sprouts, SHADE, 512, 1.5), { x: 4, y: 5 }, 0.5);
  sprouts.context.globalCompositeOperation = "source-over";
  context.drawImage(sprouts.canvas, 0, 0, WIDTH, tile);

  // The low sun is at the top left. The plants of the left rows cast long shades across the field:
  // wide, soft bands that all have the same direction. All shades are one path.
  // Thus two shades on top of each other are not darker than one.
  const shade = createSheet(256, 256, tile);
  fill(shade.context, hsl(18, 60, 4, 0.36), () => {
    for (const plant of rowPlaces(random, 20, 130, 6, tile)) {
      const length = between(random, 800, 1300);
      const width = between(random, 70, 130);
      const band = blade(plant, between(random, 0.47, 0.55), length, width, width * 0.8, 0);
      for (const shift of wrapShifts(plant.y, length, tile)) {
        traceBlade(shade.context, band, shift);
      }
    }
  });
  context.drawImage(soften(shade, 3.5), 0, 0, WIDTH, tile);

  // The warm light of the low sun on the earth: some large, soft areas.
  const light = createSheet(256, 256, tile);
  for (let index = 0; index < 9; index++) {
    const center = { x: between(random, 200, WIDTH + 100), y: random() * tile };
    const radius = between(random, 130, 250);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.5, 0.8), 0.5);
    fill(light.context, hsl(42, 70, 52, 0.11), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile)) {
        traceBlob(light.context, shape, shift);
      }
    });
  }
  context.drawImage(soften(light, 6), 0, 0, WIDTH, tile);

  return { canvas: softGround(sheet, 0.8, EARTH), tile };
}

/**
 * The middle layer: the heads of the sunflowers and their leaves. It is the sharp layer.
 * The large heads are in one row at each side of the field, and the edge of the picture cuts many of them.
 * Young plants with a small head that starts to open stand nearer to the middle. The middle of the field stays calm
 * for the fight, and no leaf passes over the band where the ants walk (`OPEN_BAND`). The seedlings stand on the
 * earth: they are in the layer of the earth.
 * The leaves cast a soft shade on the earth, and the heads cast a shade on the leaves too.
 */
function paintHeads(random: () => number): Painting {
  const tile = FIELD_TILE;
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);

  // One row of large plants at each side (one head of each row is old), and young plants nearer to the middle: smaller
  // leaves and a small head that starts to open.
  for (const { center, radius, kind } of headsOf()) {
    if (kind === "young") {
      paintPlantLeaves(low, random, center, Math.floor(between(random, 3, 5)), radius * 0.3, 120);
      paintBud(high, random, center, radius);
    } else {
      paintPlantLeaves(low, random, center, Math.floor(between(random, 3, 6)), radius * 0.3, 190);
      paintHead(high, random, center, radius, kind === "old" ? OLD : BLOOM);
    }
  }

  // The shade of the leaves goes under them. The shade of the heads also falls on the leaves.
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 2), { x: 8, y: 11 }, 0.5);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 3), { x: 16, y: 22 }, 0.55);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);
  return { canvas: low.canvas, tile };
}

/**
 * The near layer: thick stalks with large leaves that lean into the picture from the left and the right edge.
 * They are dark and a little out of focus, because they are nearer to the camera than the heads.
 */
function paintStalks(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const groups = 6;
  for (let group = 0; group < groups; group++) {
    const right = group % 2 === 1;
    const base = {
      x: right ? WIDTH + between(random, 90, 170) : -between(random, 90, 170),
      y: ((group + between(random, 0.2, 0.8)) * tile) / groups,
    };
    // A stalk leans up or down along the edge more than into the field: it does not hide the heads for long.
    const lean = (right ? Math.PI : 0) + between(random, 0.4, 1) * (random() < 0.5 ? -1 : 1);
    const length = between(random, 200, 320);
    const green = { hue: between(random, 72, 98), light: between(random, 11, 15) };
    const shifts = wrapShifts(base.y, 760, tile);
    const stalk = blade(base, lean, length, 40, 24, 0);
    for (const shift of shifts) {
      fill(context, hsl(green.hue + 6, 34, green.light - 3), () => {
        traceBlade(context, stalk, shift);
      });
    }
    for (const part of [0.55, 0.95]) {
      const angle = lean + between(random, -0.9, 0.9);
      const from = away(base, lean, length * part);
      paintLeaf(sheet, random, from, angle, between(random, 170, 250), green, shifts);
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 30, y: 42 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/**
 * Leaves very near to the camera, far out of focus: large dark shapes at the left and the right edge.
 * They pass fast, which gives the picture depth.
 */
function paintFieldBlur(random: () => number): Painting {
  const tile = 4000;
  const sheet = createSheet(256, 512, tile);
  const { context } = sheet;
  const leaves = 5;
  for (let index = 0; index < leaves; index++) {
    const right = index % 2 === 1;
    const base = {
      x: right ? WIDTH + 250 : -250,
      y: ((index + between(random, 0.25, 0.75)) * tile) / leaves,
    };
    const length = between(random, 560, 760);
    const angle = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
    const outline = heartLeaf(random, base, angle, length, length * 0.8, 0, 30);
    fill(context, hsl(50, 50, 5, 0.62), () => {
      for (const shift of wrapShifts(base.y, length, tile)) {
        traceLine(context, outline, shift, true);
      }
    });
  }
  return { canvas: soften(sheet, 4), tile };
}

/**
 * The sunflower field: the earth with the ants in a furrow, the heads of the sunflowers, the stalks at the edges and
 * blurred leaves. The earth is far below the heads of the tall plants: it moves slower than the lawn. All that stands
 * on the earth (the seedlings, the nest) is in the layer of the earth. Else it slides over the earth and seems to
 * float.
 */
export const SUNFLOWER_ART: SceneArt = {
  ground: { paint: paintEarth, speed: 26 },
  plants: { paint: paintHeads, speed: PLANTS_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintStalks,
  blur: paintFieldBlur,
  haze: new Color(0.07, 0.035, 0.008),
  lights: DAY_LIGHTS,
  dust: DAY_DUST,
};

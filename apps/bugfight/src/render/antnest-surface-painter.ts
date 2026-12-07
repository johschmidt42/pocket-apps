import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { DAY_LIGHTS } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  fillStrokes,
  glow,
  paintBlurLeaves,
  paintLump,
  paintNestHole,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceBlob,
  traceLeaf,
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
  blob,
  FULL,
  hsl,
  leaf,
  pick,
  type Point,
  type Tone,
  toneColor,
  wrapShifts,
} from "./paint-shapes.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { placeWorkers, smoothPath, trailAlong, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the ground over the ant nest: the form "entrance" of chapter 1. The user's wish (2026-12-07): an ant
 * location must not look as the forest, and its middle may be full, as the garden is. The camera looks down on dry,
 * sandy earth in the sun. The nest is under it: small crater mounds of crumbs at its entrances, and one large mound of
 * crumbs with several holes. Ants walk on trails from hole to hole. Tufts of dry grass, fallen dry leaves, twigs and
 * stones lie all over the ground, also in the middle. At the edges, tall blades of grass lean into the picture. The
 * light is the sun of the day.
 */

/** The length of one tile of the ground, in field units. */
const TILE = 1600;

/** The colors of the dry earth: a sandy, light gray brown. No tone is pink or golden. */
const SOIL_TONES: Tone[] = [
  { hue: 34, saturation: 20, lightness: 33 },
  { hue: 30, saturation: 18, lightness: 30 },
  { hue: 38, saturation: 16, lightness: 35 },
  { hue: 28, saturation: 20, lightness: 28 },
  { hue: 40, saturation: 14, lightness: 32 },
];
const SOIL: Tone = { hue: 34, saturation: 19, lightness: 32 };
/** The crumbs that the ants carry out of the nest: a little lighter and warmer than the earth. */
const CRUMB: Tone = { hue: 32, saturation: 24, lightness: 40 };
/** Dry leaves: brown, ochre and a dull red brown. */
const LEAF_TONES: Tone[] = [
  { hue: 28, saturation: 40, lightness: 30 },
  { hue: 36, saturation: 38, lightness: 36 },
  { hue: 20, saturation: 36, lightness: 26 },
  { hue: 42, saturation: 30, lightness: 40 },
];
/** Dry grass: a dull olive, with straw at some tips. */
const GRASS: Tone = { hue: 66, saturation: 24, lightness: 30 };
const STONE_TONES: Tone[] = [
  { hue: 30, saturation: 6, lightness: 46 },
  { hue: 210, saturation: 5, lightness: 42 },
  { hue: 26, saturation: 10, lightness: 38 },
];
const TWIG: Tone = { hue: 24, saturation: 26, lightness: 24 };
/** The color of all shade: a very dark brown. */
const SHADE = hsl(26, 40, 5);

/** A hole of the nest: a small crater of crumbs, or a hole on the large mound. */
type Hole = { center: Point; radius: number };

/** The large mound of crumbs: its middle, its radius and its holes. */
type Mound = { center: Point; radius: number; holes: Hole[] };

/** The plan of the ground: the large mound and the small craters. The ground, the things and the workers share it. */
type SurfacePlan = { mound: Mound; craters: Hole[] };

const PLAN_SEED = 7351;
const TRAIL_SEED = 7352;

/**
 * The plan: one large mound in the middle third of the field, and small craters all over the ground. No crater touches
 * the mound or another crater. They stay away from the seam of the tile: the trails do not cross it.
 */
function planOf(): SurfacePlan {
  const random = cosmeticRandom(PLAN_SEED);
  const center = { x: between(random, WIDTH * 0.38, WIDTH * 0.62), y: TILE * 0.42 };
  const radius = 130;
  const holes = [0.2, 1.9, 3.6, 5.1].map((angle) => ({
    center: away(center, angle + between(random, -0.3, 0.3), radius * between(random, 0.35, 0.6)),
    radius: between(random, 11, 15),
  }));
  const craters: Hole[] = [];
  for (let tries = 0; tries < 400 && craters.length < 9; tries++) {
    const one = {
      center: { x: between(random, 140, WIDTH - 140), y: between(random, 140, TILE - 140) },
      radius: between(random, 24, 40),
    };
    const free =
      Math.hypot(one.center.x - center.x, one.center.y - center.y) > radius + one.radius + 120 &&
      craters.every(
        (other) =>
          Math.hypot(one.center.x - other.center.x, one.center.y - other.center.y) >
          one.radius + other.radius + 220,
      );
    if (free) craters.push(one);
  }
  return { mound: { center, radius, holes }, craters };
}

/** All holes of the nest: the holes on the mound and the craters. */
function holesOf(plan: SurfacePlan): Hole[] {
  return [...plan.mound.holes, ...plan.craters];
}

/**
 * The trails of the ants: from each hole to the nearest other hole that is not on the same mound, on a path that bends
 * a little. Each pair has one trail.
 */
function trailsOf(): Trail[] {
  const random = cosmeticRandom(TRAIL_SEED);
  const plan = planOf();
  const holes = holesOf(plan);
  const onMound = (hole: Hole) => plan.mound.holes.includes(hole);
  const pairs: [Hole, Hole][] = [];
  for (const hole of holes) {
    const others = holes
      .filter((other) => other !== hole)
      .filter((other) => !(onMound(hole) && onMound(other)))
      .sort(
        (one, two) =>
          Math.hypot(one.center.x - hole.center.x, one.center.y - hole.center.y) -
          Math.hypot(two.center.x - hole.center.x, two.center.y - hole.center.y),
      );
    const nearest = others[0];
    if (nearest === undefined) continue;
    const known = pairs.some(
      ([one, two]) => (one === hole && two === nearest) || (one === nearest && two === hole),
    );
    if (!known) pairs.push([hole, nearest]);
  }
  return pairs.map(([from, to]) => {
    const start = from.center;
    const end = to.center;
    const middle = away(
      { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
      Math.atan2(end.y - start.y, end.x - start.x) + Math.PI / 2,
      between(random, -60, 60),
    );
    return trailAlong(smoothPath([start, middle, end], 14), {
      gap: 6,
      ends: "holes",
      speed: between(random, 14, 19),
      opacity: 1,
      spacing: { least: 9, most: 22 },
      carriers: 0.3,
      load: "grain",
      carried: "out",
      walker: "ant",
      gait: null,
    });
  });
}

function workersOf(): Workers {
  const trails = trailsOf();
  return { tile: TILE, trails, workers: placeWorkers(cosmeticRandom(TRAIL_SEED + 1), trails) };
}

/**
 * The far layer: the dry earth. Large soft areas of its colors, darker damp patches and lighter dry ones, the strokes
 * of the sand, small cracks, the worn paths of the ants, and soft spots of sun and shade.
 */
function paintGround(random: () => number): Painting {
  const tile = TILE;
  const under = createSheet(256, 256, tile);
  under.context.fillStyle = toneColor(SOIL, 0);
  under.context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < 70; index++) {
    const center = { x: between(random, -100, WIDTH + 100), y: random() * tile };
    const radius = between(random, 90, 240);
    const tone = pick(random, SOIL_TONES, SOIL);
    const shape = blob(random, center, radius, 0.3, 7, between(random, 0.6, 1), random() * FULL);
    fill(under.context, toneColor(tone, between(random, -2, 2), 0.5), () => {
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(under.context, shape, shift);
    });
  }
  const sheet = createSheet(1024, 1024, tile);
  const { context } = sheet;
  context.drawImage(soften(under, 3), 0, 0, WIDTH, tile);

  // The grains of the sand: short strokes in all directions, dark first and light on top.
  const tones = 6;
  const strokes: Stroke[][] = Array.from({ length: tones }, () => []);
  for (let index = 0; index < 3800; index++) {
    strokes[Math.floor(random() * tones)]?.push({
      center: { x: random() * WIDTH, y: random() * tile },
      length: between(random, 4, 12),
      width: between(random, 2.5, 5),
      angle: random() * FULL,
    });
  }
  strokes.forEach((list, tone) => {
    const light = tone / (tones - 1);
    fillStrokes(sheet, list, hsl(30 + 8 * light, 14 + 6 * light, 24 + 16 * light, 0.4));
  });

  // Small cracks of the dry earth.
  for (let index = 0; index < 26; index++) {
    const start = { x: random() * WIDTH, y: random() * tile };
    const points = [start];
    let angle = random() * FULL;
    for (let step = 0; step < 5; step++) {
      angle += between(random, -0.7, 0.7);
      points.push(away(points[points.length - 1] ?? start, angle, between(random, 8, 20)));
    }
    for (const shift of wrapShifts(start.y, 110, tile)) {
      stroke(context, hsl(26, 26, 14, 0.45), 1.4, () => {
        points.forEach((point, at) => {
          if (at === 0) context.moveTo(point.x, point.y + shift);
          else context.lineTo(point.x, point.y + shift);
        });
      });
    }
  }

  // The worn paths of the ants: the earth on them is packed and a little darker.
  for (const trail of trailsOf()) {
    stroke(context, hsl(28, 20, 22, 0.2), 14, () => {
      trail.loop.forEach((point, at) => {
        if (at === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
    });
  }

  // Soft spots: shade of grass and of things that the picture does not show, and warm sun.
  const light = createSheet(256, 256, tile);
  fill(light.context, hsl(26, 30, 8, 0.25), () => {
    for (let index = 0; index < 8; index++) {
      const right = index % 2 === 1;
      const center = {
        x: right ? WIDTH + between(random, 20, 100) : -between(random, 20, 100),
        y: random() * tile,
      };
      const radius = between(random, 140, 220);
      const shape = blob(random, center, radius, 0.3, 8, between(random, 0.6, 1), random() * FULL);
      for (const shift of wrapShifts(center.y, radius * 1.4, tile))
        traceBlob(light.context, shape, shift);
    }
  });
  fill(light.context, hsl(42, 40, 70, 0.08), () => {
    for (let index = 0; index < 5; index++) {
      const center = { x: between(random, 200, WIDTH - 200), y: ((index + random()) * tile) / 5 };
      const radius = between(random, 140, 220);
      const shape = blob(random, center, radius, 0.25, 7, between(random, 0.55, 0.8), 0.7);
      for (const shift of wrapShifts(center.y, radius * 1.3, tile))
        traceBlob(light.context, shape, shift);
    }
  });
  context.drawImage(soften(light, 6), 0, 0, WIDTH, tile);
  return { canvas: softGround(sheet, 0.7, toneColor(SOIL, 0)), tile };
}

/**
 * The large mound: a low dome of crumbs, lit at its top left and in shade at its bottom right, with crumbs all over it
 * and its holes. It has no hard edge: its foot thins out into the earth.
 */
function paintMound(sheet: Sheet, random: () => number, mound: Mound): void {
  const { context } = sheet;
  const { center, radius } = mound;
  fill(
    context,
    glow(context, { x: center.x + radius * 0.2, y: center.y + radius * 0.25 }, 0, radius * 1.3, [
      hsl(26, 30, 8, 0.35),
      hsl(26, 30, 8, 0.15),
      hsl(26, 30, 8, 0),
    ]),
    () => {
      traceOval(
        context,
        { x: center.x + radius * 0.2, y: center.y + radius * 0.25 },
        radius * 1.3,
        radius * 1.2,
        0,
        0,
      );
    },
  );
  fill(
    context,
    glow(context, { x: center.x - radius * 0.3, y: center.y - radius * 0.35 }, 0, radius * 1.25, [
      toneColor(CRUMB, 8),
      toneColor(CRUMB, 0),
      toneColor(CRUMB, -10, 0.9),
      toneColor(SOIL, -4, 0),
    ]),
    () => {
      traceOval(context, center, radius * 1.12, radius * 1.05, 0, 0);
    },
  );
  // The crumbs: lighter where the light falls on the dome, darker on its far side.
  type Crumb = { at: Point; size: number; lit: number };
  const crumbs: Crumb[] = Array.from({ length: 1400 }, () => {
    const at = away(center, random() * FULL, radius * 1.08 * Math.sqrt(random()));
    const facing = (center.x - at.x + (center.y - at.y)) / (radius * 1.4);
    return { at, size: between(random, 1.2, 3), lit: facing + between(random, -0.4, 0.4) };
  });
  fill(context, hsl(26, 30, 6, 0.45), () => {
    for (const { at, size } of crumbs)
      traceOval(context, { x: at.x + size * 0.5, y: at.y + size * 0.6 }, size, size * 0.85, 0, 0);
  });
  for (const [low, high, lighter] of [
    [-9, -0.3, -10],
    [-0.3, 0.3, 0],
    [0.3, 9, 12],
  ] as const) {
    fill(context, toneColor(CRUMB, lighter), () => {
      for (const crumb of crumbs) {
        if (crumb.lit >= low && crumb.lit < high)
          traceOval(context, crumb.at, crumb.size, crumb.size * 0.85, 0, 0);
      }
    });
  }
  for (const hole of mound.holes) {
    context.save();
    context.translate(hole.center.x, hole.center.y);
    paintNestHole(context, random, hole.radius, CRUMB);
    context.restore();
  }
}

/** A dry leaf that lies on the earth: brown or ochre, with its midrib and a lit rim, a little curled. */
function paintDryLeaf(context: CanvasRenderingContext2D, random: () => number): void {
  const tone = pick(random, LEAF_TONES, LEAF_TONES[0] ?? SOIL);
  const length = between(random, 34, 64);
  const shape = leaf(
    { x: -length / 2, y: 0 },
    0,
    length,
    length * between(random, 0.28, 0.4),
    between(random, -7, 7),
  );
  fill(context, toneColor(tone, 0), () => {
    traceLeaf(context, shape, 0);
  });
  // The curled side is darker.
  fill(context, toneColor(tone, -8, 0.5), () => {
    context.moveTo(shape.base.x, shape.base.y);
    context.quadraticCurveTo(shape.innerFar.x, shape.innerFar.y, shape.tip.x, shape.tip.y);
    context.quadraticCurveTo(0, 0, shape.base.x, shape.base.y);
  });
  stroke(context, toneColor(tone, -10, 0.8), 1.3, () => {
    context.moveTo(-length / 2 - 6, 0);
    context.quadraticCurveTo(0, shape.tip.y * 0.3, shape.tip.x, shape.tip.y);
  });
  stroke(context, toneColor(tone, 12, 0.45), 1.4, () => {
    traceLeaf(context, shape, 0);
  });
}

/** A twig: a thin, bent stick of dry bark with a side twig, lit along its top left side. */
function paintTwig(context: CanvasRenderingContext2D, random: () => number): void {
  const length = between(random, 60, 120);
  const points = smoothPath(
    [
      { x: -length / 2, y: 0 },
      { x: 0, y: between(random, -8, 8) },
      { x: length / 2, y: between(random, -6, 6) },
    ],
    8,
  );
  const side = points[Math.floor(points.length * between(random, 0.3, 0.7))] ?? { x: 0, y: 0 };
  const sideTip = away(side, between(random, -2.2, -0.9), between(random, 14, 26));
  const width = between(random, 3, 5);
  for (const [color, grow, by] of [
    [hsl(26, 30, 6, 0.4), 1.2, 2],
    [toneColor(TWIG, 0), 1, 0],
    [toneColor(TWIG, 14, 0.7), 0.35, -0.8],
  ] as const) {
    stroke(context, color, width * grow, () => {
      points.forEach((point, at) => {
        if (at === 0) context.moveTo(point.x + by, point.y + by);
        else context.lineTo(point.x + by, point.y + by);
      });
      context.moveTo(side.x + by, side.y + by);
      context.lineTo(sideTip.x + by, sideTip.y + by);
    });
  }
}

/** A stone: a small lump with volume. */
function paintStone(context: CanvasRenderingContext2D, random: () => number): void {
  const size = between(random, 6, 16);
  const shape = blob(
    random,
    { x: 0, y: 0 },
    size,
    0.2,
    9,
    between(random, 0.65, 0.95),
    random() * FULL,
  );
  paintLump(context, shape, size, pick(random, STONE_TONES, SOIL), 0.8);
}

/** A place on the ground away from the mound and the craters, for a thing of the size `reach`. */
function freePlace(random: () => number, plan: SurfacePlan, reach: number): Point {
  const holes = [{ center: plan.mound.center, radius: plan.mound.radius }, ...plan.craters];
  for (let tries = 0; tries < 30; tries++) {
    const place = { x: between(random, 40, WIDTH - 40), y: random() * TILE };
    if (
      holes.every(
        (hole) =>
          Math.hypot(place.x - hole.center.x, place.y - hole.center.y) > hole.radius + reach + 20,
      )
    ) {
      return place;
    }
  }
  return { x: between(random, 40, 160), y: random() * TILE };
}

/**
 * The middle layer: what lies and grows on the earth. The mound and the craters, dry leaves, twigs, stones, tufts of
 * dry grass, and seeds. All of it lies on the ground: it moves with it, and its shade is short and touches it.
 */
function paintThings(random: () => number): Painting {
  const tile = TILE;
  const plan = planOf();
  const low = createSheet(2048, 2048, tile);
  const high = createSheet(2048, 2048, tile);
  paintMound(low, random, plan.mound);
  for (const crater of plan.craters) {
    drawTurned(low, random, crater.center, 0, crater.radius * 1.4, (context, own) => {
      paintNestHole(context, own, crater.radius, CRUMB);
    });
  }
  for (let index = 0; index < 34; index++) {
    drawTurned(low, random, freePlace(random, plan, 30), random() * FULL, 70, paintDryLeaf);
  }
  for (let index = 0; index < 12; index++) {
    drawTurned(high, random, freePlace(random, plan, 50), random() * FULL, 80, paintTwig);
  }
  for (let index = 0; index < 30; index++) {
    drawTurned(high, random, freePlace(random, plan, 14), 0, 24, paintStone);
  }
  for (let index = 0; index < 40; index++) {
    // Most tufts grow near the edges, some in the middle.
    const place = freePlace(random, plan, 30);
    const edge = random() < 0.6;
    const x = edge
      ? place.x < WIDTH / 2
        ? between(random, 20, 340)
        : between(random, WIDTH - 340, WIDTH - 20)
      : place.x;
    drawTurned(high, random, { x, y: place.y }, 0, 50, (context, own) => {
      paintGrassTuft(context, own, GRASS, between(own, 0.2, 1));
    });
  }
  low.context.globalCompositeOperation = "destination-over";
  drawMoved(low, shadeOf(low, SHADE, 512, 1.2), { x: 3, y: 4 }, 0.55);
  low.context.globalCompositeOperation = "source-over";
  drawMoved(low, shadeOf(high, SHADE, 512, 1.5), { x: 4, y: 5 }, 0.6);
  drawMoved(low, high.canvas, { x: 0, y: 0 }, 1);
  return { canvas: low.canvas, tile };
}

/** The near layer: tall blades of dry grass that lean into the picture from the left and the right edge. */
function paintNear(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const groups = 10;
  for (let group = 0; group < groups; group++) {
    const right = group % 2 === 1;
    const base = {
      x: right ? WIDTH + between(random, 10, 70) : -between(random, 10, 70),
      y: ((group + between(random, 0.2, 0.8)) * tile) / groups,
    };
    const toward = right ? Math.PI : 0;
    const count = Math.floor(between(random, 5, 9));
    const blades = Array.from({ length: count }, () => {
      const length = between(random, 220, 420);
      return blade(
        base,
        toward + between(random, -1, 1),
        length,
        between(random, 16, 26),
        between(random, 10, 16),
        between(random, -0.14, 0.14) * length,
      );
    });
    const hue = between(random, 56, 74);
    const colors = [hsl(hue, 26, 12), hsl(hue, 24, 18), hsl(hue - 6, 26, 24)];
    for (const shift of wrapShifts(base.y, 440, tile)) {
      fill(context, glow(context, base, shift, 420, colors), () => {
        for (const one of blades) traceBlade(context, one, shift);
      });
    }
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 18, y: 24 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.4), tile };
}

/** The speed of the ground and of the things on it, in field units per second. */
const GROUND_SPEED = 30;

/** The ground over the ant nest: the form "entrance" of chapter 1 (see `NEST_ARTS` in `antnest-painter.ts`). */
export const SURFACE_ART: SceneArt = {
  ground: { paint: paintGround, speed: GROUND_SPEED },
  plants: { paint: paintThings, speed: GROUND_SPEED },
  workers: workersOf,
  fliers: null,
  near: paintNear,
  blur: (random) => paintBlurLeaves(random, hsl(58, 24, 10)),
  haze: new Color(0.05, 0.04, 0.022),
  lights: DAY_LIGHTS,
  dust: DAY_DUST,
};

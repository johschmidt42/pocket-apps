import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintDung } from "./dung-painter.ts";
import { dungPlace, type Dung } from "./dung-shapes.ts";
import { dungFlies, FOOD_FLY_PLAN, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import { DAY_LIGHTS } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  fillStrokes,
  paintBlurLeaves,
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
  between,
  clearOf,
  lineSpots,
  blade,
  blob,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
} from "./paint-shapes.ts";
import {
  bandStarts,
  BLANKETS,
  blanketOutline,
  crumbsAround,
  FOOD_TONES,
  foldLight,
  LAWN_TONES,
  NEST_HOLES,
  PICNIC_TILE,
  picnicTrails,
  isFood,
  onBlanket,
  placeThings,
  THING_REACH,
  toTile,
  type Blanket,
  type Dot,
  type Thing,
  type ThingKind,
} from "./picnic-shapes.ts";
import { paintThing } from "./picnic-things.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { placeWorkers, type Workers } from "./workers.ts";

/**
 * The painter of the picnic: the camera looks down on a meadow in a park with four picnic blankets of four colors,
 * and lawn between them. On the blankets are the things of a picnic (see `picnic-things.ts`): baskets, plates with
 * sandwiches, cake and grapes, food boxes, knocked-over cups with their puddles, beer bottles, napkins, apples, forks
 * and knives, and crumbs. A crate of beer and other things lie on the lawn. Small ants come out of three holes in the
 * lawn, walk to the food and carry crumbs back. Near the camera are blades of grass. It paints each layer one time
 * into a 2D canvas, with the brushes of `paint-canvas.ts`.
 * The blankets are calm and darker than the figures. Nothing is pink (the enemy shots) and nothing is golden (the
 * pollen).
 */

/** The color of all shade: a very dark green. */
const SHADE = hsl(130, 30, 4);
/** The ground and the things on it repeat after this length. */
const TILE = PICNIC_TILE;
/** The speed of the lawn, the blankets and the things on them, in field units per second. */
const FLOOR_SPEED = 30;
/** The width of the hem along each edge of a blanket. */
const HEM = 20;

/**
 * The places of the things. The things layer and the trails of the ants need the same places: they get them from the
 * same seed. The seed changes only the picture.
 */
const PLAN_SEED = 7331;
const TRAIL_SEED = 7433;
const DUNG_SEED = 7451;
const FLIER_SEED = 7457;

function thingsOf(): Thing[] {
  return placeThings(cosmeticRandom(PLAN_SEED), TILE);
}

/**
 * A small heap of pellets of a rabbit on the lawn: at a side of the field, far from the blankets, and away from the
 * things on the lawn and the trails of the ants. The things and the fliers need the same place: it comes from its own
 * seed.
 */
function dungOf(): Dung | null {
  const things = thingsOf();
  const trails = picnicTrails(cosmeticRandom(TRAIL_SEED), things, TILE);
  const keep = [
    ...things.map((thing) => ({ center: thing.center, radius: THING_REACH[thing.kind] })),
    ...lineSpots(
      trails.map((trail) => trail.loop),
      20,
    ),
  ];
  const center = dungPlace(
    cosmeticRandom(DUNG_SEED),
    TILE,
    (place) =>
      BLANKETS.every((blanket) => !onBlanket(blanket, place, 160)) &&
      clearOf(place, 160, keep, TILE),
  );
  return center === null ? null : { kind: "pellets", center, angle: 0 };
}

/**
 * The house flies of the picnic: three flies that land on the food at the sides of the blankets and fly on (few, small
 * and dull gray), and three flies on the heap of pellets on the lawn. A fly that sits on the food moves with the
 * blanket.
 */
function fliersOf(): Fliers {
  const random = cosmeticRandom(FLIER_SEED);
  const foods = thingsOf()
    .filter((thing) => isFood(thing.kind))
    .map((thing) => ({ center: thing.center, radius: THING_REACH[thing.kind] }));
  // The homes are near the food at the sides of the blankets: a cake and an apple, grapes and a box, a sandwich.
  const routes = [
    { x: 380, y: 2000 },
    { x: 1190, y: 2980 },
    { x: 1250, y: 420 },
  ]
    .map((home) => flowerRoute(random, foods, home, 380, TILE))
    .filter((route) => route.length >= 2);
  const dung = dungOf();
  return {
    speed: FLOOR_SPEED,
    tile: TILE,
    light: { kind: "sun" },
    lift: 0.12,
    fliers: [
      ...stopFliers(random, "house-fly", FOOD_FLY_PLAN, routes),
      ...(dung === null ? [] : dungFlies(random, dung, 3)),
    ],
  };
}

/** The ants that walk from the holes in the lawn to the food and back. */
function workersOf(): Workers {
  const trails = picnicTrails(cosmeticRandom(TRAIL_SEED), thingsOf(), TILE);
  return { tile: TILE, trails, workers: placeWorkers(cosmeticRandom(TRAIL_SEED + 1), trails) };
}

/** Short strokes of grass all over the tile. */
function grassStrokes(random: () => number, count: number): Stroke[] {
  return Array.from({ length: count }, () => ({
    center: { x: random() * WIDTH, y: random() * TILE },
    length: between(random, 10, 22),
    width: between(random, 2, 3.5),
    angle: -Math.PI / 2 + between(random, -0.6, 0.6),
  }));
}

/** Paints the hole of an ant nest in the lawn: a low mound of loose earth, and the dark hole in its middle. */
function paintNestHole(sheet: Sheet, random: () => number, hole: Point): void {
  const { context } = sheet;
  fill(context, hsl(30, 20, 22, 0.9), () => {
    traceBlob(context, blob(random, hole, 30, 0.3, 10), 0);
  });
  fill(context, hsl(32, 18, 30, 0.8), () => {
    for (let grain = 0; grain < 40; grain++) {
      const place = { x: hole.x + between(random, -24, 24), y: hole.y + between(random, -24, 24) };
      traceOval(context, place, between(random, 1, 2.2), between(random, 0.8, 1.8), random(), 0);
    }
  });
  fill(context, hsl(24, 30, 5), () => {
    traceOval(context, hole, 8, 6, random(), 0);
  });
}

/**
 * Paints a blanket on the lawn, in its own coordinates: its shade on the grass, its pattern of stripes that cross, a
 * fine weave, long soft folds, the hem with a light seam, and the fringe at the two short ends of a wool blanket.
 */
function paintBlanket(sheet: Sheet, random: () => number, blanket: Blanket): void {
  const { context } = sheet;
  const { plaid, across, along, phase } = blanket;
  const outline = blanketOutline(blanket);
  const halfX = across / 2 + 20;
  const halfY = along / 2 + 20;
  context.save();
  context.translate(blanket.center.x, blanket.center.y);
  context.rotate(blanket.angle);
  // The thin shade of the cloth on the lawn.
  fill(context, hsl(130, 30, 4, 0.45), () => {
    traceLine(
      context,
      outline.map((point) => ({ x: point.x + 3, y: point.y + 4 })),
      0,
      true,
    );
  });
  if (plaid.fringe) {
    // The fringe: short threads that lie out on the grass at the two short ends.
    stroke(context, toneColor(plaid.base, 6, 0.8), 1.5, () => {
      for (const point of outline) {
        if (Math.abs(point.y) < along / 2 - 12 || Math.abs(point.x) > across / 2 - 10) continue;
        for (let thread = 0; thread < 4; thread++) {
          const x = point.x + thread * 4;
          context.moveTo(x, point.y);
          context.lineTo(
            x + between(random, -2, 2),
            point.y + Math.sign(point.y) * between(random, 8, 15),
          );
        }
      }
    });
  }
  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  context.fillStyle = toneColor(plaid.base, 0);
  context.fillRect(-halfX, -halfY, halfX * 2, halfY * 2);
  // The stripes along the blanket, and across it on a checked blanket. Where two stripes cross, the color is darker.
  for (const band of plaid.bands) {
    context.fillStyle = toneColor(band.tone, 0, band.alpha);
    for (const x of bandStarts(plaid, band, -halfX, halfX)) {
      context.fillRect(x, -halfY, band.width, halfY * 2);
    }
    if (!plaid.crossed) continue;
    for (const y of bandStarts(plaid, band, -halfY, halfY)) {
      context.fillRect(-halfX, y, halfX * 2, band.width);
    }
  }
  // The weave: fine light and dark threads.
  const threads = (color: string, size: number) => {
    fill(context, color, () => {
      for (let index = 0; index < 1500; index++) {
        const place = { x: between(random, -halfX, halfX), y: between(random, -halfY, halfY) };
        const length = between(random, size, size * 2);
        const turned = random() < 0.5;
        traceOval(context, place, turned ? 0.7 : length / 2, turned ? length / 2 : 0.7, 0, 0);
      }
    });
  };
  threads(hsl(40, 20, 70, 0.08), 5);
  threads(hsl(220, 40, 6, 0.12), 4);
  // The folds: soft bands of light and shade across the blanket.
  const step = 8;
  for (let y = -halfY; y < halfY; y += step) {
    const light = foldLight(y + step / 2, phase);
    context.fillStyle = light > 0 ? hsl(44, 40, 82, 0.07 * light) : hsl(222, 40, 5, -0.16 * light);
    context.fillRect(-halfX, y, halfX * 2, step);
  }
  // The hem: a wide line on the outline. The clip shows only its inner half. Then a thin light seam in it.
  const traceOutline = () => {
    traceLine(context, outline, 0, true);
  };
  stroke(context, toneColor(plaid.hem, 0), HEM * 2, traceOutline);
  stroke(context, toneColor(plaid.base, 8, 0.45), (HEM - 5) * 2, traceOutline);
  stroke(context, toneColor(plaid.hem, 0), (HEM - 6.6) * 2, traceOutline);
  context.restore();
  context.restore();
}

/** The far layer: the lawn with the holes of three ant nests, and the four blankets on it. */
function paintGround(random: () => number): Painting {
  const sheet = createSheet(1024, 3072, TILE);
  const { context } = sheet;
  const lawn = pick(random, LAWN_TONES, { hue: 104, saturation: 34, lightness: 20 });
  context.fillStyle = toneColor(lawn, 0);
  context.fillRect(0, 0, WIDTH, TILE);
  LAWN_TONES.forEach((tone, index) => {
    fillStrokes(sheet, grassStrokes(random, 3600), toneColor(tone, index * 2 - 2, 0.9));
  });
  for (const hole of NEST_HOLES) paintNestHole(sheet, random, hole);
  for (const blanket of BLANKETS) paintBlanket(sheet, random, blanket);
  return { canvas: softGround(sheet, 0.6, toneColor(lawn, 0)), tile: TILE };
}

/**
 * The middle layer: the things of the picnic all over the blankets and some on the lawn, and crumbs. It is the sharp
 * layer. Each thing casts a short shade that touches it: the things lie on the blankets.
 */
function paintThings(random: () => number): Painting {
  const sheet = createSheet(2048, 6144, TILE);
  const crumbs: Dot[] = [];
  const counts = new Map<ThingKind, number>();
  for (const { kind, center, angle } of thingsOf()) {
    const nth = counts.get(kind) ?? 0;
    counts.set(kind, nth + 1);
    drawTurned(sheet, random, center, angle, THING_REACH[kind] + 10, (context, own) => {
      paintThing(context, own, kind, nth);
    });
    // The bread and the cake leave crumbs around their plates.
    if (kind === "sandwich" || kind === "cake")
      crumbs.push(...crumbsAround(random, center, 66, 120, 10));
  }
  // Some crumbs fell farther, all over the blankets.
  for (const blanket of BLANKETS) {
    for (let index = 0; index < 50; index++) {
      const local = {
        x: between(random, -0.45, 0.45) * blanket.across,
        y: between(random, -0.45, 0.45) * blanket.along,
      };
      crumbs.push({ center: toTile(blanket, local), radius: between(random, 1.5, 3.2) });
    }
  }
  const { context, tile } = sheet;
  fill(context, toneColor(FOOD_TONES.crumb, 0, 0.9), () => {
    for (const one of crumbs) {
      const y = (one.center.y + tile) % tile;
      for (const shift of wrapShifts(y, one.radius, tile)) {
        traceOval(context, { x: one.center.x, y }, one.radius, one.radius * 0.8, random(), shift);
      }
    }
  });
  const dung = dungOf();
  if (dung !== null) paintDung(sheet, random, dung);
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 512, 1.5), { x: 4, y: 5 }, 0.55);
  context.globalCompositeOperation = "source-over";
  return { canvas: sheet.canvas, tile };
}

/** Blades of grass at the left and the right edge of the field: long, dark and a little out of focus. */
function paintGrass(sheet: Sheet, random: () => number, count: number): void {
  const { context, tile } = sheet;
  for (let index = 0; index < count; index++) {
    const right = random() < 0.5;
    const base = { x: right ? WIDTH + 20 : -20, y: random() * tile };
    const length = between(random, 120, 220);
    const angle = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
    const shape = blade(base, angle, length, 9, 7, between(random, -30, 30));
    fill(context, hsl(between(random, 100, 130), 34, between(random, 9, 15)), () => {
      for (const shift of wrapShifts(base.y, length, tile)) traceBlade(context, shape, shift);
    });
  }
}

/**
 * The near layer: long blades of grass at the edges of the field, near to the camera. They are dark and a little out
 * of focus. The basket and the beer lie on the blankets, in the sharp layer: high up near the camera, a basket did not
 * show as a basket.
 */
function paintNear(random: () => number): Painting {
  const tile = 3200;
  const sheet = createSheet(512, 1024, tile);
  paintGrass(sheet, random, 46);
  const { context } = sheet;
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, SHADE, 256, 3), { x: 26, y: 36 }, 0.45);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, 1.2), tile };
}

/** The nearest layer: large leaves of the lawn very near to the camera, far out of focus. */
function paintBlur(random: () => number): Painting {
  return paintBlurLeaves(random, hsl(130, 40, 6, 0.6));
}

/**
 * The picnic: the lawn with the four blankets, the things of the picnic on them, the ants that walk to the food, the
 * grass near the camera, and large blurred leaves. The blankets lie on the lawn: they move
 * at the speed of the lawn of the garden. The things lie on the blankets: they move with them, at the same speed.
 * Else they slide over the cloth and seem to float.
 */
export const PICNIC_ART: SceneArt = {
  ground: { paint: paintGround, speed: FLOOR_SPEED },
  plants: { paint: paintThings, speed: FLOOR_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: paintNear,
  blur: paintBlur,
  haze: new Color(0.03, 0.08, 0.05),
  lights: DAY_LIGHTS,
  dust: DAY_DUST,
};

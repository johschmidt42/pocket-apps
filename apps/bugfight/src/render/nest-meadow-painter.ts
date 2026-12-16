import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, BUMBLEBEE_PLAN, flowerRoute, stopFliers, type Fliers } from "./fliers.ts";
import {
  anywhere,
  castShade,
  floorSheet,
  paintPools,
  paintStrokes,
  scatter,
  thingsSheet,
} from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  paintBlurLeaves,
  paintNestHole,
  soften,
  softGround,
  stroke,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  clearOf,
  hsl,
  tileDistance,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import {
  paintClover,
  paintDaisy,
  paintDandelionClock,
  paintDandelionLeaves,
} from "./picnic-flowers.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import {
  type Context,
  GRAIN_TONES,
  NEST_ANTS,
  NEST_CLOVER,
  NEST_FORM_SPEED,
  NEST_TILE,
  paintCracks,
  paintNearGrass,
  paintStone,
  paintWornTrails,
  SAND,
  SHADE,
} from "./nest-form-kit.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "meadow" of the ant nest: the warm meadow over the nest at noon, the place of the nuptial
 * flight. Short grass and clover cover most of the ground. In it lie bare patches of sand, and in each patch are some
 * small holes of the nest. Short busy trails of workers run out of the holes and from hole to hole. Daisies, rosettes of
 * dandelion leaves and some long stalks of grass that lie flat on the ground grow around. Butterflies and bumblebees
 * fly over it.
 */

const TILE = NEST_TILE;

/** The short grass of the meadow at noon, from its dark foot to its sunny tips. */
const GRASS: Tone[] = [
  { hue: 104, saturation: 34, lightness: 19 },
  { hue: 98, saturation: 36, lightness: 24 },
  { hue: 90, saturation: 38, lightness: 29 },
  { hue: 82, saturation: 36, lightness: 34 },
  { hue: 74, saturation: 32, lightness: 39 },
];
const FLOOR: Tone = { hue: 96, saturation: 34, lightness: 25 };
/** The clover: a cooler, rounder green than the grass. */
const CLOVER: Tone = { hue: 122, saturation: 28, lightness: 21 };
/** The crumbs at the holes: a little lighter and warmer than the sand. */
const CRUMB: Tone = { hue: 32, saturation: 30, lightness: 42 };
/** Grass at the edge of a patch: a dull olive. */
const TUFT: Tone = { hue: 80, saturation: 28, lightness: 28 };
/** The long stalks that lie flat: dry straw green, and their seed heads. */
const STALK: Tone = { hue: 66, saturation: 22, lightness: 38 };
const HEAD: Tone = { hue: 52, saturation: 20, lightness: 40 };

const PLAN_SEED = 8401;
const THING_SEED = 8411;
const LIFE_SEED = 8421;

/** A bare patch of sand in the grass: some round lobes that overlap. */
type Patch = { center: Point; size: number; lobes: Spot[] };

/** The bare patches: one after the other along the flight, at the left and at the right in turn. */
function patchesOf(): Patch[] {
  const random = cosmeticRandom(PLAN_SEED);
  const rows = 11;
  return Array.from({ length: rows }, (_, row) => {
    const left = row % 2 === 0;
    const center = {
      x: left ? between(random, 280, 700) : between(random, 900, 1320),
      y: ((row + between(random, 0.3, 0.7)) * TILE) / rows,
    };
    const size = between(random, 80, 140);
    const lobes: Spot[] = [
      { center, radius: size * 0.78 },
      ...Array.from({ length: 4 }, () => ({
        center: away(center, random() * FULL, size * between(random, 0.5, 0.95)),
        radius: size * between(random, 0.4, 0.66),
      })),
    ];
    return { center, size, lobes };
  });
}

/** True if a place is in a bare patch. A negative `margin` asks for the inner part of a patch. */
function inPatch(patches: Patch[], place: Point, margin = 0): boolean {
  return patches.some(({ lobes }) =>
    lobes.some((lobe) => tileDistance(place, lobe.center, TILE) < lobe.radius + margin),
  );
}

/** A random place in a bare patch, mostly in its inner part. */
function inSomePatch(random: () => number, patches: Patch[]): Point {
  const patch = patches[Math.floor(random() * patches.length)];
  const lobe = patch?.lobes[Math.floor(random() * patch.lobes.length)];
  if (lobe === undefined) return anywhere(random);
  const place = away(lobe.center, random() * FULL, lobe.radius * Math.sqrt(random()) * 0.9);
  return { x: place.x, y: (place.y + TILE) % TILE };
}

/** A hole of the nest, and the patch that it is in. */
type Hole = Spot & { patch: number };

/** The holes of the nest: two to four in each patch, apart from each other. */
function holesOf(): Hole[] {
  const random = cosmeticRandom(PLAN_SEED + 1);
  const holes: Hole[] = [];
  patchesOf().forEach(({ lobes, size }, patch) => {
    const wanted = Math.round(size / 36);
    let placed = 0;
    for (let tries = 0; tries < 80 && placed < wanted; tries++) {
      const lobe = lobes[Math.floor(random() * lobes.length)];
      if (lobe === undefined) continue;
      const center = away(lobe.center, random() * FULL, lobe.radius * random() * 0.6);
      const radius = between(random, 12, 20);
      if (clearOf(center, radius + 110, holes, TILE)) {
        holes.push({ center: { x: center.x, y: (center.y + TILE) % TILE }, radius, patch });
        placed++;
      }
    }
  });
  return holes;
}

/** A trail of the workers: its path, and whether it ends in another hole. */
type Way = { path: Point[]; ends: "turn" | "holes" };

/**
 * The trails: one or two short ones out of each hole that turn in the grass or on the sand, and one from each hole to
 * the next hole of its patch.
 */
function waysOf(): Way[] {
  const random = cosmeticRandom(PLAN_SEED + 2);
  const holes = holesOf();
  const ways: Way[] = [];
  holes.forEach(({ center, patch }, index) => {
    const count = random() < 0.5 ? 1 : 2;
    const start = random() * FULL;
    for (let one = 0; one < count; one++) {
      const angle = start + one * between(random, 2, 4);
      const length = between(random, 110, 210);
      const end = away(center, angle, length);
      const bend = away(
        away(center, angle, length * 0.5),
        angle + Math.PI / 2,
        between(random, -40, 40),
      );
      ways.push({ path: smoothPath([center, bend, end], 14), ends: "turn" });
    }
    const next = holes[index + 1];
    if (next?.patch === patch) {
      const middle = {
        x: (center.x + next.center.x) / 2 + between(random, -30, 30),
        y: (center.y + next.center.y) / 2 + between(random, -30, 30),
      };
      ways.push({ path: smoothPath([center, middle, next.center], 14), ends: "holes" });
    }
  });
  return ways;
}

/** The pools of noon sun on the meadow. */
const SUN: Spot[] = [
  { center: { x: 700, y: 380 }, radius: 460 },
  { center: { x: 1000, y: 1450 }, radius: 420 },
  { center: { x: 560, y: 2450 }, radius: 480 },
];

/**
 * The sand of the patches, as a soft sheet to draw over the grass. The patches lie a little lower than the grass: at
 * their top left edge the grass gives a soft shade on the sand.
 */
function patchSand(): HTMLCanvasElement {
  const random = cosmeticRandom(PLAN_SEED + 3);
  const sand = createSheet(512, 1024, TILE);
  const shade = createSheet(512, 1024, TILE);
  const outlines = patchesOf().flatMap(({ lobes }) =>
    lobes.map((lobe) => ({ lobe, outline: blob(random, lobe.center, lobe.radius, 0.16, 16) })),
  );
  const traceAll = (context: Context, by: Point) => () => {
    for (const { lobe, outline } of outlines) {
      const moved = outline.map(({ x, y }) => ({ x: x + by.x, y: y + by.y }));
      for (const shift of wrapShifts(lobe.center.y, lobe.radius * 1.3, TILE)) {
        traceLine(context, moved, shift, true);
      }
    }
  };
  fill(sand.context, toneColor(SAND, -5), traceAll(sand.context, { x: 0, y: 0 }));
  // A lighter dry middle in each patch.
  for (const { center, size } of patchesOf()) {
    for (const shift of wrapShifts(center.y, size, TILE)) {
      fill(sand.context, toneColor(SAND, 2, 0.55), () => {
        traceOval(sand.context, center, size * 0.6, size * 0.5, random(), shift);
      });
    }
  }
  fill(shade.context, hsl(28, 34, 9, 0.55), traceAll(shade.context, { x: 0, y: 0 }));
  shade.context.globalCompositeOperation = "destination-out";
  fill(shade.context, hsl(0, 0, 0), traceAll(shade.context, { x: 10, y: 13 }));
  sand.context.drawImage(soften(shade, 2.5), 0, 0, WIDTH, TILE);
  return soften(sand, 1.4);
}

/** The far layer: the short grass, the bare patches with their worn trails, and the noon sun. */
function paintFloor(random: () => number): Painting {
  const patches = patchesOf();
  const sheet = floorSheet(random, FLOOR, [
    { tones: GRASS.slice(0, 4), count: 50, sizes: [60, 180], alpha: 0.35 },
    { tones: [CLOVER], count: 26, sizes: [70, 150], alpha: 0.5 },
  ]);
  sheet.context.drawImage(patchSand(), 0, 0, WIDTH, TILE);
  // The grains of sand in the patches.
  paintStrokes(sheet, GRAIN_TONES, 0.34, 5200, () => {
    const center = inSomePatch(random, patches);
    if (!inPatch(patches, center, -8)) return null;
    return {
      center,
      length: between(random, 4, 11),
      width: between(random, 2.4, 4.6),
      angle: random() * FULL,
      light: random(),
    };
  });
  // The blades of the short grass. At the edge of a patch some blades reach out over the sand.
  paintStrokes(sheet, GRASS, 0.8, 24000, () => {
    const center = anywhere(random);
    if (inPatch(patches, center, -between(random, 0, 22))) return null;
    return {
      center,
      length: between(random, 12, 26),
      width: between(random, 2.2, 4),
      angle: -0.9 + between(random, -1.4, 1.4),
      light: (random() + random()) / 2,
    };
  });
  paintWornTrails(
    sheet,
    waysOf().map(({ path }) => path),
    SAND,
    9,
  );
  paintCracks(sheet, random, 26, (own) => inSomePatch(own, patches), hsl(26, 26, 14, 0.4));
  paintPools(sheet, random, {
    color: (alpha) => hsl(72, 40, 74, alpha),
    strength: 0.32,
    pools: SUN,
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile: TILE };
}

/**
 * Paints a long stalk of grass that lies flat on the ground: a thin curved stem with two leaves and a seed head at
 * its tip. Its middle is at the origin, and it lies along the x axis.
 */
function paintFallenStalk(context: Context, random: () => number, length: number): void {
  const from = { x: -length / 2, y: 0 };
  const to = { x: length / 2, y: between(random, -0.06, 0.06) * length };
  const control = { x: 0, y: between(random, -0.14, 0.14) * length };
  const curve = (by: number) => () => {
    context.moveTo(from.x + by * 0.7, from.y + by);
    context.quadraticCurveTo(control.x + by * 0.7, control.y + by, to.x + by * 0.7, to.y + by);
  };
  stroke(context, hsl(100, 40, 4, 0.4), 5.5, curve(4));
  stroke(context, toneColor(STALK, -8), 4, curve(0));
  stroke(context, toneColor(STALK, 8, 0.8), 1.4, curve(-0.9));
  // Two leaves grow from the stem: long, thin and a little curved.
  for (const part of [0.22, 0.48]) {
    const on = { x: from.x + (to.x - from.x) * part, y: control.y * 2 * part * (1 - part) };
    const side = random() < 0.5 ? -1 : 1;
    const tip = { x: on.x + length * 0.28, y: on.y + side * length * between(random, 0.04, 0.08) };
    stroke(context, hsl(100, 40, 4, 0.35), 5, () => {
      context.moveTo(on.x + 3, on.y + 4);
      context.quadraticCurveTo(on.x + length * 0.12 + 3, on.y + side * 2 + 4, tip.x + 3, tip.y + 4);
    });
    stroke(context, toneColor(STALK, -4), 3.4, () => {
      context.moveTo(on.x, on.y);
      context.quadraticCurveTo(on.x + length * 0.12, on.y + side * 2, tip.x, tip.y);
    });
  }
  // The seed head: a spike of small grains along the tip of the stem.
  const angle = Math.atan2(to.y - control.y, to.x - control.x);
  const grains = Array.from({ length: 11 }, (_, index) => {
    const on = away(to, angle, index * 5.5);
    const side = index % 2 === 0 ? 1 : -1;
    return { at: away(on, angle + side * 1.3, 2.4), turn: angle + side * 0.45 };
  });
  fill(context, hsl(100, 40, 4, 0.4), () => {
    for (const { at, turn } of grains)
      traceOval(context, { x: at.x + 2.4, y: at.y + 3.2 }, 5, 2.6, turn, 0);
  });
  fill(context, toneColor(HEAD, -4), () => {
    for (const { at, turn } of grains) traceOval(context, at, 5, 2.6, turn, 0);
  });
  fill(context, toneColor(HEAD, 10, 0.7), () => {
    for (const { at, turn } of grains)
      traceOval(context, { x: at.x - 0.8, y: at.y - 1 }, 2.6, 1.2, turn, 0);
  });
}

/** The daisies: in small groups in the grass. The things layer and the bumblebees need the same places. */
function daisiesOf(): Spot[] {
  const random = cosmeticRandom(THING_SEED);
  const patches = patchesOf();
  const daisies: Spot[] = [];
  for (let tries = 0; tries < 200 && daisies.length < 36; tries++) {
    const middle = anywhere(random, 60);
    if (inPatch(patches, middle, 60)) continue;
    const count = 2 + Math.floor(random() * 4);
    for (let one = 0; one < count; one++) {
      const center = away(middle, random() * FULL, between(random, 10, 70));
      if (!inPatch(patches, center, 30) && clearOf(center, 34, daisies, TILE)) {
        daisies.push({
          center: { x: center.x, y: (center.y + TILE) % TILE },
          radius: between(random, 14, 22),
        });
      }
    }
  }
  return daisies;
}

/** The middle layer: the holes of the nest, the flowers and the plants, and all that lies on the ground. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const patches = patchesOf();
  const holes = holesOf();
  const keep: Spot[] = holes.map(({ center, radius }) => ({ center, radius: radius * 2 }));
  const grass = (reach: number) => (place: Point) =>
    !inPatch(patches, place, reach) && clearOf(place, reach, keep, TILE);
  const sand = (reach: number) => (place: Point) =>
    inPatch(patches, place, -reach) && clearOf(place, reach, keep, TILE);
  for (const { center, radius } of holes) {
    drawTurned(sheet, random, center, 0, radius * 1.6, (context, own) => {
      paintNestHole(context, own, radius, CRUMB);
    });
  }
  // Clover in round patches in the grass.
  for (let patch = 0; patch < 22; patch++) {
    const middle = anywhere(random, 40);
    if (inPatch(patches, middle, 80)) continue;
    for (let leaf = 0; leaf < 9; leaf++) {
      const place = away(middle, random() * FULL, 80 * Math.sqrt(random()));
      if (inPatch(patches, place, 16)) continue;
      drawTurned(
        sheet,
        random,
        { x: place.x, y: (place.y + TILE) % TILE },
        0,
        40,
        (context, own) => {
          paintClover(context, own, between(own, 12, 19), NEST_CLOVER);
        },
      );
    }
  }
  scatter(sheet, random, {
    ...{ count: 10, apart: 300, reach: 120, turned: true },
    where: (own) => anywhere(own, 120),
    free: grass(60),
    paint: (context, own) => {
      paintDandelionLeaves(context, own, between(own, 70, 105));
    },
  });
  for (const { center, radius } of daisiesOf()) {
    drawTurned(sheet, random, center, 0, radius * 1.5, (context, own) => {
      paintDaisy(context, own, radius);
    });
  }
  scatter(sheet, random, {
    ...{ count: 2, apart: 900, reach: 50, turned: false },
    where: (own) => anywhere(own, 100),
    free: grass(50),
    paint: (context, own) => {
      paintDandelionClock(context, own, between(own, 32, 42));
    },
  });
  // Tufts of grass at the edges of the patches: they break the round edge.
  scatter(sheet, random, {
    ...{ count: 40, apart: 70, reach: 44, turned: false },
    where: (own) => inSomePatch(own, patches),
    free: (place) =>
      inPatch(patches, place, 10) &&
      !inPatch(patches, place, -40) &&
      clearOf(place, 40, keep, TILE),
    paint: (context, own) => {
      paintGrassTuft(context, own, TUFT, between(own, 0.4, 1));
    },
  });
  scatter(sheet, random, {
    ...{ count: 14, apart: 160, reach: 40, turned: false },
    where: (own) => inSomePatch(own, patches),
    free: sand(20),
    paint: (context, own) => {
      paintStone(context, own, between(own, 12, 26));
    },
  });
  scatter(sheet, random, {
    ...{ count: 70, apart: 40, reach: 12, turned: false },
    where: (own) => inSomePatch(own, patches),
    free: sand(4),
    paint: (context, own) => {
      paintStone(context, own, between(own, 3, 7));
    },
  });
  // Long stalks of grass that lie flat: over the grass, and some over the edge of a patch.
  scatter(sheet, random, {
    ...{ count: 9, apart: 380, reach: 230, turned: true },
    where: (own) => anywhere(own, 200),
    free: (place) => clearOf(place, 120, keep, TILE),
    paint: (context, own) => {
      paintFallenStalk(context, own, between(own, 260, 400));
    },
  });
  castShade(sheet, SHADE, { x: 4, y: 5 }, 0.55, 1.2);
  return { canvas: sheet.canvas, tile: TILE };
}

/** The workers: busy on the short trails of the holes. Some carry a grain, some a bit of leaf. */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const trails: Trail[] = waysOf().map(({ path, ends }) =>
    trailAlong(path, {
      ...NEST_ANTS,
      ends,
      gap: 6,
      speed: between(random, 13, 19),
      spacing: { least: 9, most: 22 },
      carriers: 0.45,
      load: random() < 0.3 ? "leaf" : "grain",
    }),
  );
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** Butterflies over the meadow, and bumblebees from daisy to daisy. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  const routes = [
    { x: 300, y: 500 },
    { x: WIDTH - 300, y: 1500 },
    { x: 500, y: 2600 },
  ]
    .map((home) => flowerRoute(random, daisiesOf(), home, 380, TILE))
    .filter((route) => route.length >= 2);
  return {
    ...{ speed: NEST_FORM_SPEED, tile: TILE, light: { kind: "sun" }, lift: 0.14 },
    fliers: [
      ...butterflies(random, "cabbage-white", [
        { center: { x: 420, y: 1000 }, reach: 240, pair: true },
        { center: { x: 1200, y: 2800 }, reach: 220, pair: false },
      ]),
      ...butterflies(random, "speckled-wood", [
        { center: { x: 1150, y: 300 }, reach: 200, pair: false },
      ]),
      ...stopFliers(random, "bumblebee", BUMBLEBEE_PLAN, routes),
    ],
  };
}

/** The noon sun: high, white and strong. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fffdf6", strength: 2.2, from: [-0.6, 0.8, 1] }],
  around: { color: "#f7f9ff", strength: 0.9 },
};

/** The form "meadow": the warm meadow over the nest at noon, with many small holes in its bare patches. */
export const MEADOW_ART: SceneArt = {
  ground: { paint: paintFloor, speed: NEST_FORM_SPEED },
  plants: { paint: paintThings, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) => paintNearGrass(random, { groups: 10, hue: [86, 108], lengths: [220, 400] }),
  blur: (random) => paintBlurLeaves(random, hsl(96, 30, 8, 0.5)),
  haze: new Color(0.035, 0.05, 0.025),
  lights: LIGHTS,
  dust: DAY_DUST,
};

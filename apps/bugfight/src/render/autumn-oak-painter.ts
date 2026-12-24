import { Color } from "three";
import { paintAcorn } from "./autumn-painter.ts";
import {
  AUTUMN_FORM_SPEED,
  autumnShade,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  settle,
  sideness,
} from "./autumn-form-kit.ts";
import type { Root } from "./antnest-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { branch, placesApart, winding } from "./forest-form-shapes.ts";
import {
  floorSheet,
  FORM_TILE,
  onTile,
  paintMossOnWood,
  paintPools,
  paintStrokes,
  paintWood,
  scatter,
  thingsSheet,
  type Pools,
} from "./forest-kit.ts";
import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  stroke,
  traceBlob,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  tileDistance,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintFern, paintMossCushion } from "./plant-brushes.ts";
import type { SceneArt } from "./scene-art.ts";
import { smoothPath, trailAlong, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "oak" of the autumn garden: the deep shade under a mighty oak. Its roots come in from its trunk at
 * the left side and go through a floor of green moss like the backs of large animals. Between them lie acorns and empty
 * cups. The leaves of the crown let only small round spots of sun through. It is the green and quiet form of the chapter:
 * the other forms have brown earth, grass, or stone.
 */

const FLOOR: Tone = { hue: 104, saturation: 20, lightness: 15 };
const MOSS: Tone[] = [
  { hue: 122, saturation: 22, lightness: 9 },
  { hue: 112, saturation: 24, lightness: 13 },
  { hue: 102, saturation: 26, lightness: 18 },
  { hue: 92, saturation: 28, lightness: 23 },
  { hue: 82, saturation: 28, lightness: 28 },
];
const BARK: Tone = { hue: 34, saturation: 12, lightness: 24 };
const LEAVES: Tone[] = [
  { hue: 24, saturation: 42, lightness: 25 },
  { hue: 30, saturation: 38, lightness: 27 },
  { hue: 36, saturation: 30, lightness: 23 },
  { hue: 18, saturation: 40, lightness: 22 },
  { hue: 58, saturation: 26, lightness: 24 },
];
const FERN: Tone = { hue: 74, saturation: 26, lightness: 25 };

/** A root: where it begins, its direction, its length, and its width at its start. */
type Start = { from: Point; angle: number; length: number; thick: number };
/** The trunk stands outside of the picture at the left. A second oak stands at the right. */
const STARTS: Start[] = [
  { from: { x: -100, y: 760 }, angle: -0.72, length: 1250, thick: 200 },
  { from: { x: -120, y: 900 }, angle: 0.05, length: 1120, thick: 235 },
  { from: { x: -100, y: 1080 }, angle: 0.72, length: 1050, thick: 190 },
  { from: { x: -80, y: 560 }, angle: -1.25, length: 760, thick: 140 },
  { from: { x: WIDTH + 110, y: 2230 }, angle: Math.PI + 0.55, length: 1150, thick: 205 },
  { from: { x: WIDTH + 120, y: 2400 }, angle: Math.PI - 0.1, length: 1080, thick: 230 },
  { from: { x: WIDTH + 100, y: 2570 }, angle: Math.PI - 0.78, length: 960, thick: 180 },
  { from: { x: -90, y: 2760 }, angle: 0.4, length: 620, thick: 120 },
  { from: { x: WIDTH + 90, y: 500 }, angle: Math.PI - 0.35, length: 560, thick: 120 },
];

/** All roots, the thin ones first. */
function rootsOf(): Root[] {
  const random = cosmeticRandom(9931);
  const all: { one: Root; level: number }[] = [];
  const grow = ({ from, angle, length, thick }: Start, level: number) => {
    const points = winding(random, from, angle, length, level === 0 ? 6 : 4, 0.42);
    const one = branch(random, points, thick, level === 0 ? 12 : 5, 0.36);
    all.push({ one, level });
    if (level === 2) return;
    const forks = level === 0 ? 3 : 2;
    for (let fork = 0; fork < forks; fork++) {
      const index = Math.floor(
        ((fork + between(random, 0.7, 1.2)) / (forks + 0.7)) * one.points.length,
      );
      const [at, next] = [one.points[index], one.points[index + 1]];
      if (at === undefined || next === undefined) continue;
      grow(
        {
          from: at,
          angle:
            Math.atan2(next.y - at.y, next.x - at.x) +
            (fork % 2 === 0 ? 1 : -1) * between(random, 0.45, 0.85),
          length: length * between(random, 0.32, 0.5),
          thick: (one.widths[index] ?? 20) * between(random, 0.5, 0.68),
        },
        level + 1,
      );
    }
  };
  for (const start of STARTS) grow(start, 0);
  return all.toSorted((one, two) => two.level - one.level).map(({ one }) => one);
}
const ROOTS = rootsOf();

/** How far a place is from the edge of the nearest root: less than 0 on a root. */
function fromRoots(place: Point): number {
  let least = Number.POSITIVE_INFINITY;
  for (const { points, widths } of ROOTS) {
    points.forEach((point, index) => {
      least = Math.min(least, tileDistance(point, place, FORM_TILE) - (widths[index] ?? 0) / 2);
    });
  }
  return least;
}

/** The spots of sun: groups of them, as the holes in the crown let them through. They are the same on all layers. */
function sunSpots(strength: number): Pools {
  const random = cosmeticRandom(9935);
  return {
    color: (alpha) => hsl(62, 46, 66, alpha),
    strength,
    pools: Array.from({ length: 15 }, (_, index) => ({
      center: { x: between(random, 120, WIDTH - 120), y: ((index + random()) * FORM_TILE) / 15 },
      radius: between(random, 90, 210),
    })),
    mode: "overlay",
  };
}

/** The far layer: thick moss in soft cushions, and dark earth where no moss grows. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: MOSS.slice(0, 2), count: 50, sizes: [90, 240], alpha: 0.5 },
    { tones: MOSS.slice(2, 4), count: 70, sizes: [60, 170], alpha: 0.4 },
    {
      tones: [{ hue: 24, saturation: 22, lightness: 12 }],
      count: 22,
      sizes: [70, 160],
      alpha: 0.55,
    },
  ]);
  const { context, tile } = sheet;
  // The cushions: soft lumps, each lit at its top left.
  for (let lump = 0; lump < 330; lump++) {
    const size = between(random, 26, 74);
    const at = { x: random() * WIDTH, y: random() * tile };
    drawTurned(sheet, random, at, 0, size * 1.3, (own, dice) => {
      const shape = blob(dice, ORIGIN, size, 0.2, 10, between(dice, 0.7, 0.95), dice() * 3);
      own.globalAlpha = 0.6;
      fill(
        own,
        glow(own, { x: -size * 0.4, y: -size * 0.5 }, 0, size * 1.7, [
          toneColor(MOSS[3] ?? FLOOR, 2),
          toneColor(MOSS[2] ?? FLOOR, 0),
          toneColor(MOSS[1] ?? FLOOR, -2),
          toneColor(MOSS[0] ?? FLOOR, -4),
        ]),
        () => {
          traceBlob(own, shape, 0);
        },
      );
    });
  }
  paintStrokes(sheet, MOSS, 0.7, 13000, () => ({
    center: { x: random() * WIDTH, y: random() * tile },
    ...{ length: between(random, 4, 11), width: between(random, 2, 4.4), angle: random() * FULL },
    light: random() ** 1.25,
  }));
  context.globalAlpha = 0.8;
  layLeaves(
    sheet,
    random,
    leafStamps(sheet, random, { kinds: ["oak"], tones: LEAVES, sizes: [24, 38] }, 16),
    driftOf(random, tile, 300, () => 0.8),
  );
  context.globalAlpha = 1;
  paintPools(sheet, cosmeticRandom(9936), sunSpots(0.62));
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile };
}

/** Paints an empty cup of an acorn around (0, 0): a small bowl with scales, dark inside. */
function paintCup(context: Context, random: Random, size: number): void {
  const tone: Tone = { hue: 34, saturation: 20, lightness: 29 };
  fill(context, autumnShade(0.5), () => {
    traceOval(context, { x: size * 0.2, y: size * 0.3 }, size * 1.05, size * 1.02, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -size * 0.4, y: -size * 0.4 }, 0, size * 1.7, [
      toneColor(tone, 7),
      toneColor(tone, -2),
      toneColor(tone, -14),
    ]),
    () => {
      traceOval(context, ORIGIN, size, size * 0.96, 0, 0);
    },
  );
  stroke(context, toneColor(tone, -12, 0.7), size * 0.07, () => {
    for (let scale = 0; scale < 22; scale++) {
      const angle = (scale / 22) * FULL + between(random, -0.06, 0.06);
      const [from, to] = [
        away(ORIGIN, angle, size * 0.76),
        away(ORIGIN, angle + 0.16, size * 0.97),
      ];
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  fill(
    context,
    glow(context, { x: size * 0.22, y: size * 0.26 }, 0, size, [
      hsl(32, 24, 26),
      hsl(28, 28, 14),
      hsl(24, 34, 7),
    ]),
    () => {
      traceOval(context, ORIGIN, size * 0.7, size * 0.66, 0, 0);
    },
  );
}

/** The middle layer: the roots with their moss, ferns, leaves, and the acorns between them. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  const leaves = leafStamps(sheet, random, { kinds: ["oak"], tones: LEAVES, sizes: [32, 54] }, 44);
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 430, ({ x }) => 0.2 + 0.7 * sideness(x, 640)),
  );
  for (const one of ROOTS) {
    const seed = Math.floor(random() * 2 ** 31);
    const thick = one.widths[0] ?? 0;
    onTile(sheet, one.points, 110, () => {
      const own = cosmeticRandom(seed);
      paintWood(context, own, one, BARK, Math.round(3 + thick / 10));
      if (thick > 50) paintMossOnWood(context, own, one, MOSS.slice(1, 4), Math.round(thick / 3.4));
    });
  }
  const free = (margin: number) => (place: Point) => fromRoots(place) > margin;
  scatter(sheet, random, {
    ...{ count: 20, apart: 230, reach: 130, turned: false, free: free(-10) },
    where: (own) => ({
      x: own() < 0.5 ? between(own, 30, 420) : WIDTH - between(own, 30, 420),
      y: own() * tile,
    }),
    paint: (own, dice) => {
      paintFern(own, dice, FERN, 0.3, between(dice, 1.3, 2));
    },
  });
  scatter(sheet, random, {
    ...{ count: 22, apart: 150, reach: 60, turned: false, free: free(12) },
    where: (own) => ({ x: own() * WIDTH, y: own() * tile }),
    paint: (own, dice) => {
      paintMossCushion(own, dice, between(dice, 20, 42), 0, MOSS.slice(1, 3));
    },
  });
  // The acorns and the empty cups, in groups beside the roots.
  const nests = placesApart(random, tile, {
    ...{
      count: 34,
      apart: 165,
      where: (own) => ({ x: between(own, 40, WIDTH - 40), y: own() * tile }),
    },
    free: (place) => fromRoots(place) > 28 && fromRoots(place) < 150,
  });
  for (const nest of nests) {
    const count = 1 + Math.floor(random() * 4);
    for (let one = 0; one < count; one++) {
      const place = away(nest, one * 2.3 + random(), one * 38);
      const at = { x: place.x, y: (place.y + tile) % tile };
      if (random() < 0.72) paintAcorn(sheet, random, at, between(random, 44, 60));
      else {
        drawTurned(sheet, random, at, 0, 40, (own, dice) => {
          paintCup(own, dice, between(dice, 13, 19));
        });
      }
    }
  }
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 90, ({ x }) => 0.15 + 0.6 * sideness(x, 500)),
  );
  settle(sheet, null, { by: 13, alpha: 0.62, color: hsl(130, 40, 3) });
  // The same spots of sun as on the moss, only on what is painted.
  const spots = thingsSheetSpots();
  context.globalCompositeOperation = "source-atop";
  context.drawImage(spots, 0, 0, WIDTH, tile);
  context.globalCompositeOperation = "source-over";
  return { canvas: sheet.canvas, tile };
}

/** The spots of sun as a picture of their own, for the things. */
function thingsSheetSpots(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) throw new Error("The browser has no 2D canvas.");
  context.setTransform(256 / WIDTH, 0, 0, 512 / FORM_TILE, 0, 0);
  paintPools({ canvas, context, tile: FORM_TILE }, cosmeticRandom(9936), {
    ...sunSpots(0.3),
    mode: "source-over",
  });
  return canvas;
}

/** Ants that walk along two of the large roots, on their backs. */
function workersOf(): Workers {
  const trails = [ROOTS.at(-9), ROOTS.at(-4)].flatMap((root) => {
    if (root === undefined) return [];
    const back = root.points.slice(4, -8).map(({ x, y }) => ({ x: x - 6, y: y - 8 }));
    return [
      trailAlong(smoothPath(back, 2), {
        ...{ gap: 10, ends: "holes", speed: 15, opacity: 0.9, spacing: { least: 20, most: 60 } },
        ...{ carriers: 0.35, load: "grain", carried: "out", walker: "ant", gait: null },
      }),
    ];
  });
  return workersOn(FORM_TILE, trails, 9939);
}

/** The green shade under the crown: a weak sun, and light from the leaves on all sides. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#f6f4dc", strength: 1.85, from: [-0.5, 0.75, 1.05] }],
  around: { color: "#dce8d4", strength: 1.02 },
};

/** The form "oak": the deep green shade between the roots of the oak. */
export const AUTUMN_OAK_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  workers: workersOf,
  fliers: null,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 7, lengths: [260, 400], bark: { hue: 60, saturation: 12, lightness: 9 } },
      leaves: {
        ...{ kinds: ["oak"], sizes: [64, 92], each: 3 },
        tones: [
          { hue: 84, saturation: 26, lightness: 11 },
          { hue: 48, saturation: 30, lightness: 12 },
        ],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: { count: 7, hue: 66, saturation: 46, lightness: 70, strength: 0.018 },
      clouds: {
        count: 5,
        color: { hue: 90, saturation: 24, lightness: 50 },
        strength: 0.04,
        edge: 320,
      },
      leaves: {
        kinds: ["oak"],
        count: 7,
        color: hsl(100, 30, 5, 0.6),
        small: hsl(34, 44, 17, 0.5),
      },
    }),
  haze: new Color(0.012, 0.024, 0.012),
  lights: LIGHTS,
  dust: 0.22,
};

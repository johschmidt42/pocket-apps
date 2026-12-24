import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  autumnShade,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnChestnut,
  paintAutumnTwigs,
  paintOpenHusk,
  settle,
} from "./autumn-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { floorSheet, FORM_TILE, paintStrokes, scatter, thingsSheet } from "./forest-kit.ts";
import { lightOver, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  fillStrokes,
  drawTurned,
  fill,
  FULL,
  softGround,
  stroke,
  traceLine,
  WIDTH,
  type Painting,
  type Sheet,
  type Stroke,
} from "./paint-canvas.ts";
import { away, between, hsl, lightAt, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { sunOf } from "./sunflower-form-kit.ts";
import { loneSpiders, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "chestnuts" of the autumn garden: a way of raked gravel in a park, under a horse chestnut. The
 * large leaves like hands lie on the grass at both sides and blow onto the gravel. Between them are open husks and shiny
 * nuts. A bench stands at the way. The gravel is gray and calm: the husks and the shades of the hazard show on it.
 */

const GRAVEL: Tone[] = [
  { hue: 34, saturation: 9, lightness: 24 },
  { hue: 30, saturation: 10, lightness: 29 },
  { hue: 40, saturation: 9, lightness: 34 },
  { hue: 24, saturation: 5, lightness: 31 },
];
const FLOOR: Tone = { hue: 34, saturation: 11, lightness: 27 };
const GRASS: Tone[] = [
  { hue: 96, saturation: 24, lightness: 11 },
  { hue: 88, saturation: 25, lightness: 16 },
  { hue: 78, saturation: 26, lightness: 21 },
  { hue: 66, saturation: 26, lightness: 26 },
];
const LEAVES: Tone[] = [
  { hue: 20, saturation: 50, lightness: 27 },
  { hue: 27, saturation: 52, lightness: 30 },
  { hue: 29, saturation: 44, lightness: 27 },
  { hue: 14, saturation: 44, lightness: 23 },
  { hue: 26, saturation: 34, lightness: 22 },
  { hue: 60, saturation: 30, lightness: 26 },
];
const SUN = {
  ...{ seed: 9941, count: 10, strength: 0.11 },
  sun: { hue: 42, saturation: 40, lightness: 74 },
};

/** The two edges of the way: about in the middle of each half, with a soft swing. */
const WAVES: Wave[] = [
  { turns: 1, reach: 78, phase: 0.8 },
  { turns: 3, reach: 14, phase: 2.2 },
];
const HALF_WAY = 455;
function onWay({ x, y }: Point, margin = 0): boolean {
  return Math.abs(x - WIDTH / 2 - waveAt(y, FORM_TILE, WAVES)) < HALF_WAY - margin;
}
const BENCH = { x: 1392, y: 1420, angle: 0.06 };
const farFromBench = ({ x, y }: Point) =>
  Math.abs(x - BENCH.x) > 120 || Math.abs(y - BENCH.y) > 300;

/** The far layer: the gravel with the lines of a rake, and the short grass beside it. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(
    random,
    FLOOR,
    [{ tones: GRAVEL, count: 60, sizes: [90, 230], alpha: 0.45 }],
    ({ context, tile }) => {
      for (const side of [-1, 1]) {
        fill(context, toneColor(GRASS[1] ?? FLOOR, -1), () => {
          const edge = side < 0 ? -60 : WIDTH + 60;
          context.moveTo(edge, -40);
          for (let y = -40; y <= tile + 40; y += 20) {
            context.lineTo(WIDTH / 2 + waveAt(y, tile, WAVES) + side * HALF_WAY, y);
          }
          context.lineTo(edge, tile + 40);
          context.closePath();
        });
      }
    },
  );
  const { context, tile } = sheet;
  // The rake left soft lines along the way.
  for (const [color, by] of [
    [hsl(28, 20, 8, 0.15), 0],
    [hsl(40, 12, 56, 0.07), 6],
  ] as const) {
    stroke(context, color, 7, () => {
      for (let line = -16; line <= 16; line++) {
        const points = Array.from({ length: 81 }, (_, step) => {
          const y = (tile * step) / 80;
          return {
            x:
              WIDTH / 2 +
              waveAt(y, tile, WAVES) +
              line * 26 +
              6 * Math.sin((FULL * 5 * step) / 80 + line * 0.7) +
              by,
            y,
          };
        });
        traceLine(context, points, 0);
      }
    });
  }
  paintGravel(sheet, random, {
    ...{ count: 8200, sizes: [3.4, 9], tones: GRAVEL, shade: autumnShade(0.34) },
    where: (own) => {
      for (let tries = 0; tries < 6; tries++) {
        const place = { x: between(own, 230, WIDTH - 230), y: own() * tile };
        if (onWay(place)) return place;
      }
      return { x: WIDTH / 2, y: own() * tile };
    },
  });
  paintStrokes(sheet, GRASS, 0.85, 11000, () => {
    const inset = random() * 470;
    const center = { x: random() < 0.5 ? inset : WIDTH - inset, y: random() * tile };
    if (onWay(center, between(random, -8, 22))) return null;
    return {
      center,
      ...{
        length: between(random, 14, 34),
        width: between(random, 2.2, 4.2),
        angle: between(random, -2.4, -0.7),
      },
      light: 0.7 * random() + 0.3 * lightAt(center.x, center.y, tile),
    };
  });
  lightOver(sheet, sunOf(SUN));
  return { canvas: softGround(sheet, 0.5, toneColor(FLOOR, 0)), tile };
}

/** Paints the bench around (0, 0), along the flight: slats of old green wood on iron feet, seen from above. */
function paintBench(context: Context, random: Random): void {
  const wood: Tone = { hue: 104, saturation: 9, lightness: 23 };
  const long = 480;
  fill(context, autumnShade(0.45), () => {
    context.roundRect(-78, -long / 2 + 28, 206, long, 14);
  });
  fill(context, hsl(210, 6, 12), () => {
    for (const y of [-long * 0.38, long * 0.38]) context.roundRect(-92, y - 9, 178, 18, 6);
  });
  // Four slats of the seat, then two of the back, which stand higher.
  for (const [index, x] of [-72, -34, 4, 42, 82].entries()) {
    const back = index === 4;
    const wide = back ? 26 : 33;
    const end = between(random, -5, 5);
    const across = context.createLinearGradient(x - wide / 2, 0, x + wide / 2, 0);
    across.addColorStop(0, toneColor(wood, back ? 14 : 8));
    across.addColorStop(0.35, toneColor(wood, back ? 6 : 1));
    across.addColorStop(1, toneColor(wood, -7));
    if (back) {
      fill(context, autumnShade(0.5), () => {
        context.roundRect(x - wide / 2 - 9, -long / 2 + 8, wide + 10, long, 5);
      });
    }
    fill(context, across, () => {
      context.roundRect(x - wide / 2, -long / 2 + end, wide, long, 5);
    });
    // The old paint comes off: brown wood shows in long flakes, and the grain runs along the slat.
    fill(context, hsl(28, 22, 29, 0.75), () => {
      for (let flake = 0; flake < 6; flake++) {
        const y = between(random, -long * 0.46, long * 0.46);
        context.ellipse(
          x + between(random, -wide * 0.3, wide * 0.3),
          y,
          between(random, 2, 6),
          between(random, 8, 30),
          0,
          0,
          FULL,
        );
        context.closePath();
      }
    });
    stroke(context, toneColor(wood, -11, 0.5), 1.2, () => {
      for (let line = 0; line < 9; line++) {
        const at = {
          x: x + between(random, -wide * 0.42, wide * 0.42),
          y: between(random, -long * 0.48, long * 0.3),
        };
        context.moveTo(at.x, at.y);
        context.lineTo(at.x + between(random, -2, 2), at.y + between(random, 40, 110));
      }
    });
    fill(context, hsl(210, 6, 40, 0.8), () => {
      for (const y of [-long * 0.38, long * 0.38]) {
        context.moveTo(x + 3, y);
        context.arc(x, y, 3, 0, FULL);
      }
    });
  }
}

/** The dust of the gravel that the wind blew into thin rows between the stones: short pale strokes. */
function paintDrift(sheet: Sheet, random: Random): void {
  const strokes: Stroke[] = [];
  for (let index = 0; index < 160; index++) {
    const center = { x: between(random, 330, WIDTH - 330), y: random() * sheet.tile };
    if (onWay(center, 30))
      strokes.push({
        center,
        length: between(random, 50, 160),
        width: between(random, 2, 5),
        angle: between(random, 0.5, 0.9),
      });
  }
  fillStrokes(sheet, strokes, hsl(38, 10, 52, 0.07));
}

/** The middle layer: the leaves, the husks and the nuts, the tufts at the edge of the way, and the bench. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  paintDrift(sheet, random);
  scatter(sheet, random, {
    ...{ count: 90, apart: 46, reach: 60, turned: false },
    where: (own) => {
      const y = own() * tile;
      const side = own() < 0.5 ? -1 : 1;
      return {
        x: WIDTH / 2 + waveAt(y, tile, WAVES) + side * (HALF_WAY + between(own, -16, 190)),
        y,
      };
    },
    free: farFromBench,
    paint: (own, dice) => {
      paintGrassTuft(own, dice, GRASS[2] ?? FLOOR, 0.4);
    },
  });
  const leaves = leafStamps(sheet, random, { kinds: ["hand"], tones: LEAVES, sizes: [62, 98] }, 26);
  const small = leafStamps(sheet, random, { kinds: ["hand"], tones: LEAVES, sizes: [46, 62] }, 14);
  // Many leaves in the grass, a few on the gravel.
  const thick = driftOf(random, tile, 330, (place) =>
    onWay(place) ? (onWay(place, 130) ? 0.045 : 0.3) : 0.85,
  );
  layLeaves(sheet, random, [...leaves, ...small], thick);
  drawTurned(sheet, random, BENCH, BENCH.angle, 330, (context, own) => {
    paintBench(context, own);
  });
  // Two leaves lie on the seat.
  layLeaves(sheet, random, small, [
    { x: BENCH.x - 20, y: BENCH.y - 110 },
    { x: BENCH.x - 36, y: BENCH.y + 150 },
  ]);
  scatter(sheet, random, {
    ...{ count: 34, apart: 130, reach: 70, turned: false, free: farFromBench },
    where: (own) => {
      const inset = 560 * own() ** 1.2;
      return { x: own() < 0.5 ? inset : WIDTH - inset, y: own() * tile };
    },
    paint: (own, dice) => {
      paintOpenHusk(own, dice, between(dice, 34, 46), dice() < 0.7);
      if (dice() < 0.5) {
        const at = away({ x: 0, y: 0 }, dice() * FULL, between(dice, 52, 64));
        own.translate(at.x, at.y);
        paintAutumnChestnut(own, dice, between(dice, 17, 23));
      }
    },
  });
  scatter(sheet, random, {
    ...{ count: 26, apart: 110, reach: 40, turned: false, free: farFromBench },
    where: (own) => ({ x: own() * WIDTH, y: own() * tile }),
    paint: (own, dice) => {
      paintAutumnChestnut(own, dice, between(dice, 16, 24));
    },
  });
  settle(sheet, sunOf(SUN), { by: 9, alpha: 0.5 });
  return { canvas: sheet.canvas, tile };
}

/** Some wolf spiders that hunt between the leaves. */
function workersOf(): Workers {
  const trails = loneSpiders(cosmeticRandom(9945), {
    ...{ tile: FORM_TILE, count: 8, left: 200, right: WIDTH - 200, keepFree: [] },
  });
  return workersOn(FORM_TILE, trails, 9946);
}

/** A bright gray sky with a pale sun: the light before the wind comes. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fbf6ea", strength: 2.05, from: [-0.6, 0.8, 1] }],
  around: { color: "#eeece6", strength: 0.98 },
};

/** The form "chestnuts": the gravel way under the horse chestnut. */
export const CHESTNUTS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  workers: workersOf,
  fliers: null,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 6, lengths: [230, 340], bark: { hue: 24, saturation: 12, lightness: 11 } },
      leaves: {
        ...{ kinds: ["hand"], sizes: [110, 150], each: 1 },
        tones: [
          { hue: 24, saturation: 44, lightness: 14 },
          { hue: 40, saturation: 36, lightness: 14 },
        ],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: { count: 3, hue: 44, saturation: 30, lightness: 78, strength: 0.022 },
      clouds: {
        count: 6,
        color: { hue: 40, saturation: 14, lightness: 70 },
        strength: 0.04,
        edge: 360,
      },
      leaves: {
        kinds: ["hand"],
        count: 6,
        color: hsl(20, 40, 7, 0.55),
        small: hsl(24, 54, 20, 0.5),
      },
    }),
  haze: new Color(0.034, 0.028, 0.022),
  lights: LIGHTS,
  dust: 0.2,
};

import { Color } from "three";
import { POND_MOON } from "../content/scenes.ts";
import { branch, winding } from "./forest-form-shapes.ts";
import { floorSheet, FORM_TILE, paintStrokes, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawMoved,
  fill,
  FULL,
  glow,
  shadeOf,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  leaf,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintFar, paintNearby, shoreOf } from "./pond-form-kit.ts";
import { paintReeds } from "./pond-plants.ts";
import { SCENE_SCALE, type SceneArt } from "./scene-art.ts";
import { cloudPattern, starPattern } from "./water-patterns.ts";

/**
 * The painter of the form "mirror" of the pond: the arena of the giant mosquito. The black water is still, as a mirror: the
 * mirror image of a huge pale moon lies in its middle, with its gray seas. Stars and clouds drift slowly through the
 * water. Around the edge stands a ring of dark reeds and dead trees, with their long mirror images.
 * The moon is no lamp: it is a dull blue gray, darker than the stones and the shots of Seven.
 */

const NIGHT: Tone = { hue: 224, saturation: 34, lightness: 11 };
const MOON: Tone = { hue: 212, saturation: 15, lightness: 61 };
const BLACK: Tone = { hue: 224, saturation: 34, lightness: 5 };
/** The light of the moon on the edges of the reeds and the trees. */
const RIM: Tone = { hue: 212, saturation: 22, lightness: 42 };

/** The middle of the arena: the place in the tile that is in the middle of the field in the fight. */
const ARENA = 1600;
/** The moon in the tile (`POND_MOON` is in the field: y goes up there, and the scene is a little larger than the field). */
const MOON_RADIUS = POND_MOON.radius / SCENE_SCALE;
const MIDDLE: Point = {
  x: WIDTH / 2 + POND_MOON.x / SCENE_SCALE,
  y: ARENA - POND_MOON.y / SCENE_SCALE,
};
/** The moon in the tile of the ground, for the test that compares it with `POND_MOON`. */
export const MIRROR_MOON = { ...MIDDLE, radius: MOON_RADIUS };
/** All layers of the arena go at one speed: then the ring stands around the moon when the flight ends. */
const SPEED = 30;

/** The dark seas of the moon, as parts of its radius. */
const SEAS: [x: number, y: number, size: number, flat: number][] = [
  [-0.34, -0.4, 0.31, 0.8],
  [0.06, -0.46, 0.2, 0.9],
  [0.36, -0.22, 0.2, 0.8],
  [-0.48, 0.04, 0.27, 1.1],
  [0.42, 0.14, 0.15, 1.2],
  [-0.14, 0.2, 0.2, 0.7],
  [0.6, -0.36, 0.09, 1],
];

/** The moon in the water: a wide halo, the disc with its seas and craters, darker to its edge. */
function paintMoon(sheet: Sheet, random: () => number): void {
  const { context } = sheet;
  const halo = [0.36, 0.2, 0.09, 0.03, 0].map((alpha) => hsl(214, 34, 48, alpha));
  fill(context, glow(context, MIDDLE, 0, MOON_RADIUS * 2.5, halo), () => {
    traceOval(context, MIDDLE, MOON_RADIUS * 2.5, MOON_RADIUS * 2.5, 0, 0);
  });
  const disc = () => {
    traceOval(context, MIDDLE, MOON_RADIUS, MOON_RADIUS, 0, 0);
  };
  fill(context, hsl(MOON.hue, MOON.saturation, MOON.lightness), disc);
  context.save();
  context.beginPath();
  disc();
  context.clip();
  const seas = createSheet(1024, 2048, sheet.tile);
  const at = (x: number, y: number): Point => ({
    x: MIDDLE.x + x * MOON_RADIUS,
    y: MIDDLE.y + y * MOON_RADIUS,
  });
  for (const [x, y, size, flat] of SEAS) {
    for (const [grow, alpha] of [
      [1.12, 0.35],
      [0.9, 0.4],
    ] as const) {
      const shape = blob(random, at(x, y), size * MOON_RADIUS * grow, 0.22, 11, flat, random());
      fill(seas.context, hsl(218, 18, 35, alpha), () => {
        traceBlob(seas.context, shape, 0);
      });
    }
  }
  context.drawImage(soften(seas, 4), 0, 0, WIDTH, sheet.tile);
  // The craters: small rings with a light side, and the rays of the youngest one.
  for (let index = 0; index < 44; index++) {
    const place = away(MIDDLE, random() * FULL, MOON_RADIUS * 0.94 * Math.sqrt(random()));
    const size = 3 + 15 * random() ** 3;
    fill(context, hsl(216, 16, 40, 0.4), () => {
      traceOval(context, place, size, size, 0, 0);
    });
    fill(context, hsl(208, 18, 70, 0.4), () => {
      traceOval(
        context,
        { x: place.x + size * 0.2, y: place.y + size * 0.22 },
        size * 0.78,
        size * 0.78,
        0,
        0,
      );
    });
  }
  const young = at(-0.08, 0.66);
  for (let ray = 0; ray < 15; ray++) {
    const angle = (FULL * ray) / 15 + between(random, -0.15, 0.15);
    stroke(context, hsl(206, 20, 74, 0.05), between(random, 3, 9), () => {
      traceLine(context, [young, away(young, angle, between(random, 70, 260))], 0);
    });
  }
  fill(context, hsl(206, 18, 68, 0.6), () => {
    traceOval(context, young, 13, 13, 0, 0);
  });
  // A ball: darker to its edge.
  const round = [0, 0, 0.12, 0.42].map((alpha) => hsl(222, 34, 20, alpha));
  fill(
    context,
    glow(context, { x: MIDDLE.x - 40, y: MIDDLE.y - 46 }, 0, MOON_RADIUS * 1.2, round),
    disc,
  );
  context.restore();
}

/** The heads of the cattails: black shapes, as the reeds. */
const HEAD: Tone = { hue: 224, saturation: 24, lightness: 8 };

/** The far layer: the night in the water, with the band of the milky way and the moon. */
function paintNight(random: () => number): Painting {
  const sheet = floorSheet(random, NIGHT, [
    {
      tones: [
        { hue: 230, saturation: 38, lightness: 7 },
        { hue: 218, saturation: 32, lightness: 15 },
        { hue: 240, saturation: 30, lightness: 13 },
      ],
      ...{ count: 90, sizes: [130, 330], alpha: 0.42 },
    },
    { tones: [BLACK], count: 90, sizes: [120, 230], alpha: 0.45, where: shoreOf(330, 1) },
  ]);
  paintMoon(sheet, random);
  paintMirrored(sheet, random);
  // The water is there after all: a few thin flat lines that the breath of the night draws.
  paintStrokes(sheet, [NIGHT, { hue: 212, saturation: 24, lightness: 62 }], 0.1, 150, () => ({
    center: { x: random() * WIDTH, y: random() * FORM_TILE },
    ...{
      length: between(random, 120, 420),
      width: between(random, 1.6, 3.4),
      angle: 0,
      light: random(),
    },
  }));
  return { canvas: softGround(sheet, 0.7, hsl(224, 34, 9)), tile: FORM_TILE };
}

/** The places of the ring around the arena: an oval around the moon, as large as the field. `turn` goes around it. */
function ringAt(turn: number, grow: number): Point {
  return {
    x: MIDDLE.x + Math.cos(turn) * WIDTH * 0.53 * grow,
    y: MIDDLE.y + Math.sin(turn) * 500 * grow,
  };
}

/** The trees of the ring: where they stand around the arena, their length and their thickness. */
const TREES: [turn: number, length: number, thick: number][] = [
  [0.12, 330, 44],
  [0.78, 380, 50],
  [2.28, 360, 46],
  [3.02, 340, 48],
  [3.82, 390, 52],
  [5.5, 370, 48],
];

/** A dead tree that leans over the water from `foot` to the middle: its bare boughs get thinner and fork. */
function paintDeadTree(
  sheet: Sheet,
  random: () => number,
  foot: Point,
  angle: number,
  length: number,
  thick: number,
  colors: { wood: string; rim: string },
): void {
  const { context } = sheet;
  const grow = (from: Point, turn: number, long: number, wide: number, forks: number) => {
    const bough = branch(random, winding(random, from, turn, long, 4, 0.38), wide, wide * 0.4, 0.5);
    const { points, widths } = bough;
    points.slice(1).forEach((to, step) => {
      const before = points[step] ?? to;
      stroke(context, colors.wood, widths[step] ?? 1, () => {
        traceLine(context, [before, to], 0);
      });
    });
    stroke(context, colors.rim, Math.max(wide * 0.08, 0.9), () => {
      traceLine(
        context,
        points.map(({ x, y }, step) => {
          const half = (widths[step] ?? 1) * 0.36;
          return { x: x - half, y: y - half };
        }),
        0,
      );
    });
    if (forks === 0) return;
    for (const [part, side] of [
      [0.45, -1],
      [0.68, 1],
      [0.98, -0.6],
      [0.98, 0.6],
    ] as const) {
      const start = points[Math.min(Math.floor(points.length * part), points.length - 1)];
      if (start === undefined) continue;
      grow(
        start,
        turn + side * between(random, 0.5, 0.85),
        long * between(random, 0.42, 0.6),
        wide * 0.42,
        forks - 1,
      );
    }
  };
  grow(foot, angle, length, thick, 2);
}

/** The mirror images of the ring: the same trees and reeds, longer, soft and faint in the water. */
function paintMirrored(sheet: Sheet, random: () => number): void {
  const mirror = createSheet(512, 1024, FORM_TILE);
  for (const [turn, length, thick] of TREES) {
    const foot = ringAt(turn, 0.94);
    const to = Math.atan2(MIDDLE.y - foot.y, MIDDLE.x - foot.x);
    paintDeadTree(mirror, random, foot, to + 0.14, length * 0.92, thick, {
      ...{ wood: hsl(224, 40, 4, 0.9), rim: hsl(224, 40, 4, 0) },
    });
  }
  sheet.context.globalAlpha = 0.5;
  sheet.context.drawImage(soften(mirror, 2.2), 0, 0, WIDTH, FORM_TILE);
  sheet.context.globalAlpha = 1;
}

/** The middle layer: the ring of dark reeds and dead trees around the moon, and dark banks in the rest of the tile. */
function paintRing(random: () => number): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  const reeds = (foot: Point, lean: number, long: number) => {
    for (const shift of wrapShifts(foot.y, 320, tile)) {
      paintReeds(
        context,
        random,
        foot,
        lean,
        0.85,
        {
          ...{ tone: BLACK, tip: { hue: 214, saturation: 26, lightness: 20 } },
          ...{
            blades: 15,
            cattails: random() < 0.45 ? 2 : 0,
            head: HEAD,
            length: [long * 0.5, long],
            width: 12,
          },
        },
        shift,
      );
    }
  };
  // The ring: the reeds look to the moon. At the top and the bottom they are short.
  for (let index = 0; index < 46; index++) {
    const turn = (FULL * (index + between(random, -0.3, 0.3))) / 46;
    const foot = ringAt(turn, between(random, 0.98, 1.07));
    const lean = Math.atan2(MIDDLE.y - foot.y, MIDDLE.x - foot.x) + between(random, -0.35, 0.35);
    reeds(foot, lean, 120 + 130 * Math.abs(Math.cos(turn)) + between(random, 0, 50));
  }
  for (const [turn, length, thick] of TREES) {
    const foot = ringAt(turn, 1.1);
    const lean = Math.atan2(MIDDLE.y - foot.y, MIDDLE.x - foot.x);
    paintDeadTree(sheet, random, foot, lean + between(random, -0.2, 0.2), length, thick, {
      wood: hsl(224, 34, 5),
      rim: hsl(RIM.hue, RIM.saturation, RIM.lightness, 0.8),
    });
  }
  // The way to the arena: reeds at the two banks.
  for (let index = 0; index < 34; index++) {
    const right = index % 2 === 1;
    const y = (ARENA + 560 + ((index + random()) * (tile - 1120)) / 34) % tile;
    const foot = { x: right ? WIDTH - between(random, -20, 60) : between(random, -20, 60), y };
    reeds(foot, (right ? Math.PI : 0) + between(random, -0.6, 0.6), between(random, 190, 310));
  }
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, hsl(226, 50, 2), 512, 1.8), { x: 8, y: 12 }, 0.5);
  context.globalCompositeOperation = "source-over";
  return { canvas: sheet.canvas, tile };
}

/** The near layer: only a few tips of black reeds at the two edges. The moon stays free. */
function paintTips(random: () => number): Painting {
  return paintNearby(
    3400,
    { shade: hsl(226, 50, 2), by: { x: 20, y: 30 }, alpha: 0.3, soft: 1.5 },
    (sheet) => {
      for (let index = 0; index < 8; index++) {
        const right = index % 2 === 1;
        const foot = {
          x: right ? WIDTH + 60 : -60,
          y: ((index + between(random, 0.2, 0.8)) * sheet.tile) / 8,
        };
        for (const shift of wrapShifts(foot.y, 330, sheet.tile)) {
          paintReeds(
            sheet.context,
            random,
            foot,
            right ? Math.PI : 0,
            0.9,
            {
              ...{
                tone: { ...BLACK, lightness: 3 },
                tip: { hue: 220, saturation: 30, lightness: 7 },
              },
              ...{ blades: 11, cattails: 1, head: HEAD, length: [150, 290], width: 19 },
            },
            shift,
          );
        }
      }
    },
  );
}

/** The nearest layer: black reeds far out of focus, only at the two edges. Farther in, they would wipe over the moon. */
function paintEdge(random: () => number): Painting {
  return paintFar(4000, 4, (sheet) => {
    for (let index = 0; index < 8; index++) {
      const right = index % 2 === 1;
      const base = { x: right ? WIDTH + 190 : -190, y: ((index + random()) * sheet.tile) / 8 };
      const turn = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
      const shape = leaf(base, turn, between(random, 300, 400), between(random, 60, 110), 30);
      fill(sheet.context, hsl(226, 44, 3, 0.7), () => {
        for (const shift of wrapShifts(base.y, 430, sheet.tile))
          traceLeaf(sheet.context, shape, shift);
      });
    }
  });
}

/** The light of the moon: a cool silver from the top left, and its mirror image from below, behind the figures. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#e4edff", strength: 1.95, from: [-0.6, 0.8, 1] },
    { color: "#9fc0f0", strength: 0.5, from: [0.2, -1, -0.4] },
  ],
  around: { color: "#c6d2f2", strength: 0.8 },
};

/** The form "mirror": the moon in the black water, the arena of the giant mosquito. */
export const MIRROR_ART: SceneArt = {
  ground: { paint: paintNight, speed: SPEED },
  plants: { paint: paintRing, speed: SPEED },
  workers: null,
  fliers: null,
  near: paintTips,
  blur: paintEdge,
  haze: new Color(0.006, 0.01, 0.027),
  lights: LIGHTS,
  dust: 0.05,
  arena: ARENA,
  water: {
    // Still water: the picture breathes, and nothing more.
    ground: { x: 2.2, y: 1.2, length: 260, seconds: 8 },
    films: [
      {
        ...{ pattern: starPattern, join: "one", size: { x: 1300, y: 1300 }, flow: 1 },
        drifts: [
          { x: 5, y: 2 },
          { x: 0, y: 0 },
        ],
        ...{ color: "#a9bbdc", strength: 0.62, from: 0.06, to: 0.9, mode: "light", over: "ground" },
      },
      {
        ...{ pattern: cloudPattern, join: "both", size: { x: 1700, y: 640 }, flow: 1 },
        drifts: [
          { x: 24, y: 3 },
          { x: 13, y: -2 },
        ],
        ...{ color: "#131d33", strength: 0.78, from: 0.2, to: 0.7, mode: "cover", over: "ground" },
      },
      {
        ...{ pattern: cloudPattern, join: "both", size: { x: 1500, y: 520 }, flow: 1 },
        drifts: [
          { x: 31, y: 1 },
          { x: 17, y: 2 },
        ],
        ...{ color: "#5d708f", strength: 0.22, from: 0.3, to: 0.85, mode: "cover", over: "ground" },
      },
    ],
  },
};

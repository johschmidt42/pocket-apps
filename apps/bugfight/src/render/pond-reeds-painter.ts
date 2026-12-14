import { Color } from "three";
import { waveAt } from "./forest-form-shapes.ts";
import { castShade, floorSheet, FORM_TILE, scatter, thingsSheet } from "./forest-kit.ts";
import { DAY_LIGHTS } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  soften,
  softGround,
  stroke,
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
  hsl,
  leaf,
  pick,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  BED_SPEED,
  paintFallenLeaf,
  paintFar,
  paintGravel,
  paintMussel,
  paintNearby,
  paintSandRipples,
  paintSnailShell,
  shoreOf,
  traceRibbon,
  SURFACE_SPEED,
} from "./pond-form-kit.ts";
import { paintReeds, type ReedLook } from "./pond-plants.ts";
import { thread } from "./pond-shapes.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { netPattern } from "./water-patterns.ts";

/**
 * The painter of the form "reeds" of the pond: a channel of clear green water between two walls of reeds in the forenoon,
 * seen from above. The sun shines on the sand of the ground: snail shells lie on it, the shadows of the stalks lie across
 * it, and schools of small fish swim over it. The reeds grow up to the camera: their tips move faster than their feet.
 */

const SAND: Tone = { hue: 66, saturation: 24, lightness: 37 };
const DEEP: Tone = { hue: 128, saturation: 32, lightness: 19 };
const GRAINS: Tone[] = [
  { hue: 60, saturation: 16, lightness: 30 },
  { hue: 70, saturation: 18, lightness: 42 },
  { hue: 100, saturation: 16, lightness: 32 },
  { hue: 34, saturation: 18, lightness: 36 },
];
const SHELLS: Tone[] = [
  { hue: 28, saturation: 26, lightness: 34 },
  { hue: 34, saturation: 20, lightness: 46 },
  { hue: 90, saturation: 12, lightness: 42 },
];
const SHADE = (alpha: number) => hsl(140, 46, 6, alpha);

/** The edge of the reeds at a height: how far the open channel is from the left or the right side of the field. */
export function reedEdge(y: number, right: boolean): number {
  return (
    waveAt(y, FORM_TILE, [
      { turns: 2, reach: 46, phase: right ? 1.1 : 3.6 },
      { turns: 5, reach: 24, phase: right ? 4.2 : 0.7 },
    ]) + 268
  );
}

/** A place of the open sand between the reeds. */
const onSand = (random: () => number): Point => {
  const y = random() * FORM_TILE;
  return { x: between(random, reedEdge(y, false) + 20, WIDTH - reedEdge(y, true) - 20), y };
};

/** The far layer: the sand of the channel, the dark mud under the reeds, shells, weeds and the shadows of the stalks. */
function paintBed(random: () => number): Painting {
  const sheet = floorSheet(random, SAND, [
    {
      tones: [
        { hue: 74, saturation: 26, lightness: 31 },
        { hue: 62, saturation: 22, lightness: 42 },
        { hue: 96, saturation: 26, lightness: 30 },
      ],
      ...{ count: 90, sizes: [80, 210], alpha: 0.36 },
    },
    { tones: [DEEP], count: 150, sizes: [90, 170], alpha: 0.5, where: shoreOf(250, 0.9) },
  ]);
  paintSandRipples(sheet, random, {
    ...{ count: 210, where: onSand, length: [130, 380] },
    ...{ light: hsl(64, 26, 56, 0.16), dark: hsl(92, 34, 18, 0.17) },
  });
  paintGravel(sheet, random, {
    ...{
      count: 900,
      sizes: [3, 9],
      tones: GRAINS,
      where: (own) => ({ x: own() * WIDTH, y: own() * FORM_TILE }),
    },
    shade: SHADE(0.34),
  });
  const { tile } = sheet;
  scatter(sheet, random, {
    ...{ count: 17, apart: 170, where: onSand, reach: 60, turned: true },
    paint: (context, own) => {
      paintSnailShell(context, own, between(own, 17, 34), pick(own, SHELLS, SAND));
    },
  });
  scatter(sheet, random, {
    ...{ count: 10, apart: 260, where: onSand, reach: 70, turned: true },
    paint: (context, own) => {
      paintMussel(context, between(own, 24, 40), pick(own, SHELLS, SAND));
    },
  });
  paintWeeds(sheet, random);
  // The shadows of the stalks of the left reeds lie long over the sand.
  const shade = createSheet(512, 1024, tile);
  for (let index = 0; index < 150; index++) {
    const right = index % 4 === 0;
    const y = random() * tile;
    const from = { x: right ? WIDTH + 20 : between(random, -60, reedEdge(y, false) * 0.8), y };
    const angle = right ? between(random, 2.2, 2.5) : between(random, 0.5, 0.72);
    const to = away(from, angle, between(random, 260, right ? 300 : 620));
    for (const shift of wrapShifts(y, 640, tile)) {
      stroke(shade.context, SHADE(0.5), between(random, 5, 13), () => {
        traceLine(shade.context, [from, to], shift);
      });
      if (index % 3 === 0) {
        fill(shade.context, SHADE(0.5), () => {
          traceOval(shade.context, to, 34, 11, angle, shift);
        });
      }
    }
  }
  sheet.context.globalAlpha = 0.62;
  sheet.context.drawImage(soften(shade, 2), 0, 0, WIDTH, tile);
  sheet.context.globalAlpha = 1;
  // The water gives all of it a green veil.
  sheet.context.fillStyle = hsl(124, 40, 24, 0.2);
  sheet.context.fillRect(0, 0, WIDTH, tile);
  return { canvas: softGround(sheet, 0.6, hsl(110, 30, 24)), tile };
}

/** Plants under the water: long soft ribbons that lie in the slow stream, at the edges of the channel. */
function paintWeeds(sheet: Sheet, random: () => number): void {
  for (let group = 0; group < 22; group++) {
    const y = random() * FORM_TILE;
    const right = group % 2 === 1;
    const edge = reedEdge(y, right) + between(random, -30, 70);
    const foot = { x: right ? WIDTH - edge : edge, y };
    const lines = Array.from({ length: 11 }, () =>
      thread(
        random,
        { x: foot.x + between(random, -26, 26), y: foot.y },
        Math.PI / 2 + between(random, -0.75, 0.75),
        ...([between(random, 90, 240), 12, between(random, 5, 12)] as const),
      ),
    );
    // Long flat leaves: wide in their first third, with a sharp tip.
    for (const [color, width, by] of [
      [hsl(130, 40, 11, 0.5), 17, 5],
      [hsl(118, 34, 22, 0.85), 14, 0],
      [hsl(100, 32, 33, 0.5), 4, -1],
    ] as const) {
      fill(sheet.context, color, () => {
        for (const shift of wrapShifts(y + 100, 180, FORM_TILE)) {
          for (const line of lines) {
            traceRibbon(
              sheet.context,
              line,
              (part) =>
                width *
                (0.35 + 0.65 * Math.sin(Math.PI * Math.min(part * 1.6, 1) ** 0.8)) *
                (1 - part) ** 0.6,
              shift + by,
            );
          }
        }
      });
    }
  }
}

const GREEN: ReedLook = {
  tone: { hue: 106, saturation: 34, lightness: 25 },
  tip: { hue: 86, saturation: 36, lightness: 39 },
  ...{ blades: 18, cattails: 0, length: [110, 250], width: 11 },
};

/** The middle layer: the feet of the reeds in two dense rows, old stalks on the water, and leaves between them. */
function paintFeet(random: () => number): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  // Broken stalks of the last year float at the edge of the reeds.
  for (let index = 0; index < 34; index++) {
    const y = random() * tile;
    const right = random() < 0.5;
    const edge = reedEdge(y, right) + between(random, -70, 60);
    drawTurned(
      sheet,
      random,
      { x: right ? WIDTH - edge : edge, y },
      random() * FULL,
      130,
      (own2, own) => {
        const long = between(own, 90, 230);
        const tone: Tone = { hue: 40, saturation: 24, lightness: 36 };
        stroke(own2, hsl(tone.hue, 26, 20), 9, () => {
          traceLine(
            own2,
            [
              { x: -long / 2, y: 0 },
              { x: long / 2, y: 0 },
            ],
            0,
          );
        });
        stroke(own2, hsl(tone.hue, tone.saturation, tone.lightness), 6, () => {
          traceLine(
            own2,
            [
              { x: -long / 2, y: -1 },
              { x: long / 2, y: -1 },
            ],
            0,
          );
        });
        stroke(own2, hsl(40, 26, 20, 0.7), 7, () => {
          for (const part of [-0.22, 0.2]) {
            traceLine(
              own2,
              [
                { x: long * part, y: -2 },
                { x: long * part + 2, y: 2 },
              ],
              0,
            );
          }
        });
      },
    );
  }
  for (let index = 0; index < 14; index++) {
    drawTurned(sheet, random, onSand(random), random() * FULL, 60, (own2, own) => {
      paintFallenLeaf(
        own2,
        own,
        between(own, 44, 76),
        { hue: 92, saturation: 26, lightness: 35 },
        true,
      );
    });
  }
  const clumps = 92;
  for (let index = 0; index < clumps; index++) {
    const right = index % 2 === 1;
    const y = ((index + random()) * tile) / clumps;
    // The first clumps stand at the side of the field, the others at the edge of the channel.
    const inset =
      reedEdge(y, right) *
      (index % 4 < 2 ? between(random, 0.1, 0.45) : between(random, 0.55, 0.9));
    const foot = { x: right ? WIDTH - inset : inset, y };
    const lean = right ? between(random, -0.7, 0.7) : Math.PI + between(random, -0.7, 0.7);
    for (const shift of wrapShifts(y, 260, tile))
      paintReeds(context, random, foot, lean, 2.2, GREEN, shift);
  }
  castShade(sheet, hsl(140, 50, 4), { x: 12, y: 16 }, 0.5, 1.5);
  return { canvas: sheet.canvas, tile };
}

/** The near layer: the tall reeds and cattails, which lean over the channel from both sides. */
function paintTall(random: () => number): Painting {
  return paintNearby(
    3400,
    { shade: hsl(140, 50, 4), by: { x: 30, y: 42 }, alpha: 0.5, soft: 0.9 },
    (sheet) => {
      const count = 22;
      for (let index = 0; index < count; index++) {
        const right = index % 2 === 1;
        const foot = {
          x: right ? WIDTH + between(random, -20, 70) : -between(random, -20, 70),
          y: ((index + between(random, 0.1, 0.9)) * sheet.tile) / count,
        };
        for (const shift of wrapShifts(foot.y, 420, sheet.tile)) {
          paintReeds(
            sheet.context,
            random,
            foot,
            right ? Math.PI : 0,
            1.25,
            {
              tone: { hue: 98, saturation: 36, lightness: 24 },
              tip: { hue: 78, saturation: 38, lightness: 40 },
              ...{ blades: 13, cattails: index % 3 === 0 ? 3 : 1, length: [170, 360], width: 18 },
            },
            shift,
          );
        }
      }
    },
  );
}

/** The nearest layer: broad leaves of reeds at the two edges, far out of focus. */
function paintBlur(random: () => number): Painting {
  return paintFar(4000, 3.4, (sheet) => {
    for (let index = 0; index < 8; index++) {
      const right = index % 2 === 1;
      const base = { x: right ? WIDTH + 160 : -160, y: ((index + random()) * sheet.tile) / 8 };
      const long = between(random, 380, 560);
      const turn = (right ? Math.PI : 0) + between(random, -0.6, 0.6);
      const shape = leaf(base, turn, long, between(random, 70, 120), between(random, -50, 50));
      fill(sheet.context, hsl(110, 44, 9, 0.7), () => {
        for (const shift of wrapShifts(base.y, long, sheet.tile))
          traceLeaf(sheet.context, shape, shift);
      });
    }
  });
}

/** A minnow from above: a slim pale body with a dark back, small fins and a forked tail. */
function paintMinnow(context: CanvasRenderingContext2D): void {
  const body = leaf({ x: -0.36, y: 0 }, 0, 0.82, 0.16, 0);
  fill(context, hsl(120, 22, 14, 0.9), () => {
    context.moveTo(-0.3, 0);
    context.lineTo(-0.49, -0.08);
    context.lineTo(-0.43, 0);
    context.lineTo(-0.49, 0.08);
    context.closePath();
    for (const side of [-1, 1]) {
      context.moveTo(0.22, side * 0.04);
      context.lineTo(0.08, side * 0.13);
      context.lineTo(0.1, side * 0.04);
      context.closePath();
    }
  });
  fill(context, hsl(110, 20, 24), () => {
    traceLeaf(context, body, 0);
  });
  stroke(context, hsl(100, 18, 62, 0.8), 0.022, () => {
    context.moveTo(-0.3, -0.018);
    context.quadraticCurveTo(0.1, -0.075, 0.4, -0.02);
  });
}

/** The form "reeds": the channel through the reeds in the forenoon. */
export const REEDS_ART: SceneArt = {
  ground: { paint: paintBed, speed: BED_SPEED },
  plants: { paint: paintFeet, speed: SURFACE_SPEED },
  workers: null,
  fliers: null,
  near: paintTall,
  blur: paintBlur,
  haze: new Color(0.02, 0.06, 0.026),
  lights: { ...DAY_LIGHTS, around: { color: "#f4ffe9", strength: 0.88 } },
  dust: DAY_DUST,
  water: {
    ground: { x: 5, y: 4, length: 330, seconds: 4.4 },
    near: { x: 9, y: 4, length: 760, seconds: 4.6 },
    films: [
      {
        ...{ pattern: netPattern, join: "least", size: { x: 760, y: 700 }, flow: 1 },
        drifts: [
          { x: 22, y: 9 },
          { x: -17, y: -15 },
        ],
        ...{ color: "#d9f0a8", strength: 0.22, from: 0.1, to: 0.75, mode: "light", over: "ground" },
      },
    ],
    fish: {
      ...{ paint: paintMinnow, length: 58, slim: 0.4, schools: 3, each: 9, speed: 74 },
      opacity: 0.75,
    },
  },
};

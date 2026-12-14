import { Color } from "three";
import { waveAt } from "./forest-form-shapes.ts";
import { castShade, floorSheet, FORM_TILE, paintStrokes, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  paintLump,
  softGround,
  stroke,
  traceBlob,
  traceLeaf,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  between,
  blob,
  hsl,
  leaf,
  pick,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintMossCushion } from "./plant-brushes.ts";
import {
  BED_SPEED,
  paintFallenLeaf,
  paintFar,
  paintFoam,
  paintGravel,
  paintNearby,
  paintStick,
  shoreOf,
  traceRibbon,
  type Where,
} from "./pond-form-kit.ts";
import type { Context } from "./forest-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { netPattern, streakPattern } from "./water-patterns.ts";

/**
 * The painter of the form "brook" of the pond: the brook after the rain, seen from above. Fast water streams down the
 * picture over amber brown gravel and gets green in the deep channels at the sides. Round stones stand in it, each with a
 * cushion of water above and a tail of foam below. Sticks and leaves drift by. In the middle lies a wide, quiet bed of
 * gravel: the arena of the master builder, the larva of the caddisfly.
 */

const GRAVEL: Tone[] = [
  { hue: 30, saturation: 26, lightness: 31 },
  { hue: 24, saturation: 22, lightness: 26 },
  { hue: 34, saturation: 22, lightness: 38 },
  { hue: 70, saturation: 14, lightness: 34 },
  { hue: 200, saturation: 6, lightness: 36 },
];
const DEEP_GRAVEL: Tone[] = [
  { hue: 98, saturation: 26, lightness: 22 },
  { hue: 112, saturation: 26, lightness: 27 },
  { hue: 84, saturation: 22, lightness: 30 },
  { hue: 130, saturation: 24, lightness: 19 },
];
const STONES: Tone[] = [
  { hue: 206, saturation: 8, lightness: 40 },
  { hue: 30, saturation: 10, lightness: 37 },
  { hue: 180, saturation: 8, lightness: 34 },
  { hue: 214, saturation: 10, lightness: 31 },
];
const MOSS: Tone[] = [
  { hue: 100, saturation: 32, lightness: 28 },
  { hue: 112, saturation: 30, lightness: 24 },
];
const FOAM: Tone = { hue: 170, saturation: 10, lightness: 74 };
const SHADE = (alpha: number) => hsl(60, 40, 5, alpha);

/** The stones in the stream: their middle and their size. The middle of the field stays free. */
const ROCKS: [x: number, y: number, size: number][] = [
  [150, 170, 118],
  [330, 320, 62],
  [1480, 380, 132],
  [1290, 250, 54],
  [90, 800, 92],
  [1540, 930, 88],
  [1360, 1040, 66],
  [210, 1240, 124],
  [400, 1390, 50],
  [1510, 1620, 128],
  [110, 1830, 96],
  [290, 1940, 58],
  [1410, 2150, 72],
  [1550, 2260, 104],
  [180, 2440, 120],
  [370, 2560, 56],
  [1470, 2760, 122],
  [1280, 2870, 58],
  [120, 3000, 88],
];
/** The middle of the arena: there the gravel is fine and bright. */
const ARENA = 1600;

/** The edge of the deep channels: how far each reaches from its side of the field. */
function channelEdge(y: number, right: boolean): number {
  const waves = [
    { turns: 1, reach: 50, phase: right ? 0.4 : 2.2 },
    { turns: 3, reach: 44, phase: right ? 2.6 : 5 },
  ];
  return 330 + waveAt(y, FORM_TILE, waves);
}

/** A place on the bed of gravel between the two channels, or in the channels. */
const onBed: Where = (random) => {
  const y = random() * FORM_TILE;
  return { x: between(random, channelEdge(y, false) - 40, WIDTH - channelEdge(y, true) + 40), y };
};
const inChannel: Where = (random) => {
  const y = random() * FORM_TILE;
  const right = random() < 0.5;
  const inset = channelEdge(y, right) * random();
  return { x: right ? WIDTH - inset : inset, y };
};

/** The far layer: the gravel of the bed, amber in the shallow middle and green in the deep channels. */
function paintBed(random: () => number): Painting {
  const sheet = floorSheet(random, { hue: 34, saturation: 24, lightness: 25 }, [
    {
      tones: [
        { hue: 28, saturation: 28, lightness: 22 },
        { hue: 36, saturation: 24, lightness: 32 },
        { hue: 52, saturation: 20, lightness: 27 },
      ],
      ...{ count: 80, sizes: [90, 240], alpha: 0.4 },
    },
    {
      tones: [
        { hue: 118, saturation: 30, lightness: 17 },
        { hue: 100, saturation: 28, lightness: 23 },
      ],
      ...{ count: 150, sizes: [90, 170], alpha: 0.55, where: inChannel },
    },
  ]);
  paintGravel(sheet, random, {
    ...{
      count: 900,
      sizes: [6, 30],
      tones: DEEP_GRAVEL,
      where: inChannel,
      shade: hsl(120, 50, 4, 0.4),
    },
  });
  paintGravel(sheet, random, {
    ...{ count: 2300, sizes: [4, 17], tones: GRAVEL, where: onBed, shade: SHADE(0.42) },
  });
  // The middle of the arena is fine and even.
  const { context } = sheet;
  const quiet = blob(random, { x: WIDTH / 2, y: ARENA }, 330, 0.12, 14, 0.8);
  fill(context, hsl(36, 22, 33, 0.34), () => {
    traceBlob(context, quiet, 0);
  });
  // The water over the gravel: long strokes along the stream, curved around nothing yet: the film makes it fast.
  paintStrokes(
    sheet,
    [
      { hue: 110, saturation: 30, lightness: 12 },
      { hue: 80, saturation: 22, lightness: 42 },
      { hue: 120, saturation: 18, lightness: 58 },
    ],
    0.13,
    900,
    () => ({
      center: { x: random() * WIDTH, y: random() * FORM_TILE },
      ...{ length: between(random, 70, 260), width: between(random, 2, 7) },
      ...{ angle: Math.PI / 2 + between(random, -0.1, 0.1), light: random() ** 1.3 },
    }),
  );
  return { canvas: softGround(sheet, 0.55, hsl(60, 24, 22)), tile: FORM_TILE };
}

/** The water at a stone, around its middle: foam above it, strands of white water around it, and a tail of foam below. */
function paintWake(context: Context, random: () => number, size: number): void {
  // The calm dark water behind the stone.
  for (const [grow, alpha] of [
    [1, 0.22],
    [0.74, 0.24],
  ] as const) {
    fill(context, hsl(110, 36, 8, alpha), () => {
      context.moveTo(-size * 0.85 * grow, size * 0.1);
      context.bezierCurveTo(
        ...([
          -size * 0.8 * grow,
          size * 1.3 * grow,
          -size * 0.2,
          size * 2,
          0,
          size * 2.9 * grow,
        ] as const),
      );
      context.bezierCurveTo(
        ...([
          size * 0.2,
          size * 2,
          size * 0.8 * grow,
          size * 1.3 * grow,
          size * 0.85 * grow,
          size * 0.1,
        ] as const),
      );
      context.closePath();
    });
  }
  // Strands that start at the front of the stone, part around it and run out below: no two are the same.
  for (let strand = 0; strand < 16; strand++) {
    const side = strand % 2 === 0 ? 1 : -1;
    const out = between(random, 1.02, 1.34);
    const start = between(random, 0.1, 1.1);
    const long = between(random, 1.1, 3.2);
    const phase = random() * 6;
    const points = Array.from({ length: 20 }, (_, step) => {
      const part = step / 19;
      // First around the front of the stone, then down with the stream, a little to the middle.
      const turn = -Math.PI / 2 + start + (Math.PI * 0.62 - start) * Math.min(part * 2.2, 1);
      const down = Math.max(part - 0.45, 0) * long * 1.8;
      const pull = 1 - 0.16 * down;
      return {
        x: side * size * (out * Math.cos(turn) * pull + 0.035 * Math.sin(part * 14 + phase)),
        y: size * (out * Math.sin(turn) + down),
      };
    });
    const width = size * between(random, 0.04, 0.12);
    const { hue, saturation, lightness } = FOAM;
    fill(context, hsl(hue, saturation, lightness, between(random, 0.12, 0.34)), () => {
      traceRibbon(context, points, (part) => width * Math.sin(Math.PI * part) ** 0.7);
    });
  }
  for (const [y, reach, count] of [
    [1.4, { x: size * 0.6, y: size * 0.8 }, size * 2.2],
    [2.4, { x: size * 0.34, y: size * 1.1 }, size * 1.2],
    [-0.98, { x: size * 0.75, y: size * 0.15 }, size * 0.9],
  ] as const) {
    context.save();
    context.translate(0, size * y);
    paintFoam(context, random, reach, Math.round(count), FOAM);
    context.restore();
  }
}

/** The middle layer: the round stones with moss, their wakes, and sticks that got stuck between them. */
function paintStones(random: () => number): Painting {
  const sheet = thingsSheet();
  const put = (
    at: Point,
    size: number,
    reach: number,
    draw: (context: Context, own: () => number) => void,
  ) => {
    drawTurned(sheet, random, at, 0, size * reach, draw);
  };
  for (const [x, y, size] of ROCKS) {
    put({ x, y }, size, 4.4, (context, own) => {
      paintWake(context, own, size);
    });
  }
  // Sticks that lie across two stones.
  for (const [x, y, long, turn] of [
    [250, 250, 330, 0.75],
    [1420, 990, 300, 2.5],
    [200, 1890, 300, 0.5],
    [1480, 2210, 280, 2.2],
    [290, 2510, 270, 0.9],
  ] as const) {
    drawTurned(sheet, random, { x, y }, turn, 200, (context, own) => {
      paintStick(context, own, long, { hue: 26, saturation: 22, lightness: 27 });
    });
  }
  for (const [x, y, size] of ROCKS) {
    put({ x, y }, size, 1.5, (context, own) => {
      const tone = pick(own, STONES, FOAM);
      const shape = blob(own, { x: 0, y: 0 }, size, 0.1, 11, between(own, 0.82, 1), own() * 3);
      paintLump(context, shape, size, tone, 0.55);
      // The wet foot of the stone is darker: a ring at its edge.
      context.save();
      context.beginPath();
      traceBlob(context, shape, 0);
      context.clip();
      stroke(context, hsl(tone.hue, tone.saturation + 8, 10, 0.4), size * 0.2, () => {
        traceBlob(context, shape, 0);
      });
      fill(context, hsl(tone.hue, 8, 18, 0.35), () => {
        for (let speck = 0; speck < size * 0.6; speck++) {
          const at = { x: between(own, -size, size), y: between(own, -size, size) };
          traceOval(context, at, between(own, 1, 3.4), between(own, 1, 2.4), 0, 0);
        }
      });
      context.restore();
      if (size < 80) return;
      for (let cushion = 0; cushion < 3; cushion++) {
        context.save();
        context.translate(between(own, -0.5, 0.2) * size, between(own, -0.55, 0.15) * size);
        paintMossCushion(context, own, size * between(own, 0.16, 0.3), 0.7, MOSS);
        context.restore();
      }
    });
  }
  for (let index = 0; index < 22; index++) {
    drawTurned(sheet, random, shoreOf(420, 0.9)(random), random() * 6, 60, (context, own) => {
      const tone: Tone = { hue: pick(own, [26, 82, 100], 82), saturation: 24, lightness: 30 };
      paintFallenLeaf(context, own, between(own, 40, 72), tone, own() < 0.5);
    });
  }
  castShade(sheet, hsl(100, 50, 4), { x: 10, y: 14 }, 0.42, 1.5);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The near layer: long grass of the banks that hangs over the water and points down the stream. */
function paintGrass(random: () => number): Painting {
  return paintNearby(
    3400,
    { shade: hsl(110, 50, 4), by: { x: 26, y: 38 }, alpha: 0.45, soft: 1.2 },
    (sheet) => {
      for (let index = 0; index < 12; index++) {
        const right = index % 2 === 1;
        const base = {
          x: right ? WIDTH + 30 : -30,
          y: ((index + between(random, 0.1, 0.9)) * sheet.tile) / 12,
        };
        const blades = Array.from({ length: 15 }, () => {
          const long = between(random, 170, 380);
          const out = (right ? -1 : 1) * long * between(random, 0.32, 0.62);
          const start = { x: base.x, y: base.y + between(random, -60, 60) };
          return {
            start,
            turn: { x: start.x + out * 0.9, y: start.y + long * 0.12 },
            tip: { x: start.x + out, y: start.y + long * 0.8 },
          };
        });
        for (const [color, width] of [
          [hsl(112, 34, 11), 17],
          [hsl(100, 36, 22), 11],
          [hsl(88, 34, 36, 0.55), 2.6],
        ] as const) {
          for (const shift of wrapShifts(base.y, 440, sheet.tile)) {
            stroke(sheet.context, color, width, () => {
              for (const { start, turn, tip } of blades) {
                sheet.context.moveTo(start.x, start.y + shift);
                sheet.context.quadraticCurveTo(turn.x, turn.y + shift, tip.x, tip.y + shift);
              }
            });
          }
        }
      }
    },
  );
}

/** The nearest layer: leaves of an alder over the brook, far out of focus. */
function paintBlur(random: () => number): Painting {
  return paintFar(4000, 4, (sheet) => {
    for (let index = 0; index < 6; index++) {
      const right = index % 2 === 0;
      const base = { x: right ? WIDTH + 230 : -230, y: ((index + random()) * sheet.tile) / 6 };
      const turn = (right ? Math.PI : 0) + between(random, -0.5, 0.5);
      const shape = leaf(base, turn, between(random, 460, 620), between(random, 240, 330), 30);
      fill(sheet.context, hsl(120, 46, 6, 0.6), () => {
        for (const shift of wrapShifts(base.y, 640, sheet.tile))
          traceLeaf(sheet.context, shape, shift);
      });
    }
  });
}

/** A twig with two leaves on it, as the rain tore it off. */
function paintTwig(context: CanvasRenderingContext2D, random: () => number): void {
  paintStick(context, random, 0.84, { hue: 26, saturation: 24, lightness: 28 });
  for (const [x, turn] of [
    [0.1, -0.8],
    [-0.14, 0.9],
  ] as const) {
    context.save();
    context.translate(x + Math.cos(turn) * 0.17, Math.sin(turn) * 0.17);
    context.rotate(turn);
    paintFallenLeaf(context, random, 0.32, { hue: 94, saturation: 28, lightness: 33 }, false);
    context.restore();
  }
}

/** After the rain: the sun comes through again, warm and low. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff4e0", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#eaf6e4", strength: 0.9 },
};

/** The form "brook": the wild brook after the rain, and the arena of the master builder. */
export const BROOK_ART: SceneArt = {
  ground: { paint: paintBed, speed: BED_SPEED },
  // The stones stand on the ground: they move with it.
  plants: { paint: paintStones, speed: BED_SPEED },
  workers: null,
  fliers: null,
  near: paintGrass,
  blur: paintBlur,
  haze: new Color(0.032, 0.042, 0.016),
  lights: LIGHTS,
  dust: 0.16,
  arena: ARENA,
  water: {
    ground: { x: 5, y: 9, length: 260, seconds: 1.5 },
    near: { x: 6, y: 3, length: 700, seconds: 3.4 },
    films: [
      {
        ...{ pattern: netPattern, join: "least", size: { x: 560, y: 1150 }, flow: 1 },
        drifts: [
          { x: 10, y: -240 },
          { x: -12, y: -150 },
        ],
        ...{ color: "#cfdfae", strength: 0.12, from: 0.12, to: 0.8, mode: "light", over: "ground" },
      },
      // The streaks of the fast water, over the gravel and over its slower part.
      {
        ...{ pattern: streakPattern, join: "one", size: { x: 1250, y: 1500 }, flow: 1 },
        drifts: [
          { x: 0, y: -430 },
          { x: 0, y: 0 },
        ],
        ...{ color: "#cfe0d4", strength: 0.3, from: 0.12, to: 0.95, mode: "cover", over: "ground" },
      },
    ],
    drifters: {
      paints: [
        paintTwig,
        (context, random) => {
          paintFallenLeaf(context, random, 0.8, { hue: 96, saturation: 30, lightness: 35 }, false);
        },
        (context, random) => {
          paintStick(context, random, 0.9, { hue: 24, saturation: 22, lightness: 30 });
        },
        (context, random) => {
          paintFallenLeaf(context, random, 0.84, { hue: 26, saturation: 32, lightness: 32 }, true);
        },
        (context, random) => {
          context.scale(0.01, 0.01);
          paintFoam(context, random, { x: 42, y: 26 }, 110, FOAM);
        },
      ],
      ...{ count: 15, sizes: [52, 120], down: 225, side: 5, swing: 22, turns: 0.12 },
    },
  },
};

/** A line of the stream that the tests check: the stones keep the middle of the arena free. */
export const BROOK_ROCKS = ROCKS.map(([x, y, size]) => ({ center: { x, y }, radius: size }));

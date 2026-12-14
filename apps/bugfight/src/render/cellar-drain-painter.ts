import { Color } from "three";
import { paintCollar, paintPipe, PIPE_IRON } from "./cellar-boiler-things.ts";
import {
  CELLAR_SPEED,
  fillEach,
  ORIGIN,
  ovalOutline,
  paintAir,
  paintRivets,
  paintShade,
  putOn,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  soften,
  softGround,
  stroke,
  traceBlob,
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
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { within } from "./picnic-form-kit.ts";
import { paintNearby } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { cloudPattern, netPattern } from "./water-patterns.ts";

/**
 * The painter of the form "drain" of the cellar: the old drain of the house, seen from above. Dark green water flows slowly
 * over the bricks of a channel that bends. It is only a thin film: the bricks show through it. At both sides are ledges of
 * wet glazed bricks with moss, rust, iron lids and small gutters that bring more water.
 * The bed of the channel is the ground, with the films of the water over it. The ledges are in the layer of the plants and
 * hide the water where they are.
 */

const TURN = FULL / FORM_TILE;

/** The middle of the channel at this place down the tile, and half its width. Both repeat with the tile. */
const channelAt = (y: number) => WIDTH / 2 + 130 * Math.sin(y * TURN + 0.8);
const HALF = 372;
/** The gutters from the walls: the side, the place down the tile, and half their width. */
const GUTTERS = [
  { right: false, y: 700 },
  { right: true, y: 1650 },
  { right: false, y: 2560 },
];
const GUTTER = 58;

/** The glazed bricks of the ledges, and the bricks of the bed under the water. */
const GLAZE: Tone[] = [
  { hue: 166, saturation: 20, lightness: 35 },
  { hue: 158, saturation: 17, lightness: 31 },
  { hue: 174, saturation: 18, lightness: 38 },
  { hue: 150, saturation: 14, lightness: 34 },
  { hue: 30, saturation: 12, lightness: 34 },
];
const BED: Tone[] = [
  { hue: 132, saturation: 18, lightness: 34 },
  { hue: 120, saturation: 16, lightness: 30 },
  { hue: 146, saturation: 18, lightness: 37 },
  { hue: 84, saturation: 16, lightness: 31 },
];

type Brick = { center: Point; outline: Point[]; reach: number };

/** Paints bricks of some tones: each tone at once, with a dark edge, its face, and the wet light on it. */
function paintBricks(sheet: Sheet, bricks: Brick[], tones: Tone[], gloss: number): void {
  tones.forEach((tone, index) => {
    const some = bricks.filter(
      (_, nth) => (nth * 7 + Math.floor(nth / 5)) % tones.length === index,
    );
    for (const [color, part, by] of [
      [toneColor(tone, -11), 1, 0],
      [toneColor(tone, 0), 0.94, -1.5],
      [toneColor(tone, 5, 0.7), 0.7, -3],
      [toneColor(tone, 30, gloss), 0.3, -9],
    ] as const) {
      fillEach(sheet.context, color, some, ({ center, outline, reach }) => {
        for (const shift of wrapShifts(center.y, reach, sheet.tile)) {
          traceLine(
            sheet.context,
            outline.map(({ x, y }) => ({
              x: center.x + x * part + by,
              y: center.y + y * part + by,
            })),
            shift,
            true,
          );
        }
      });
    }
  });
}

/** One brick around its own middle, turned, with worn corners. */
function brickAt(random: Random, center: Point, wide: number, high: number, turn: number): Brick {
  const [half, side, worn] = [wide / 2, high / 2, 5];
  const corners: Point[] = [
    { x: -half + worn, y: -side },
    { x: half - worn, y: -side },
    { x: half, y: -side + worn },
    { x: half, y: side - worn },
    { x: half - worn, y: side },
    { x: -half + worn, y: side },
    { x: -half, y: side - worn },
    { x: -half, y: -side + worn },
  ];
  const outline = corners.map((corner) => {
    const [x, y] = [corner.x + between(random, -1.6, 1.6), corner.y + between(random, -1.6, 1.6)];
    return {
      x: x * Math.cos(turn) - y * Math.sin(turn),
      y: x * Math.sin(turn) + y * Math.cos(turn),
    };
  });
  return { center, outline, reach: wide };
}

/** The far layer: the bed of the channel. Its bricks lie along the water, with slime, silt and small stones on them. */
function paintBed(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(150, 30, 9);
  context.fillRect(0, 0, WIDTH, tile);
  const bricks: Brick[] = [];
  const [wide, long] = [57, tile / 22];
  for (let column = -1; column < WIDTH / wide + 1; column++) {
    for (let row = 0; row < 22; row++) {
      const y = (row + (column % 2 === 0 ? 0 : 0.5) + 0.25) * long;
      const x = (column + 0.5) * wide;
      bricks.push(brickAt(random, { x, y }, wide - 7, long - 8, between(random, -0.012, 0.012)));
    }
  }
  paintBricks(sheet, bricks, BED, 0.1);
  const soft = createSheet(256, 512, tile);
  for (let patch = 0; patch < 120; patch++) {
    const y = random() * tile;
    const off = between(random, -1, 1);
    const size = between(random, 40, 150);
    const shape = blob(random, { x: channelAt(y) + off * HALF, y }, size * 0.6, 0.34, 10);
    const slime = patch % 3 !== 0;
    const color = slime ? hsl(128, 44, 9, 0.2 + 0.14 * Math.abs(off)) : hsl(96, 20, 52, 0.12);
    fill(soft.context, color, () => {
      for (const shift of wrapShifts(y, size, tile)) {
        traceBlob(
          soft.context,
          shape.map((point) => ({ x: point.x, y: y + (point.y - y) * 1.8 })),
          shift,
        );
      }
    });
  }
  // The water is deeper in the middle of the channel: darker and greener.
  for (const part of [0.82, 0.62, 0.4]) {
    const edge = (side: number) =>
      Array.from({ length: 65 }, (_, step) => {
        const y = (step / 64) * tile;
        return { x: channelAt(y) + side * HALF * part, y };
      });
    fill(soft.context, hsl(156, 60, 7, 0.17), () => {
      traceLine(soft.context, [...edge(-1), ...edge(1).reverse()], 0, true);
    });
  }
  context.drawImage(soften(soft, 3), 0, 0, WIDTH, tile);
  const stones = Array.from({ length: 170 }, () => {
    const y = random() * tile;
    const center = { x: channelAt(y) + HALF * between(random, -1, 1), y };
    return { center, size: 4 + 11 * random() ** 2.4 };
  });
  for (const [color, by, part] of [
    [shade(0.4), 3, 1.1],
    [hsl(140, 12, 33), 0, 1],
    [hsl(130, 14, 50, 0.7), -2, 0.5],
  ] as const) {
    fillEach(context, color, stones, ({ center, size }) => {
      for (const shift of wrapShifts(center.y, 20, tile)) {
        const place = { x: center.x + by, y: center.y + by };
        traceOval(context, place, size * part, size * 0.75 * part, 0.4, shift);
      }
    });
  }
  return { canvas: softGround(sheet, 0.7, hsl(150, 26, 12)), tile };
}

/** The middle layer: the two ledges with their bricks, cut out where the water is, and what is on them. */
function paintLedges(random: Random): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  context.fillStyle = hsl(168, 26, 10);
  context.fillRect(0, 0, WIDTH, tile);
  const rows = 60;
  const high = tile / rows;
  const bricks: Brick[] = [];
  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) * high;
    for (let x = row % 2 === 0 ? -30 : -92; x < WIDTH + 70; x += 124) {
      if (Math.abs(x - channelAt(y)) < HALF - 80) continue;
      bricks.push(brickAt(random, { x, y }, 124 - 5, high - 5, between(random, -0.01, 0.01)));
    }
  }
  paintBricks(sheet, bricks, GLAZE, 0.42);
  paintGrime(sheet, random);
  cutChannel(sheet);
  paintCurbs(sheet, random);
  paintMoss(sheet, random);
  paintLedgeThings(sheet, random);
  return { canvas: sheet.canvas, tile };
}

/** Dark water marks, green slime and rust on the ledges. */
function paintGrime({ context, tile }: Sheet, random: Random): void {
  const soft = createSheet(256, 512, tile);
  for (let patch = 0; patch < 90; patch++) {
    const y = random() * tile;
    const side = random() < 0.5 ? -1 : 1;
    const x = channelAt(y) + side * (HALF + 260 * random());
    const size = between(random, 40, 130);
    const color =
      [hsl(170, 50, 4, 0.2), hsl(112, 34, 20, 0.2), hsl(22, 44, 24, 0.14)][patch % 3] ?? "";
    fill(soft.context, color, () => {
      const shape = blob(random, { x, y }, size, 0.36, 10, between(random, 0.6, 1));
      for (const shift of wrapShifts(y, size * 1.4, tile)) traceBlob(soft.context, shape, shift);
    });
  }
  context.drawImage(soften(soft, 3), 0, 0, WIDTH, tile);
}

const edgeLine = (tile: number, side: number, by = 0) =>
  Array.from({ length: 129 }, (_, step) => {
    const y = -20 + (step / 128) * (tile + 40);
    return { x: channelAt(y) + side * (HALF + by), y };
  });

/** Cuts the water out of the ledges: the channel and the gutters. Then the ledges throw their shade on it. */
function cutChannel({ context, tile }: Sheet): void {
  // Its points go in the same direction as those of a box: else the two are no one shape in the clip.
  const water = (by: number) => () => {
    traceLine(context, [...edgeLine(tile, 1, by), ...edgeLine(tile, -1, by).reverse()], 0, true);
  };
  const gutter = (by: number) => () => {
    for (const { right, y } of GUTTERS) {
      const high = GUTTER + by;
      const from = right ? channelAt(y) + HALF - 60 : -20;
      const to = right ? WIDTH + 20 : channelAt(y) - HALF + 60;
      context.rect(from, y - high, to - from, high * 2);
    }
  };
  context.globalCompositeOperation = "destination-out";
  fill(context, "#000", water(0));
  fill(context, "#000", gutter(0));
  context.globalCompositeOperation = "source-over";
  // The light comes from the top left: the left ledge and the upper side of a gutter throw the long shade.
  context.save();
  context.beginPath();
  water(0)();
  gutter(0)();
  context.clip();
  for (let step = 0; step < 14; step++) {
    const line = edgeLine(tile, -1, 0);
    stroke(context, shade(0.05), 12 + step * 9, () => {
      traceLine(context, line, 0);
      for (const { right, y } of GUTTERS) {
        context.moveTo(right ? channelAt(y) + HALF : 0, y - GUTTER);
        context.lineTo(right ? WIDTH : channelAt(y) - HALF, y - GUTTER);
      }
    });
  }
  for (let step = 0; step < 6; step++) {
    stroke(context, shade(0.07), 8 + step * 8, () => {
      traceLine(context, edgeLine(tile, 1, 0), 0);
    });
  }
  context.restore();
}

/** The curbs: round glazed bricks on their small side along the water, and a wet line of light where they end. */
function paintCurbs(sheet: Sheet, random: Random): void {
  const { tile } = sheet;
  const bricks: Brick[] = [];
  const count = 72;
  for (const side of [-1, 1]) {
    for (let index = 0; index < count; index++) {
      const y = ((index + 0.5) * tile) / count;
      const gutter = GUTTERS.some(
        (one) => one.right === side > 0 && Math.abs(one.y - y) < GUTTER + 18,
      );
      if (gutter) continue;
      const slope = Math.atan2(channelAt(y + 4) - channelAt(y - 4), 8);
      const center = { x: channelAt(y) + side * (HALF + 26), y };
      bricks.push(brickAt(random, center, 66, tile / count - 5, -slope));
    }
  }
  for (const { right, y } of GUTTERS) {
    for (const side of [-1, 1]) {
      const edge = right ? channelAt(y) + HALF + 30 : channelAt(y) - HALF - 30;
      for (let x = edge; right ? x < WIDTH + 40 : x > -40; x += right ? 45 : -45) {
        const center = { x, y: y + side * (GUTTER + 24) };
        bricks.push(brickAt(random, center, 40, 60, 0));
      }
    }
  }
  const tones = GLAZE.slice(0, 4).map((tone) => ({ ...tone, lightness: tone.lightness + 6 }));
  paintBricks(sheet, bricks, tones, 0.6);
  for (const side of [-1, 1]) {
    stroke(sheet.context, hsl(150, 30, 70, 0.1), 5, () => {
      traceLine(sheet.context, edgeLine(tile, side, -8), 0);
    });
  }
}

/** Cushions of moss on the curbs and in the corners: many small heads in three greens. */
function paintMoss(sheet: Sheet, random: Random): void {
  const { context, tile } = sheet;
  for (let clump = 0; clump < 30; clump++) {
    const y = random() * tile;
    const side = random() < 0.5 ? -1 : 1;
    const deep = random() < 0.75 ? between(random, 0, 60) : between(random, 120, 330);
    const center = { x: channelAt(y) + side * (HALF + deep), y };
    const size = between(random, 22, 62);
    const slope = Math.PI / 2 - Math.atan2(channelAt(y + 4) - channelAt(y - 4), 8);
    const heads = Array.from({ length: Math.round(size * 1.5) }, () => {
      const turn = random() * FULL;
      const far = size * Math.sqrt(random());
      const [x, across] = [Math.cos(turn) * far * 1.5, Math.sin(turn) * far * 0.62];
      return {
        x: center.x + x * Math.cos(slope) - across * Math.sin(slope),
        y: center.y + x * Math.sin(slope) + across * Math.cos(slope),
        size: between(random, 4, 9.5),
      };
    });
    for (const [color, by, part] of [
      [shade(0.35), 4, 1.15],
      [hsl(104, 34, 15), 0, 1],
      [hsl(96, 34, 25), -1.6, 0.76],
      [hsl(86, 32, 38, 0.85), -3, 0.36],
    ] as const) {
      fillEach(context, color, heads, ({ x, y: down, size: own }) => {
        for (const shift of wrapShifts(y, 130, tile)) {
          traceOval(context, { x: x + by, y: down + by }, own * part, own * part, 0, shift);
        }
      });
    }
  }
}

/** The iron things: the pipes at the gutters, two round lids, and the rungs of a ladder. */
function paintLedgeThings(sheet: Sheet, random: Random): void {
  const put = putOn(sheet, random);
  for (const { right, y } of GUTTERS) {
    put({ x: right ? WIDTH : 0, y }, right ? Math.PI : 0, 220, (context, own) => {
      const pipe = [
        { x: -60, y: 0 },
        { x: 82, y: 0 },
      ];
      within(
        context,
        () => {
          context.rect(-60, -120, 160, 300);
        },
        () => {
          paintPipe(context, own, pipe, 106, PIPE_IRON);
        },
      );
      at(context, 88, () => {
        paintCollar(context, 106, PIPE_IRON);
      });
    });
  }
  for (const [x, y, size] of [
    [165, 1560, 106],
    [1440, 560, 118],
    [1470, 2780, 96],
  ] as const) {
    put({ x, y }, random() * FULL, size * 1.7, (context, own) => {
      paintLid(context, own, size);
    });
  }
}

function at(context: Context, x: number, draw: () => void): void {
  context.save();
  context.translate(x, 0);
  draw();
  context.restore();
}

/** A round iron lid with slots over a deep hole, its rust on the bricks around it. */
function paintLid(context: Context, random: Random, radius: number): void {
  const iron: Tone = { hue: 190, saturation: 8, lightness: 30 };
  for (let spot = 0; spot < 9; spot++) {
    const place = away(ORIGIN, random() * FULL, radius * between(random, 0.8, 1.15));
    fill(context, hsl(20, 52, 24, 0.14), () => {
      traceBlob(context, blob(random, place, radius * between(random, 0.2, 0.4), 0.3, 9), 0);
    });
  }
  const disc = (part: number) => () => {
    traceOval(context, ORIGIN, radius * part, radius * part, 0, 0);
  };
  paintShade(context, ovalOutline(radius), radius * 0.1, 0.8);
  fill(context, toneColor(iron, -13), disc(1));
  fill(context, toneColor(iron, 3), disc(0.95));
  stroke(context, toneColor(iron, -14), radius * 0.05, disc(0.84));
  stroke(context, toneColor(iron, 19, 0.6), radius * 0.03, () => {
    context.arc(0, 0, radius * 0.94, 2.9, 4.9);
  });
  within(context, disc(0.8), () => {
    for (const [color, width, by] of [
      [hsl(176, 40, 4), radius * 0.1, 0],
      [toneColor(iron, 20, 0.45), radius * 0.02, radius * 0.06],
    ] as const) {
      stroke(context, color, width, () => {
        for (let row = -3; row <= 3; row++) {
          const y = row * radius * 0.22 + by;
          for (const side of [-1, 1]) {
            const half = Math.sqrt(Math.max(0.72 ** 2 - (row * 0.22) ** 2, 0)) * radius;
            context.moveTo(side * radius * 0.09, y);
            context.lineTo(side * Math.max(half, radius * 0.1), y);
          }
        }
      });
    }
    for (let spot = 0; spot < 10; spot++) {
      const place = away(ORIGIN, random() * FULL, radius * random());
      fill(context, hsl(18, 48, 27, 0.35), () => {
        traceBlob(context, blob(random, place, radius * between(random, 0.06, 0.2), 0.4, 8), 0);
      });
    }
  });
  const bolts = Array.from({ length: 8 }, (_, index) =>
    away(ORIGIN, (index / 8) * FULL, radius * 0.9),
  );
  paintRivets(context, bolts, radius * 0.045, iron);
}

/** The near layer: the wet roots that came through the vault, and the dark round corners of the tunnel. */
function paintNear(random: Random): Painting {
  return paintNearby(3200, { shade: shade(1), by: { x: 26, y: 40 }, alpha: 0.5 }, (sheet) => {
    for (const [right, y] of [
      [false, 420],
      [true, 1150],
      [false, 1980],
      [true, 2720],
    ] as const) {
      const x = right ? WIDTH + 20 : -20;
      drawTurned(sheet, random, { x, y }, right ? Math.PI : 0, 260, (context, own) => {
        for (let root = 0; root < 7; root++) {
          const from = { x: -30, y: between(own, -150, 150) };
          const long = between(own, 90, 210);
          const line = Array.from({ length: 9 }, (_, step) => ({
            x: from.x + (step / 8) * long,
            y: from.y + (step / 8) * between(own, -20, 60) + 12 * Math.sin(step * 1.3 + root),
          }));
          for (let step = 0; step < 8; step++) {
            const [a, b] = [line[step] ?? from, line[step + 1] ?? from];
            stroke(context, hsl(120, 18, 10 + (root % 3) * 3), 17 * (1 - step / 9), () => {
              context.moveTo(a.x, a.y);
              context.lineTo(b.x, b.y);
            });
          }
        }
      });
    }
  });
}

/** The green light of the drain: it comes from above and from the water. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#dcf5e4", strength: 2.05, from: [-0.6, 0.8, 1] },
    { color: "#6fb9a0", strength: 0.6, from: [0.3, -0.7, 0.5] },
  ],
  around: { color: "#c6e0d4", strength: 0.8 },
};

/** The form "drain": the channel with its dark green water. */
export const DRAIN_ART: SceneArt = {
  ground: { paint: paintBed, speed: CELLAR_SPEED },
  plants: { paint: paintLedges, speed: CELLAR_SPEED },
  workers: null,
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(
      random,
      { count: 2, hue: 160, saturation: 26, strength: 0.045, lightness: 60 },
      { count: 3, reach: [180, 260], alpha: 0.08, hue: 164 },
    ),
  haze: new Color(0.01, 0.032, 0.026),
  lights: LIGHTS,
  dust: 0.1,
  water: {
    ground: { x: 2.5, y: 2, length: 260, seconds: 4.6 },
    films: [
      {
        // The green of the water: soft banks that move slowly over the bricks.
        ...{ pattern: cloudPattern, join: "both", size: { x: 900, y: 1400 } },
        ...{
          drifts: [
            { x: 4, y: -30 },
            { x: -7, y: -44 },
          ],
          flow: 1,
        },
        ...{ color: "#0b3a2a", strength: 0.5, from: 0.08, to: 0.7 },
        ...{ mode: "cover", over: "ground" },
      },
      {
        // The net of light of small waves, pulled long by the stream.
        ...{ pattern: netPattern, join: "least", size: { x: 520, y: 1150 } },
        ...{
          drifts: [
            { x: 5, y: -52 },
            { x: -6, y: -70 },
          ],
          flow: 1,
        },
        ...{ color: "#79b394", strength: 0.2, from: 0.06, to: 0.8 },
        ...{ mode: "light", over: "ground" },
      },
    ],
    // Drops that fall from the vault.
    marks: { kind: "rain", count: 12, seconds: 1.5, size: 34, color: "#b9e0d0", strength: 0.3 },
  },
};

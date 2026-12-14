import { Color } from "three";
import { WELL_COVER } from "../content/scenes.ts";
import {
  CELLAR_SPEED,
  ORIGIN,
  paintAir,
  paintCandleStump,
  paintRivets,
  paintStone,
  putOn,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { crack } from "./cellar-shapes.ts";
import { OLD_STONE, paintAge, paintFlag, paintRibs } from "./cellar-vault-painter.ts";
import {
  carve,
  carveRing,
  carveWoodlouse,
  OLD_IRON,
  paintChain,
  paintDiscShade,
  paintIronRing,
} from "./cellar-vault-things.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  stroke,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import { away, between, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, within } from "./picnic-form-kit.ts";
import { SCENE_SCALE, type SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "well" of the cellar: the deepest place, where the giant woodlouse waits. In its middle lies the
 * round stone cover of an old well, bound with iron and held by four chains. Rings of wedge stones go around it, one of them
 * with old letters. A faint cold light comes out of the gap at its edge. In the fight with the boss, the cover is exactly in
 * the middle of the field (`WELL_COVER`).
 */

/** The place of the well down the tile. */
const ARENA = FORM_TILE / 2;
/** The middle of the cover in the tile, and its radius: the scene is a little larger than the field. */
const MIDDLE: Point = {
  x: WIDTH / 2 + WELL_COVER.x / SCENE_SCALE,
  y: ARENA - WELL_COVER.y / SCENE_SCALE,
};
const RADIUS = WELL_COVER.radius / SCENE_SCALE;
/** The cover in the tile, for the test that compares it with `WELL_COVER`. */
export const WELL_MIDDLE = { ...MIDDLE, radius: RADIUS };

/** The rings of wedge stones: the radius inside and outside, how many stones, and how light they are. */
const RINGS = [
  { from: 314, to: 378, stones: 26, lift: 7 },
  { from: 384, to: 470, stones: 22, lift: -5 },
  { from: 476, to: 590, stones: 28, lift: 1 },
  { from: 596, to: 726, stones: 34, lift: -3 },
  { from: 732, to: 800, stones: 46, lift: 5 },
];
const LETTERS = "· NOLI EXCITARE DORMIENTEM · SUB LAPIDE SUB TERRA ";

/** The far layer: large flagstones, and on them the round floor with its rings around the well. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(236, 26, 8);
  context.fillRect(0, 0, WIDTH, tile);
  const rows = 8;
  const high = tile / rows;
  for (let row = 0; row < rows; row++) {
    // The round floor covers these stones.
    const near = Math.abs((row + 0.5) * high - MIDDLE.y) < 300;
    for (let column = 0; column < 5; column++) {
      const x = (column + (row % 2) * 0.5) * 400;
      if (near && Math.abs(x - MIDDLE.x) < 500) continue;
      drawTurned(sheet, random, { x, y: (row + 0.5) * high }, 0, 320, (own, draws) => {
        paintFlag(own, draws, { wide: 400, high });
      });
    }
  }
  drawTurned(sheet, random, MIDDLE, 0, 860, paintRings);
  paintAge(sheet, random);
  return { canvas: softGround(sheet, 0.5, hsl(236, 18, 14)), tile };
}

/** The outline of one wedge stone of a ring, with worn corners. */
function wedge(random: Random, from: number, to: number, start: number, end: number): Point[] {
  const gap = 3;
  const bow = (radius: number, back: boolean) => {
    const [a, b] = [start + gap / radius, end - gap / radius];
    return Array.from({ length: 7 }, (_, step) => {
      const part = back ? 1 - step / 6 : step / 6;
      const worn = step === 0 || step === 6 ? 5 : 0;
      const far = radius + (back ? worn : -worn) + between(random, -1.5, 1.5);
      return away(ORIGIN, a + (b - a) * part, far);
    });
  };
  return [...bow(to - gap, false), ...bow(from + gap, true)];
}

function paintRings(context: Context, random: Random): void {
  const disc = (radius: number) => () => {
    traceOval(context, ORIGIN, radius, radius, 0, 0);
  };
  for (let step = 0; step < 8; step++) fill(context, shade(0.07), disc(850 - step * 6));
  fill(context, hsl(236, 28, 8), disc(806));
  for (const { from, to, stones, lift } of RINGS) {
    const turn = random() * FULL;
    for (let stone = 0; stone < stones; stone++) {
      const [start, end] = [turn + (stone / stones) * FULL, turn + ((stone + 1) / stones) * FULL];
      const outline = wedge(random, from, to, start, end);
      const tone = OLD_STONE[stone % 2 === 0 ? 0 : Math.floor(random() * 4)];
      if (tone === undefined) continue;
      paintStone(context, random, outline, {
        tone,
        lift: lift + between(random, -3, 3),
        ...{ edge: 4, grain: 12 },
      });
      if (random() > 0.16) continue;
      const heading = (start + end) / 2 + Math.PI;
      const line = crack(
        random,
        away(ORIGIN, (start + end) / 2, to - 4),
        heading,
        to - from - 8,
        5,
      );
      stroke(context, shade(0.8), 2.6, () => {
        traceLine(context, line, 0);
      });
    }
  }
  const tone = OLD_STONE[1] ?? { hue: 226, saturation: 15, lightness: 39 };
  carveRing(context, random, tone, { text: LETTERS, radius: 533, size: 60, alpha: 0.95 });
  // A chain of small bows runs around the outer ring.
  carve(context, tone, 5, 0.6, () => {
    for (let bow = 0; bow < 40; bow++) {
      const angle = (bow / 40) * FULL;
      const [from, to] = [away(ORIGIN, angle, 636), away(ORIGIN, angle + FULL / 40, 636)];
      const top = away(ORIGIN, angle + FULL / 80, 738);
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(top.x, top.y, to.x, to.y);
    }
  });
  // The cold breath of the well, on the stones next to the gap.
  fill(
    context,
    glow(context, ORIGIN, 0, 470, [
      hsl(190, 60, 60, 0.4),
      hsl(190, 60, 60, 0.4),
      hsl(192, 60, 50, 0.2),
      hsl(195, 60, 40, 0),
    ]),
    disc(470),
  );
}

/** The middle layer: the cover of the well with its chains, and burned candles on the rings. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const put = putOn(sheet, random);
  put(MIDDLE, 0, 660, paintCover);
  paintCandles(sheet, random);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** Old candles on the rings and at the walls: someone was afraid here. */
function paintCandles(sheet: Sheet, random: Random): void {
  const put = putOn(sheet, random);
  for (const [angle, far, size] of [
    [0.35, 690, 30],
    [0.42, 636, 19],
    [2.75, 700, 32],
    [2.84, 645, 22],
    [3.6, 660, 26],
    [5.75, 690, 28],
    [5.84, 742, 18],
  ] as const) {
    put(away(MIDDLE, angle, far), random() * 3, size * 5, (context, own) => {
      paintCandleStump(context, own, size * 0.72);
    });
  }
  for (const [x, y, size] of [
    [300, 420, 30],
    [1280, 330, 34],
    [1330, 402, 21],
    [1250, 2900, 30],
    [340, 2780, 26],
  ] as const) {
    put({ x, y }, random() * 3, size * 5, (context, own) => {
      paintCandleStump(context, own, size * 0.72);
    });
  }
}

/** The stone cover: two thick halves with the sign of the woodlouse, its bands of iron, its handles and the four chains. */
function paintCover(context: Context, random: Random): void {
  const tone: Tone = { hue: 226, saturation: 13, lightness: 45 };
  const disc = (radius: number) => () => {
    traceOval(context, ORIGIN, radius, radius, 0, 0);
  };
  // The gap around it: deep black, with the cold light of the water at its outer edge.
  fill(context, hsl(196, 60, 4), disc(RADIUS + 13));
  for (const [width, alpha] of [
    [16, 0.16],
    [9, 0.28],
    [3.5, 0.6],
  ] as const) {
    stroke(context, hsl(188, 62, 58, alpha), width, disc(RADIUS + 9));
  }
  paintDiscShade(context, RADIUS - 2, 17);
  for (const side of [0, 1]) {
    // The two halves do not fit any more: a dark joint runs between them.
    const half = Array.from({ length: 40 }, (_, step) => {
      const angle = side * Math.PI + 0.012 + (step / 39) * (Math.PI - 0.024);
      return away(ORIGIN, angle - 0.5, RADIUS - 3 + between(random, -1, 1));
    });
    paintStone(context, random, half, { tone, lift: side * -3, edge: 6, grain: 16 });
  }
  within(context, disc(RADIUS - 3), () => {
    const bent = context.createRadialGradient(
      -RADIUS * 0.3,
      -RADIUS * 0.4,
      RADIUS * 0.2,
      0,
      0,
      RADIUS,
    );
    bent.addColorStop(0, hsl(226, 24, 82, 0.16));
    bent.addColorStop(0.6, hsl(226, 24, 50, 0));
    bent.addColorStop(1, shade(0.42));
    fill(context, bent, disc(RADIUS));
  });
  carveWoodlouse(context, tone, RADIUS * 0.63, 1);
  for (const turn of [0.9, 2.9, 5.1]) {
    const line = crack(random, away(ORIGIN, turn, RADIUS * 0.97), turn + Math.PI, RADIUS * 0.5, 8);
    for (const [color, by, width] of [
      [toneColor(tone, 18, 0.5), 2.6, 2.6],
      [shade(0.85), 0, 3.4],
    ] as const) {
      stroke(context, color, width, () => {
        traceLine(
          context,
          line.map(({ x, y }) => ({ x: x + by, y: y + by })),
          0,
        );
      });
    }
  }
  // Iron: a broad band around the rim, and four arms that reach to the sign.
  paintIronRing(context, RADIUS * 0.87, RADIUS * 0.115, 4);
  const rim = Array.from({ length: 32 }, (_, index) =>
    away(ORIGIN, (index / 32) * FULL, RADIUS * 0.87),
  );
  paintRivets(context, rim, 6.5, OLD_IRON);
  for (let arm = 0; arm < 4; arm++) {
    const turn = (arm / 4) * FULL + Math.PI / 4;
    at(context, ORIGIN, turn, () => {
      paintArm(context);
    });
    const points = [0.94, 1.05, 1.95].map((part) => away(ORIGIN, turn, RADIUS * part));
    paintChain(context, points, 21);
    at(context, away(ORIGIN, turn, RADIUS * 1.97), turn, () => {
      paintAnchor(context);
    });
  }
  for (const side of [-1, 1]) {
    at(context, { x: 0, y: side * RADIUS * 0.82 }, 0, () => {
      paintIronRing(context, 34, 13, 9);
      paintRivets(context, [{ x: 0, y: -side * 34 }], 11, OLD_IRON);
    });
  }
}

/** One arm of iron on the cover along x, from its rim to the sign, with a forged tip. */
function paintArm(context: Context): void {
  const shape = (grow: number, by: number) => () => {
    const [from, to, half] = [RADIUS * 0.64 - grow, RADIUS * 0.97, 19 + grow];
    context.moveTo(from + by, by);
    context.quadraticCurveTo(from + 18 + by, -half + by, from + 44 + by, -half * 0.8 + by);
    context.lineTo(to + by, -half + by);
    context.lineTo(to + by, half + by);
    context.lineTo(from + 44 + by, half * 0.8 + by);
    context.quadraticCurveTo(from + 18 + by, half + by, from + by, by);
  };
  fill(context, shade(0.4), shape(1, 7));
  fill(context, toneColor(OLD_IRON, -11), shape(0, 0));
  fill(context, toneColor(OLD_IRON, 5), shape(-4, -1));
  fill(context, toneColor(OLD_IRON, 12, 0.6), shape(-11, -3));
  paintRivets(
    context,
    [0.73, 0.94].map((part) => ({ x: RADIUS * part, y: 0 })),
    9,
    OLD_IRON,
  );
}

/** The iron staple in the floor that holds a chain. */
function paintAnchor(context: Context): void {
  const box = (grow: number, by: number) => () => {
    context.roundRect(-26 - grow + by, -32 - grow + by, 52 + grow * 2, 64 + grow * 2, 9);
  };
  fill(context, shade(0.45), box(2, 7));
  fill(context, toneColor(OLD_IRON, -12), box(0, 0));
  fill(context, toneColor(OLD_IRON, 5), box(-4, -1));
  paintRivets(
    context,
    [-1, 1].flatMap((x) => [-1, 1].map((y) => ({ x: x * 15, y: y * 21 }))),
    5.5,
    OLD_IRON,
  );
  paintIronRing(context, 13, 8, 12);
}

/** The light of the well: cold from above, and a breath of blue green from the gap under the figures. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#dde6ff", strength: 2.15, from: [-0.5, 0.8, 1] },
    { color: "#58b4c4", strength: 0.65, from: [0, -0.7, 0.4] },
  ],
  around: { color: "#cbd8ec", strength: 0.8 },
};

/** The form "well": the round floor with the stone cover, in the middle of the fight. */
export const WELL_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CELLAR_SPEED },
  plants: { paint: paintThings, speed: CELLAR_SPEED },
  workers: null,
  fliers: null,
  near: paintRibs,
  blur: (random) =>
    paintAir(
      random,
      { count: 2, hue: 206, saturation: 34, strength: 0.05, lightness: 66 },
      { count: 4, reach: [200, 300], alpha: 0.1, hue: 224 },
    ),
  haze: new Color(0.012, 0.022, 0.04),
  lights: LIGHTS,
  dust: 0.22,
  // Cold sparks rise from the gap of the well.
  sparks: { count: 14, color: "#5fb6c8", strength: 0.4, flight: "wander" },
  arena: ARENA,
};

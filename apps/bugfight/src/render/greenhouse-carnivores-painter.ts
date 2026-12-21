import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { FOOD_FLY_PLAN, stopFliers, type Fliers } from "./fliers.ts";
import { FORM_TILE, floorSheet, paintStrokes, thingsSheet } from "./forest-kit.ts";
import {
  paintFlyTrap,
  paintLowPitchers,
  paintPitchers,
  paintSquarePot,
  paintSundew,
  paintWaterTray,
} from "./greenhouse-carnivores-things.ts";
import {
  antsOn,
  daylightOf,
  finishThings,
  GREENHOUSE_FORM_SPEED,
  paintAir,
  paintDarkBlade,
  paintGlassRoof,
  type Daylight,
  type Random,
} from "./greenhouse-form-kit.ts";
import { paintLabel } from "./greenhouse-potting-things.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  FULL,
  softGround,
  stroke,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import { away, between, hsl, type Point, type Tone } from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "carnivores" of the greenhouse: the bench of the carnivorous plants. Its floor is a living bog
 * of sphagnum moss, green and copper. Along the middle goes a band of wet black peat. In the moss stand clumps of tall
 * pitcher plants (open tubes with a hood), low pitchers in rosettes, sundews with sticky drops and small Venus fly traps.
 * A tray of water stands at the side. House flies visit the mouths of the pitchers.
 */

/** The moss: a yellow green and a copper red, dull, darker than the leaves that the leafcutter ants drop. */
const MOSS: Tone[] = [
  { hue: 92, saturation: 26, lightness: 20 },
  { hue: 86, saturation: 28, lightness: 24 },
  { hue: 74, saturation: 26, lightness: 27 },
  { hue: 18, saturation: 26, lightness: 25 },
  { hue: 96, saturation: 22, lightness: 30 },
];
/** The peat of the band in the middle: a dark, wet brown. */
const PEAT: Tone = { hue: 22, saturation: 26, lightness: 15 };
/** The band of peat: its two edges. */
const BAND = { left: 600, right: WIDTH - 600 };

const LIGHT: Daylight = {
  seed: 6601,
  count: 12,
  sun: { hue: 64, saturation: 30, lightness: 70 },
  strength: 0.1,
  bars: 0.2,
};

/** True if a place is in the moss, not in the band of peat (with a ragged edge). */
function inMoss(at: Point): boolean {
  const ragged = 30 * Math.sin(at.y * 0.013) + 18 * Math.sin(at.y * 0.041 + 1);
  return at.x < BAND.left + ragged || at.x > BAND.right - ragged;
}

/** The far layer: the sphagnum moss in many small heads, and the band of black peat with its fibres and puddles. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, MOSS[1] ?? { hue: 86, saturation: 28, lightness: 24 }, [
    { tones: MOSS, count: 50, sizes: [100, 260], alpha: 0.6 },
    {
      tones: [PEAT],
      count: 34,
      sizes: [160, 260],
      alpha: 0.95,
      where: (own) => ({ x: between(own, BAND.left + 60, BAND.right - 60), y: own() * FORM_TILE }),
    },
  ]);
  const place = () => ({ x: random() * WIDTH, y: random() * FORM_TILE });
  // The heads of the moss: many small soft stars. In the peat, only some.
  paintStrokes(sheet, MOSS, 0.85, 9000, () => {
    const at = place();
    if (!inMoss(at) && random() < 0.92) return null;
    return {
      center: at,
      length: between(random, 6, 12),
      width: between(random, 5, 10),
      angle: random() * FULL,
      light: random(),
    };
  });
  paintStrokes(sheet, [{ hue: 80, saturation: 26, lightness: 36 }], 0.5, 2400, () => {
    const at = place();
    if (!inMoss(at)) return null;
    return {
      center: at,
      length: between(random, 2, 4),
      width: between(random, 2, 4),
      angle: 0,
      light: 0,
    };
  });
  // The peat: dark fibres, and wet patches that shine a little.
  stroke(sheet.context, hsl(26, 20, 24, 0.5), 1.6, () => {
    for (let fibre = 0; fibre < 260; fibre++) {
      const from = { x: between(random, BAND.left, BAND.right), y: random() * FORM_TILE };
      const to = away(from, random() * FULL, between(random, 10, 26));
      sheet.context.moveTo(from.x, from.y);
      sheet.context.lineTo(to.x, to.y);
    }
  });
  paintStrokes(sheet, [{ hue: 170, saturation: 12, lightness: 20 }], 0.28, 10, () => ({
    center: { x: between(random, BAND.left + 80, BAND.right - 80), y: random() * FORM_TILE },
    length: between(random, 120, 220),
    width: between(random, 40, 80),
    angle: Math.PI / 2 + between(random, -0.3, 0.3),
    light: 0,
  }));
  sheet.context.drawImage(daylightOf(LIGHT), 0, 0, WIDTH, FORM_TILE);
  return { canvas: softGround(sheet, 0.6, hsl(60, 20, 12)), tile: FORM_TILE };
}

/** The tall pitchers at each side: the painter and the flies need the same places. */
const CLUMPS: { at: Point; size: number; count: number }[] = [
  { at: { x: 200, y: 300 }, size: 100, count: 11 },
  { at: { x: 1390, y: 700 }, size: 110, count: 12 },
  { at: { x: 330, y: 1150 }, size: 80, count: 8 },
  { at: { x: 1300, y: 1600 }, size: 90, count: 9 },
  { at: { x: 170, y: 2150 }, size: 110, count: 12 },
  { at: { x: 1420, y: 2500 }, size: 100, count: 10 },
  { at: { x: 360, y: 2900 }, size: 80, count: 8 },
];

/** The tray of water at the left side. */
const TRAY = { at: { x: 210, y: 1650 }, wide: 330, high: 560 };

/** The middle layer: the clumps of pitchers, the rosettes, the sundews, the fly traps and the tray of water. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const put = (
    at: Point,
    reach: number,
    draw: (context: CanvasRenderingContext2D, own: Random) => void,
  ) => {
    drawTurned(sheet, random, at, 0, reach, draw);
  };
  put(TRAY.at, TRAY.wide, (context, own) => {
    paintWaterTray(context, own, TRAY.wide, TRAY.high);
    for (const [y, kind] of [
      [-170, 0],
      [0, 1],
      [170, 0],
    ] as const) {
      context.save();
      context.translate(between(own, -20, 20), y);
      paintSquarePot(context, own, 120);
      if (kind === 0) paintFlyTrap(context, own, 46);
      else paintSundew(context, own, 40);
      context.restore();
    }
  });
  for (const { at, size, count } of CLUMPS) {
    put(at, size * 1.6, (context, own) => {
      paintPitchers(context, own, size, count);
    });
  }
  const sides = (low: number, high: number): Point => {
    const inside = between(random, low, high);
    return { x: random() < 0.5 ? inside : WIDTH - inside, y: random() * FORM_TILE };
  };
  const free = (at: Point, reach: number) =>
    [
      ...CLUMPS.map(({ at: clump, size }) => ({ clump, size })),
      { clump: TRAY.at, size: TRAY.high / 2 },
    ].every(
      ({ clump, size }) =>
        Math.hypot(
          clump.x - at.x,
          Math.min(Math.abs(clump.y - at.y), FORM_TILE - Math.abs(clump.y - at.y)),
        ) >
        size * 1.3 + reach,
    );
  for (let index = 0, placed = 0; index < 120 && placed < 40; index++) {
    const kind = placed % 4;
    const at = sides(20, BAND.left - 40);
    const size =
      kind === 0
        ? between(random, 90, 120)
        : kind === 3
          ? between(random, 36, 52)
          : between(random, 26, 40);
    if (!free(at, size)) continue;
    placed += 1;
    put(at, size * 1.6, (context, own) => {
      if (kind === 0) paintLowPitchers(context, own, size);
      else if (kind === 3) paintFlyTrap(context, own, size);
      else paintSundew(context, own, size);
    });
  }
  // Few small sundews at the edges of the peat.
  for (let index = 0; index < 8; index++) {
    put(
      {
        x:
          random() < 0.5
            ? between(random, BAND.left - 10, BAND.left + 50)
            : between(random, BAND.right - 50, BAND.right + 10),
        y: random() * FORM_TILE,
      },
      60,
      (context, own) => {
        paintSundew(context, own, between(own, 22, 30));
      },
    );
  }
  for (const [x, y, turn] of [
    [500, 600, 1.2],
    [1100, 2000, -1.9],
    [480, 2700, 2],
  ] as const) {
    drawTurned(sheet, random, { x, y }, turn, 100, (context, own) => {
      paintLabel(context, own, 150);
    });
  }
  finishThings(sheet, daylightOf(LIGHT), { by: { x: 10, y: 14 }, alpha: 0.5 });
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** The near layer: the wet roof. */
function paintNear(random: Random): Painting {
  return paintGlassRoof(random, {
    mist: { hue: 90, saturation: 14, lightness: 80 },
    strength: 0.12,
    drops: 26,
    wash: 0,
    bars: { hue: 120, saturation: 10, lightness: 9 },
    under: (sheet: Sheet, own) => {
      for (let index = 0; index < 12; index++) {
        const right = index % 2 === 1;
        const base = { x: right ? WIDTH + 20 : -20, y: ((index + own()) * sheet.tile) / 12 };
        paintDarkBlade(
          sheet,
          base,
          (right ? Math.PI : 0) + between(own, -0.6, 0.6),
          between(own, 120, 180),
          between(own, 26, 36),
          {
            hue: 90,
            saturation: 24,
            lightness: 9,
          },
        );
      }
    },
  });
}

/** House flies visit the mouths of the tall pitchers. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(6631);
  const mouths = (clumps: typeof CLUMPS) =>
    clumps.map(({ at, size }) => ({
      x: at.x + between(random, -0.4, 0.4) * size,
      y: at.y + between(random, -0.4, 0.4) * size,
    }));
  return {
    speed: GREENHOUSE_FORM_SPEED,
    tile: FORM_TILE,
    light: { kind: "sun" },
    lift: 0.1,
    fliers: stopFliers(random, "house-fly", FOOD_FLY_PLAN, [
      mouths(CLUMPS.filter(({ at }) => at.x < WIDTH / 2)),
      mouths(CLUMPS.filter(({ at }) => at.x > WIDTH / 2)),
    ]),
  };
}

/** The humid light of the bog: soft and a little warm. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fbf8ea", strength: 1.85, from: [-0.6, 0.8, 1] }],
  around: { color: "#ecf2e0", strength: 1.1 },
};

/** Ants walk along the band of peat: food for the plants. */
const ANT_LINES = [
  {
    points: [
      { x: 780, y: 3100 },
      { x: 820, y: 2500 },
      { x: 790, y: 2000 },
    ],
  },
  {
    points: [
      { x: 830, y: 1400 },
      { x: 790, y: 900 },
      { x: 820, y: 300 },
    ],
  },
];

/** The form "carnivores": the bog of the carnivorous plants. */
export const CARNIVORES_ART: SceneArt = {
  ground: { paint: paintFloor, speed: GREENHOUSE_FORM_SPEED },
  plants: { paint: paintThings, speed: GREENHOUSE_FORM_SPEED },
  workers: () => antsOn(ANT_LINES, 6621),
  fliers: fliersOf,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: null,
      clouds: {
        count: 10,
        color: { hue: 90, saturation: 12, lightness: 86 },
        strength: 0.06,
        edge: 340,
      },
    }),
  haze: new Color(0.024, 0.026, 0.014),
  lights: LIGHTS,
  dust: 0.12,
};

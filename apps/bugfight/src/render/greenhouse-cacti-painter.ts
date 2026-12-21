import { Color } from "three";
import {
  CACTUS_GREENS,
  paintAgave,
  paintBarrel,
  paintFlatStone,
  paintPincushions,
  paintPricklyPear,
} from "./greenhouse-cacti-things.ts";
import { FORM_TILE, floorSheet, paintStrokes, thingsSheet } from "./forest-kit.ts";
import {
  antsOn,
  daylightOf,
  finishThings,
  GREENHOUSE_FORM_SPEED,
  paintAir,
  paintGlassRoof,
  paintStones,
  shade,
  type Daylight,
  type Random,
} from "./greenhouse-form-kit.ts";
import { paintLabel } from "./greenhouse-potting-things.ts";
import type { SceneLights } from "./lights.ts";
import { drawTurned, FULL, softGround, WIDTH, type Painting, type Sheet } from "./paint-canvas.ts";
import { between, hsl, pick, type Point, type Tone } from "./paint-shapes.ts";
import { paintGravel } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "cacti" of the greenhouse: the cactus house, dry, bright and hot. Beds of warm sand lie at the
 * two sides, with round barrel cacti, large agaves, prickly pears and small pincushion cacti between stones. A path of
 * fine pale gravel goes along the middle, edged with round stones. The sun is strong: the bars of the roof throw clear
 * shades. Nothing is wet here: few drops on the glass.
 */

/** The sand of the beds: a warm, dull beige. Not golden: little color. */
const SAND: Tone = { hue: 34, saturation: 20, lightness: 33 };
const SAND_TONES: Tone[] = [
  { hue: 30, saturation: 20, lightness: 27 },
  { hue: 34, saturation: 18, lightness: 31 },
  { hue: 38, saturation: 16, lightness: 36 },
  { hue: 40, saturation: 14, lightness: 40 },
];
/** The fine gravel of the path. */
const GRAVEL: Tone[] = [
  { hue: 36, saturation: 10, lightness: 34 },
  { hue: 30, saturation: 8, lightness: 30 },
  { hue: 200, saturation: 4, lightness: 33 },
];
/** The stones: a warm gray. */
const STONE: Tone = { hue: 30, saturation: 8, lightness: 36 };
/** The path in the middle: its two edges. */
const PATH = { left: 560, right: WIDTH - 560 };

const LIGHT: Daylight = {
  seed: 6401,
  count: 12,
  sun: { hue: 38, saturation: 40, lightness: 72 },
  strength: 0.14,
  bars: 0.26,
};

/** The far layer: the warm sand, the path of fine gravel, and the hard light of the sun. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, SAND, [
    { tones: SAND_TONES, count: 40, sizes: [120, 300], alpha: 0.5 },
    {
      tones: [{ hue: 32, saturation: 14, lightness: 24 }],
      count: 18,
      sizes: [80, 200],
      alpha: 0.35,
      where: (own) => ({
        x: own() < 0.5 ? between(own, 0, 400) : WIDTH - between(own, 0, 400),
        y: own() * FORM_TILE,
      }),
    },
  ]);
  paintStrokes(sheet, SAND_TONES, 0.6, 5000, () => ({
    center: { x: random() * WIDTH, y: random() * FORM_TILE },
    length: between(random, 3, 7),
    width: between(random, 2, 4),
    angle: random() * FULL,
    light: random(),
  }));
  paintGravel(sheet, random, {
    count: 3200,
    sizes: [3, 6],
    tones: GRAVEL,
    where: (own) => ({ x: between(own, PATH.left, PATH.right), y: own() * FORM_TILE }),
    shade: shade(0.3),
  });
  sheet.context.drawImage(daylightOf(LIGHT), 0, 0, WIDTH, FORM_TILE);
  return { canvas: softGround(sheet, 0.6, hsl(30, 18, 20)), tile: FORM_TILE };
}

/** Where a plant stands, how large it is, and what it is. */
type Plant = { at: Point; size: number; kind: "barrel" | "agave" | "pear" | "pincushion" };

/** The plants of the beds: large ones at the walls, smaller ones near the path. Two plants do not stand on each other. */
function plantsOf(random: Random): Plant[] {
  const plants: Plant[] = [];
  const kinds: Plant["kind"][] = [
    "barrel",
    "agave",
    "pear",
    "pincushion",
    "barrel",
    "pear",
    "agave",
  ];
  for (let tries = 0; tries < 400 && plants.length < 46; tries++) {
    const kind = pick(random, kinds, "barrel");
    const size =
      kind === "agave"
        ? between(random, 170, 240)
        : kind === "pear"
          ? between(random, 90, 125)
          : kind === "pincushion"
            ? between(random, 26, 38)
            : between(random, 60, 135);
    const reach = kind === "pear" ? size * 2.2 : kind === "pincushion" ? size * 2 : size;
    // The large plants stand farther from the path.
    const inside = between(random, 30, PATH.left - 40 - reach * 0.6);
    const at = { x: random() < 0.5 ? inside : WIDTH - inside, y: random() * FORM_TILE };
    const free = plants.every((other) => {
      const otherReach =
        other.kind === "pear"
          ? other.size * 2.2
          : other.kind === "pincushion"
            ? other.size * 2
            : other.size;
      const dy = Math.abs(other.at.y - at.y);
      const gap = Math.min(dy, FORM_TILE - dy);
      return Math.hypot(other.at.x - at.x, gap) > (reach + otherReach) * 0.85;
    });
    if (free) plants.push({ at, size, kind });
  }
  return plants;
}

/** Paints one plant of the beds. */
function paintPlant(sheet: Sheet, random: Random, plant: Plant): void {
  const { at, size, kind } = plant;
  drawTurned(sheet, random, at, 0, size * 2.6, (context, own) => {
    switch (kind) {
      case "barrel":
        paintBarrel(
          context,
          own,
          size,
          pick(own, CACTUS_GREENS, { hue: 128, saturation: 20, lightness: 27 }),
          own() < 0.3,
        );
        return;
      case "agave":
        paintAgave(context, own, size);
        return;
      case "pear":
        paintPricklyPear(context, own, size);
        return;
      case "pincushion":
        paintPincushions(context, own, size);
        return;
    }
  });
}

/** The middle layer: the plants, the stones in the beds, the row of stones along each edge of the path. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  // The edges of the path: round stones in a row.
  for (const x of [PATH.left - 14, PATH.right + 14]) {
    let y = random() * 60;
    while (y < FORM_TILE) {
      const size = between(random, 20, 34);
      drawTurned(
        sheet,
        random,
        { x: x + between(random, -8, 8), y },
        0,
        size * 1.6,
        (context, own) => {
          paintStones(context, own, size, STONE, 1);
        },
      );
      y += size * 1.7 + between(random, 0, 12);
    }
  }
  for (let index = 0; index < 22; index++) {
    const inside = between(random, 40, PATH.left - 60);
    const at = { x: index % 2 === 0 ? inside : WIDTH - inside, y: random() * FORM_TILE };
    drawTurned(sheet, random, at, 0, 120, (context, own) => {
      if (index % 3 === 0) paintFlatStone(context, own, between(own, 40, 70), STONE);
      else paintStones(context, own, between(own, 18, 36), STONE, Math.floor(between(own, 1, 4)));
    });
  }
  for (const plant of plantsOf(random)) paintPlant(sheet, random, plant);
  // Some stones and small pincushions on the path, few: the middle stays calm.
  for (let index = 0; index < 7; index++) {
    const at = {
      x: between(random, PATH.left + 80, PATH.right - 80),
      y: ((index + random()) * FORM_TILE) / 7,
    };
    drawTurned(sheet, random, at, 0, 60, (context, own) => {
      paintStones(context, own, between(own, 8, 14), STONE, Math.floor(between(own, 1, 4)));
    });
  }
  for (const [x, y, turn] of [
    [470, 900, 1.2],
    [1150, 2100, -1.9],
  ] as const) {
    drawTurned(sheet, random, { x, y }, turn, 100, (context, own) => {
      paintLabel(context, own, 150);
    });
  }
  finishThings(sheet, daylightOf(LIGHT), { by: { x: 14, y: 20 }, alpha: 0.6 });
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** The near layer: the dry glass, a little dusty, with few drops. */
function paintNear(random: Random): Painting {
  return paintGlassRoof(random, {
    mist: { hue: 40, saturation: 12, lightness: 80 },
    strength: 0.06,
    drops: 5,
    wash: 0,
    bars: { hue: 30, saturation: 10, lightness: 10 },
    under: null,
  });
}

/** The hard sun of the cactus house: warm and strong, little light from the sides. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff0dc", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#f4ebde", strength: 0.9 },
};

/** Ants carry seeds along the path, in its middle. */
const ANT_LINES = [
  {
    points: [
      { x: 760, y: 3050 },
      { x: 800, y: 2500 },
      { x: 770, y: 1900 },
    ],
  },
  {
    points: [
      { x: 850, y: 1350 },
      { x: 820, y: 800 },
      { x: 860, y: 200 },
    ],
  },
];

/** The form "cacti": the dry, hot cactus house. */
export const CACTI_ART: SceneArt = {
  ground: { paint: paintFloor, speed: GREENHOUSE_FORM_SPEED },
  plants: { paint: paintThings, speed: GREENHOUSE_FORM_SPEED },
  workers: () => antsOn(ANT_LINES, 6421),
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: { count: 4, hue: 38, saturation: 40, lightness: 74, strength: 0.03 },
      clouds: {
        count: 4,
        color: { hue: 36, saturation: 20, lightness: 84 },
        strength: 0.03,
        edge: 240,
      },
    }),
  haze: new Color(0.04, 0.03, 0.018),
  lights: LIGHTS,
  dust: 0.14,
};

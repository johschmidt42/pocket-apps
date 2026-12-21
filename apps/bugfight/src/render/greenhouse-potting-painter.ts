import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { gnatColumn, type Fliers } from "./fliers.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import {
  antsOn,
  daylightOf,
  finishThings,
  GREENHOUSE_FORM_SPEED,
  paintAir,
  paintCrumbs,
  paintDarkBlade,
  paintGlassRoof,
  softShade,
  type Daylight,
  type Random,
} from "./greenhouse-form-kit.ts";
import {
  paintCan,
  paintPlank,
  paintPot,
  paintPotStack,
  paintSeedling,
} from "./greenhouse-painter.ts";
import { laneJoints } from "./greenhouse-shapes.ts";
import {
  paintLabel,
  paintSeedPacket,
  paintSeedTray,
  paintSoilBag,
  paintTrowel,
  paintTwine,
  SOIL,
} from "./greenhouse-potting-things.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  soften,
  stroke,
  softGround,
  traceBlob,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import { away, between, blob, hsl, wrapShifts, type Point, type Tone } from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "potting" of the greenhouse: the potting bench in the cool light of the morning, the first
 * place of chapter 6. The floor is the wide top of the bench: old boards, wet from the morning watering. On it stand seed
 * trays with rows of seedlings, small clay pots, the open bag of potting soil, a trowel, a watering can and a ball of
 * twine. Spilt soil lies on the boards. The middle is the open bench: there the ants walk.
 */

/** The boards of the bench: an old wood, gray in the cool light, lighter than the wet path of the free play. */
const WOOD: Tone[] = [
  { hue: 32, saturation: 16, lightness: 31 },
  { hue: 38, saturation: 13, lightness: 29 },
  { hue: 26, saturation: 17, lightness: 32 },
  { hue: 42, saturation: 11, lightness: 30 },
  { hue: 30, saturation: 14, lightness: 27 },
];
/** The number of boards across the bench. */
const BOARDS = 8;
const BOARD = WIDTH / BOARDS;

/** The cool sun of the morning, and the bars of the roof. */
const LIGHT: Daylight = {
  seed: 6101,
  count: 12,
  sun: { hue: 196, saturation: 30, lightness: 76 },
  strength: 0.11,
  bars: 0.2,
};

/** The places of the big things, in the tile. The soil spills around the bag. */
const BAG: Point = { x: 1430, y: 820 };
const CAN: Point = { x: 1360, y: 2050 };

/** The far layer: the boards of the bench, wet patches, and the soil that the gardener spilt. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(30, 14, 7);
  context.fillRect(0, 0, WIDTH, tile);
  for (let index = 0; index < BOARDS; index++) {
    const left = index * BOARD + 4;
    const right = left + BOARD - 8;
    const joints = laneJoints(random, tile, 900, 1500);
    joints.forEach((joint, at) => {
      const next = joints[at + 1] ?? (joints[0] ?? 0) + tile;
      paintPlank(sheet, random, left, right, joint + 4, next - 4, WOOD);
    });
  }
  paintWet(sheet, random);
  paintRings(sheet, random);
  // Soil that the gardener spilt: much around the bag and the trays, little in the middle.
  const near = (center: Point, reach: number, count: number) =>
    Array.from({ length: count }, () => away(center, random() * FULL, reach * Math.sqrt(random())));
  paintCrumbs(
    sheet,
    [
      ...near({ x: BAG.x - 200, y: BAG.y + 60 }, 220, 260),
      ...near({ x: 360, y: 500 }, 120, 60),
      ...near({ x: 1260, y: 2600 }, 140, 70),
      ...Array.from({ length: 80 }, () => ({ x: between(random, 300, 1300), y: random() * tile })),
    ],
    [2.5, 6],
    { ...SOIL, lightness: SOIL.lightness + 4 },
    random,
  );
  paintSpill(sheet, random, { x: BAG.x - 230, y: BAG.y + 90 }, 120);
  context.drawImage(daylightOf(LIGHT), 0, 0, WIDTH, tile);
  return { canvas: softGround(sheet, 0.6, hsl(30, 14, 12)), tile };
}

/** Dark wet patches on the boards: the water of the morning stands where they sag. */
function paintWet(sheet: Sheet, random: Random): void {
  const wet = createSheet(256, 512, sheet.tile);
  fill(wet.context, hsl(200, 30, 5, 0.34), () => {
    for (let index = 0; index < 11; index++) {
      const center = { x: between(random, 200, WIDTH - 200), y: random() * sheet.tile };
      const radius = between(random, 50, 120);
      const shape = blob(random, center, radius, 0.35, 9, between(random, 0.4, 0.8), Math.PI / 2);
      for (const shift of wrapShifts(center.y, radius * 1.4, sheet.tile))
        traceBlob(wet.context, shape, shift);
    }
  });
  sheet.context.drawImage(soften(wet, 2), 0, 0, WIDTH, sheet.tile);
}

/** Dark wet rings on the boards, where a wet pot stood: each with a lighter, drier middle. */
function paintRings(sheet: Sheet, random: Random): void {
  for (let index = 0; index < 9; index++) {
    const center = { x: between(random, 420, WIDTH - 420), y: random() * sheet.tile };
    const radius = between(random, 56, 84);
    drawTurned(sheet, random, center, 0, radius + 10, (context, own) => {
      fill(context, hsl(200, 30, 5, 0.1), () => {
        context.arc(0, 0, radius, 0, FULL);
      });
      stroke(context, hsl(200, 30, 5, 0.2), between(own, 6, 10), () => {
        const start = own() * FULL;
        context.arc(0, 0, radius, start, start + between(own, 4.2, FULL));
      });
    });
  }
}

/** A low heap of spilt soil on the boards: soft, darker at its bottom right. */
function paintSpill(sheet: Sheet, random: Random, center: Point, size: number): void {
  drawTurned(sheet, random, center, random() * FULL, size * 1.6, (context, own) => {
    softShade(context, size, size * 0.7, size * 0.12, 0.4);
    const shape = blob(own, { x: 0, y: 0 }, size, 0.3, 11, 0.7, 0);
    for (const [lightness, part, by] of [
      [11, 1, 0],
      [14, 0.75, -0.08],
      [17, 0.48, -0.16],
      [21, 0.22, -0.24],
    ] as const) {
      fill(context, hsl(26, 26, lightness, 0.9), () => {
        traceBlob(
          context,
          shape.map(({ x, y }) => ({ x: x * part + size * by, y: y * part + size * by })),
          0,
        );
      });
    }
    fill(context, hsl(26, 22, 26, 0.7), () => {
      for (let crumb = 0; crumb < 26; crumb++) {
        const at = away({ x: 0, y: 0 }, own() * FULL, size * 0.8 * Math.sqrt(own()));
        context.moveTo(at.x + 4, at.y);
        context.arc(at.x, at.y, between(own, 2, 5), 0, FULL);
      }
    });
  });
}

/** Where a thing stands on the bench, its turn, and its painter. */
type Place = {
  at: Point;
  turn: number;
  reach: number;
  paint: (context: CanvasRenderingContext2D, own: Random) => void;
};

/** A small clay pot with seedlings. */
function seedlingPot(radius: number): Place["paint"] {
  return (context, own) => {
    softShade(context, radius, radius, radius * 0.2, 0.5);
    paintPot(context, own, radius);
    const plants = Math.floor(between(own, 1, 4));
    for (let plant = 0; plant < plants; plant++) {
      paintSeedling(
        context,
        own,
        away({ x: 0, y: 0 }, own() * FULL, radius * 0.3 * own()),
        between(own, 11, 15),
      );
    }
  };
}

/** All things on the bench: dense at the two sides, few and small in the middle. */
function placesOf(random: Random): Place[] {
  const tray = (x: number, y: number, turn: number): Place => ({
    at: { x, y },
    turn,
    reach: 420,
    paint: (context, own) => {
      paintSeedTray(context, own, 380, 600, 5, 8);
    },
  });
  const pot = (x: number, y: number): Place => {
    const radius = between(random, 62, 86);
    return { at: { x, y }, turn: 0, reach: radius * 1.4, paint: seedlingPot(radius) };
  };
  const label = (x: number, y: number, turn: number): Place => ({
    at: { x, y },
    turn,
    reach: 100,
    paint: (context, own) => {
      paintLabel(context, own, 170);
    },
  });
  return [
    tray(150, 420, 0.02),
    tray(140, 1060, -0.03),
    tray(1460, 2760, 0.04),
    pot(1260, 230),
    pot(1400, 160),
    pot(1490, 330),
    pot(1330, 400),
    pot(1300, 1480),
    pot(1460, 1400),
    pot(1420, 1590),
    pot(300, 1580),
    pot(170, 1680),
    pot(330, 1760),
    pot(150, 3100),
    pot(330, 3040),
    {
      at: { x: 1490, y: 1780 },
      turn: 0,
      reach: 90,
      paint: (context, own) => {
        softShade(context, 70, 70, 14, 0.5);
        paintPotStack(context, own, 68);
      },
    },
    {
      at: { x: 130, y: 2380 },
      turn: 0,
      reach: 90,
      paint: (context, own) => {
        softShade(context, 70, 70, 14, 0.5);
        paintPotStack(context, own, 72);
      },
    },
    {
      at: BAG,
      turn: -0.2,
      reach: 380,
      paint: (context, own) => {
        paintSoilBag(context, own, 440, 360);
      },
    },
    { at: { x: 400, y: 2080 }, turn: -0.5, reach: 330, paint: paintTrowel },
    {
      at: CAN,
      turn: 2.6,
      reach: 260,
      paint: (context, own) => {
        context.scale(1.9, 1.9);
        softShade(context, 46, 40, 8, 0.6);
        paintCan(context, own, 2.6);
      },
    },
    pot(1200, 2380),
    pot(1290, 2240),
    {
      at: { x: 250, y: 2850 },
      turn: 0,
      reach: 120,
      paint: (context) => {
        paintTwine(context, 46);
      },
    },
    {
      at: { x: 560, y: 1290 },
      turn: 0.25,
      reach: 130,
      paint: (context, own) => {
        paintSeedPacket(context, own, true);
      },
    },
    {
      at: { x: 1060, y: 3000 },
      turn: -0.4,
      reach: 130,
      paint: (context, own) => {
        paintSeedPacket(context, own, false);
      },
    },
    label(530, 760, 0.4),
    label(1110, 1900, -2.2),
    label(600, 2600, 2.8),
    label(470, 1660, 0.1),
  ];
}

/** The middle layer: the trays, the pots, the bag, the trowel, the watering can and the small things on the bench. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  for (const { at, turn, reach, paint } of placesOf(random))
    drawTurned(sheet, random, at, turn, reach, paint);
  finishThings(sheet, daylightOf(LIGHT), { by: { x: 9, y: 12 }, alpha: 0.5 });
  return { canvas: sheet.canvas, tile: sheet.tile };
}

/** The near layer: the wet glass of the roof, misted in the cool morning, with dark leaves of the plants on the shelf. */
function paintNear(random: Random): Painting {
  return paintGlassRoof(random, {
    mist: { hue: 196, saturation: 14, lightness: 80 },
    strength: 0.14,
    drops: 22,
    wash: 0,
    bars: { hue: 190, saturation: 10, lightness: 10 },
    under: (sheet, own) => {
      for (let index = 0; index < 10; index++) {
        const right = index % 2 === 1;
        const base = { x: right ? WIDTH + 20 : -20, y: ((index + own()) * sheet.tile) / 10 };
        paintDarkBlade(
          sheet,
          base,
          (right ? Math.PI : 0) + between(own, -0.6, 0.6),
          between(own, 140, 200),
          between(own, 30, 46),
          { hue: 150, saturation: 24, lightness: 9 },
        );
      }
    },
  });
}

/** Fungus gnats dance over the wet seed trays. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(6111);
  return {
    speed: GREENHOUSE_FORM_SPEED,
    tile: FORM_TILE,
    light: { kind: "sun" },
    lift: 0.1,
    fliers: [
      ...gnatColumn(random, { x: 260, y: 700 }, 9),
      ...gnatColumn(random, { x: 1400, y: 2800 }, 7),
    ],
  };
}

/** The light of the morning: cool and clear through the glass. No surface gets more light than by day. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#eef3ff", strength: 1.85, from: [-0.7, 0.8, 1] }],
  around: { color: "#e2eaee", strength: 1.08 },
};

/** The form "potting": the bench of the gardener in the morning. */
export const POTTING_ART: SceneArt = {
  ground: { paint: paintFloor, speed: GREENHOUSE_FORM_SPEED },
  plants: { paint: paintThings, speed: GREENHOUSE_FORM_SPEED },
  workers: () =>
    antsOn(
      [
        {
          points: [
            { x: 3 * BOARD, y: 3000 },
            { x: 3 * BOARD, y: 1900 },
          ],
        },
        {
          points: [
            { x: 2 * BOARD, y: 1300 },
            { x: 2 * BOARD, y: 260 },
          ],
        },
      ],
      6121,
    ),
  fliers: fliersOf,
  near: paintNear,
  blur: (random) =>
    paintAir(random, {
      shafts: { count: 4, hue: 198, saturation: 30, lightness: 80, strength: 0.025 },
      clouds: {
        count: 8,
        color: { hue: 196, saturation: 14, lightness: 86 },
        strength: 0.06,
        edge: 280,
      },
    }),
  haze: new Color(0.012, 0.022, 0.03),
  lights: LIGHTS,
  dust: 0.12,
};

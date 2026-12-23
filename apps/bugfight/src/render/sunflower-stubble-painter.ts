import { Color } from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { butterflies, type Fliers } from "./fliers.ts";
import type { Wave } from "./forest-form-shapes.ts";
import { floorSheet, FORM_TILE, paintStrokes, scatter, thingsSheet } from "./forest-kit.ts";
import { lightOver, ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import { paintStone } from "./nest-form-kit.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  paintNestHole,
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
  lightAt,
  tileDistance,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import {
  fieldAnts,
  FIELD_FORM_SPEED,
  finishThings,
  paintFieldAir,
  paintNearLeaves,
  paintStraw,
  shade,
  sunOf,
} from "./sunflower-form-kit.ts";
import { baleSpiral, trackLines } from "./sunflower-form-shapes.ts";
import { crack } from "./sunflower-shapes.ts";

/**
 * The painter of the form "stubble" of the sunflower field: the cut field in the hot afternoon. Short stalks stand in
 * straight rows, straw lies between them, and the two tracks of a large machine with the print of its tires run through
 * the middle. The earth is dry and full of cracks. Round bales of straw lie and stand at the sides.
 */

/** The dry earth: a pale gray brown in the heat. */
const EARTH: Tone[] = [
  { hue: 26, saturation: 28, lightness: 15 },
  { hue: 29, saturation: 28, lightness: 20 },
  { hue: 32, saturation: 28, lightness: 25 },
  { hue: 35, saturation: 28, lightness: 30 },
  { hue: 37, saturation: 28, lightness: 36 },
];
const FLOOR: Tone = { hue: 32, saturation: 29, lightness: 24 };
/** The straw: dry and pale, with little color. The pollen is a clear gold. */
const STRAW: Tone[] = [
  { hue: 37, saturation: 34, lightness: 30 },
  { hue: 40, saturation: 33, lightness: 35 },
  { hue: 42, saturation: 30, lightness: 40 },
];
const BALE: Tone = { hue: 38, saturation: 36, lightness: 34 };
const CRUMBS: Tone = { hue: 32, saturation: 24, lightness: 36 };
const STONE: Tone = { hue: 34, saturation: 8, lightness: 36 };

const SUN = {
  ...{ seed: 9601, count: 10, strength: 0.12 },
  sun: { hue: 38, saturation: 60, lightness: 74 },
};
const TRACK_WAVES: Wave[] = [{ turns: 1, reach: 34, phase: 0.6 }];
/** The middle, the distance and the half width of the two tracks. */
const TRACK = { middle: 800, gap: 470, half: 54 };
const TRACKS = trackLines(TRACK.middle, TRACK.gap, FORM_TILE, TRACK_WAVES);

/** True if a place is in a track of the machine, with `more` around it. */
function inTrack({ x, y }: Point, more = 0): boolean {
  return TRACKS.some((line) => {
    const at = line[Math.round((y / FORM_TILE) * (line.length - 1))];
    return at !== undefined && Math.abs(at.x - x) < TRACK.half + more;
  });
}

/** The bales at the sides: lying (their round side up) or standing on their flat end. */
type Bale = Spot & { angle: number; stands: boolean };
const BALES: Bale[] = [
  { center: { x: 190, y: 410 }, radius: 132, angle: 0.3, stands: false },
  { center: { x: 1430, y: 980 }, radius: 128, angle: 0, stands: true },
  { center: { x: 150, y: 1500 }, radius: 124, angle: 0, stands: true },
  { center: { x: 1410, y: 1960 }, radius: 134, angle: -0.5, stands: false },
  { center: { x: 230, y: 2420 }, radius: 128, angle: 0.5, stands: false },
  { center: { x: 1450, y: 2860 }, radius: 122, angle: 0, stands: true },
];

const ANT_LINE: Point[] = Array.from({ length: 70 }, (_, step) => ({
  x: 800 + 12 * Math.sin(step * 0.2),
  y: 1750 - step * 11,
}));

/** True if a place is free of the bales and of the trail of the ants. */
function free(place: Point, more = 0): boolean {
  return (
    BALES.every(({ center, radius }) => tileDistance(place, center, FORM_TILE) > radius + more) &&
    !(Math.abs(place.x - 800) < 34 && place.y > 940 && place.y < 1800)
  );
}

/** The far layer: the pale dry earth with cracks, and the tracks of the machine with the print of its tires. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(
    random,
    FLOOR,
    [{ tones: EARTH.slice(1, 5), count: 60, sizes: [80, 220], alpha: 0.42 }],
    ({ context }) => {
      for (const line of TRACKS) {
        stroke(context, hsl(24, 40, 8, 0.5), TRACK.half * 2.2, () => {
          traceLine(context, line, 0);
        });
      }
    },
  );
  const { context, tile } = sheet;
  paintStrokes(sheet, EARTH, 0.6, 5000, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    return {
      center,
      length: between(random, 12, 34),
      width: between(random, 4, 9),
      angle: Math.PI / 2 + between(random, -0.9, 0.9),
      light:
        0.5 * random() +
        0.45 * lightAt(center.x, center.y, tile) +
        (inTrack(center) ? -0.22 : 0.05),
    };
  });
  // The print of the tires: slanted bars that meet in the middle of the track, each with a lit edge.
  for (const line of TRACKS) {
    for (const [color, wide, by] of [
      [shade(0.42), 15, 0],
      [hsl(36, 32, 42, 0.36), 4, -9],
    ] as const) {
      for (let first = 0; first < tile; first += 640) {
        stroke(context, color, wide, () => {
          for (let y = first; y < Math.min(first + 640, tile); y += 40) {
            const x = line[Math.round((y / tile) * (line.length - 1))]?.x ?? TRACK.middle;
            context.moveTo(x - 48, y + 24 + by);
            context.lineTo(x - 7, y + by);
            context.moveTo(x + 48, y + 44 + by);
            context.lineTo(x + 7, y + 20 + by);
          }
        });
      }
    }
  }
  // The dry cracks: a net of long lines with branches.
  for (const [color, wide, by] of [
    [hsl(24, 40, 4, 0.55), 3, 0],
    [hsl(38, 34, 50, 0.22), 1.4, 2.4],
  ] as const) {
    const own = cosmeticRandom(SUN.seed + 7);
    stroke(context, color, wide, () => {
      for (let index = 0; index < 46; index++) {
        const start = { x: own() * WIDTH, y: own() * tile };
        const angle = own() * FULL;
        const lines = [0, 2.1, 4.2].map((turn) =>
          crack(own, start, angle + turn, between(own, 60, 150), 7),
        );
        const branches = lines.map((line) => crack(own, line[3] ?? start, own() * FULL, 48, 3));
        for (const shift of wrapShifts(start.y, 220, tile)) {
          for (const line of [...lines, ...branches]) traceLine(context, line, shift + by);
        }
      }
    });
  }
  lightOver(sheet, sunOf(SUN));
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile };
}

/** Paints the short stalks in their rows: each one leans a little, with a lit cut at its top. */
function paintStubs(sheet: Sheet, random: Random): void {
  const { context, tile } = sheet;
  type Stub = { foot: Point; top: Point; thick: number };
  const groups: Stub[][] = STRAW.map(() => []);
  const gap = 66;
  for (let row = 0; row * gap < WIDTH + gap; row++) {
    for (let y = 0; y < tile; y += 27) {
      const place = {
        x: row * gap + 6 + between(random, -5, 5),
        y: y + between(random, -7, 7),
      };
      if (inTrack(place, 4) || !free(place, 6) || random() < 0.1) continue;
      // A plant leaves two or three stalks from one foot.
      const stalks = random() < 0.5 ? 2 : 3;
      for (let one = 0; one < stalks; one++) {
        const foot = { x: place.x + between(random, -6, 6), y: place.y + between(random, -6, 6) };
        const top = away(foot, between(random, -2.2, -0.9), between(random, 8, 15));
        const light = 0.4 * random() + 0.6 * lightAt(place.x, place.y, tile);
        groups[Math.min(Math.floor(light * 3), 2)]?.push({
          foot,
          top,
          thick: between(random, 4, 5.6),
        });
      }
    }
  }
  groups.forEach((stubs, index) => {
    const tone = STRAW[index] ?? BALE;
    for (let first = 0; first < stubs.length; first += 250) {
      const some = stubs.slice(first, first + 250);
      const lines = (color: string, wide: number, long: number, by: number) => {
        stroke(context, color, wide, () => {
          for (const { foot, top } of some) {
            context.moveTo(foot.x + by, foot.y + by);
            context.lineTo(
              foot.x + (top.x - foot.x) * long + by,
              foot.y + (top.y - foot.y) * long + by,
            );
          }
        });
      };
      // The hard shade of a stalk falls to the bottom right.
      stroke(context, shade(0.42), 5, () => {
        for (const { foot } of some) {
          context.moveTo(foot.x, foot.y);
          context.lineTo(foot.x + 13, foot.y + 17);
        }
      });
      lines(toneColor(tone, -12), 5, 1, 0);
      lines(toneColor(tone, -2), 2.6, 1, -0.9);
      fill(context, toneColor(tone, 4), () => {
        for (const { top, thick } of some) traceOval(context, top, thick / 2, thick / 2.4, 0, 0);
      });
      fill(context, toneColor(tone, -20), () => {
        for (const { top, thick } of some) traceOval(context, top, thick / 4.6, thick / 5.4, 0, 0);
      });
    }
  });
}

/** Paints a round bale that lies on the ground: from above a soft box, with the straw wound around it and a net. */
function paintLyingBale(context: Context, random: Random, radius: number): void {
  const half = { x: radius * 1.02, y: radius * 0.92 };
  const outline = blob(random, ORIGIN, 1, 0, 28).map(({ x, y }) => {
    const box = (value: number) => Math.sign(value) * Math.abs(value) ** 0.28;
    return {
      x: box(x) * half.x * between(random, 0.985, 1.02),
      y: box(y) * half.y * between(random, 0.975, 1.02),
    };
  });
  // The roll: dark at its two low sides, light along its top.
  const roll = context.createLinearGradient(0, -half.y, 0, half.y);
  for (const [stop, lift] of [
    [0, -9],
    [0.2, 1],
    [0.38, 6],
    [0.62, -2],
    [0.86, -11],
    [1, -18],
  ] as const) {
    roll.addColorStop(stop, toneColor(BALE, lift));
  }
  fill(context, roll, () => {
    traceBlob(context, outline, 0);
  });
  context.save();
  context.beginPath();
  traceBlob(context, outline, 0);
  context.clip();
  for (const lift of [-13, -7, 5, 10]) {
    stroke(context, toneColor(BALE, lift, 0.42), 1.7, () => {
      for (let line = 0; line < 105; line++) {
        const from = {
          x: between(random, -half.x, half.x),
          y: between(random, -half.y, half.y),
        };
        const to = away(from, Math.PI / 2 + between(random, -0.24, 0.24), between(random, 16, 46));
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
  }
  // The strings of the bale: they press a groove into the straw.
  for (const x of [-0.62, -0.22, 0.2, 0.6]) {
    for (const [color, wide, by] of [
      [shade(0.42), 5, 1.5],
      [hsl(40, 16, 50, 0.7), 1.8, 0],
    ] as const) {
      stroke(context, color, wide, () => {
        context.moveTo(x * half.x + by, -half.y);
        context.quadraticCurveTo(x * half.x + 5 + by, 0, x * half.x + by, half.y);
      });
    }
  }
  context.restore();
}

/** Paints a round bale that stands on its flat end: the straw goes around in a spiral. */
function paintStandingBale(context: Context, random: Random, radius: number): void {
  const outline = blob(random, ORIGIN, radius, 0.02, 30);
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.7, [
      toneColor(BALE, 5),
      toneColor(BALE, 0),
      toneColor(BALE, -13),
    ]),
    () => {
      traceBlob(context, outline, 0);
    },
  );
  for (const [color, wide, by] of [
    [shade(0.5), 4.6, 1.4],
    [toneColor(BALE, 9, 0.5), 2, -1.2],
  ] as const) {
    const spiral = baleSpiral(cosmeticRandom(77), radius * 0.94, 7.5);
    stroke(context, color, wide, () => {
      traceLine(
        context,
        spiral.map(({ x, y }) => ({ x: x + by, y: y + by })),
        0,
      );
    });
  }
  for (const lift of [-11, 6, 11]) {
    stroke(context, toneColor(BALE, lift, 0.45), 1.6, () => {
      for (let line = 0; line < 95; line++) {
        const far = radius * 0.93 * Math.sqrt(random());
        const turn = random() * FULL;
        const from = away(ORIGIN, turn, far);
        const to = away(from, turn + Math.PI / 2 + between(random, -0.3, 0.3), 24);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
  }
  // The rounded edge falls away into the shade at the bottom right.
  fill(
    context,
    glow(context, { x: -radius * 0.22, y: -radius * 0.28 }, 0, radius * 1.32, [
      shade(0),
      shade(0),
      shade(0.06),
      shade(0.5),
    ]),
    () => {
      traceBlob(context, outline, 0);
    },
  );
}

/** Paints a bale with its shade and the loose straw around its foot. */
function paintBale(sheet: Sheet, random: Random, bale: Bale): void {
  const { center, radius, angle, stands } = bale;
  const around = Array.from({ length: 80 }, () =>
    away(center, random() * FULL, radius * between(random, 0.95, 1.32)),
  );
  paintStraw(sheet, random, around, [16, 44], STRAW, () => random() * FULL);
  // A bale is high: its shade is long, and it is the same for each turn of the bale.
  drawTurned(sheet, random, center, 0, radius * 2.2, (context) => {
    for (const [by, size, alpha] of [
      [0.2, 1.3, 0.55],
      [0.52, 1.24, 0.42],
    ] as const) {
      const middle = { x: by * radius * 0.75, y: by * radius };
      const wide = radius * size;
      fill(
        context,
        glow(context, middle, 0, wide, [shade(alpha), shade(alpha), shade(alpha), shade(0)]),
        () => {
          traceOval(context, middle, wide, wide, 0, 0);
        },
      );
    }
  });
  drawTurned(sheet, random, center, angle, radius * 1.5, (context, own) => {
    if (stands) paintStandingBale(context, own, radius);
    else paintLyingBale(context, own, radius);
  });
}

/** The middle layer: the rows of stubs, the loose straw, some stones, the holes of the ants, and the bales. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  for (const hole of [ANT_LINE[0], ANT_LINE.at(-1)]) {
    if (hole === undefined) continue;
    drawTurned(sheet, random, hole, 0, 40, (own, dice) => {
      paintNestHole(own, dice, 20, CRUMBS);
    });
  }
  paintStubs(sheet, random);
  // The machine left the straw in long swaths between the tracks and beside them.
  const swath = Array.from({ length: 1900 }, () => {
    const lane = [430, 690, 910, 1170][Math.floor(random() * 4)] ?? 800;
    const wide = 90 * (random() + random() - 1);
    return random() < 0.55
      ? { x: lane + wide, y: random() * tile }
      : { x: random() * WIDTH, y: random() * tile };
  }).filter((place) => free(place, -20));
  paintStraw(sheet, random, swath, [12, 40], STRAW, () => Math.PI / 2 + between(random, -1.1, 1.1));
  scatter(sheet, random, {
    ...{ count: 14, apart: 160, reach: 40, turned: false },
    where: (own) => ({ x: own() * WIDTH, y: own() * tile }),
    free: (place) => free(place, 40),
    paint: (own, dice) => {
      paintStone(own, dice, between(dice, 9, 20), STONE);
    },
  });
  for (const bale of BALES) paintBale(sheet, random, bale);
  finishThings(sheet, sunOf(SUN), { by: 6, alpha: 0.4 });
  return { canvas: sheet.canvas, tile };
}

/** Two dark butterflies over the hot field, one at each side. */
function fliersOf(): Fliers {
  return {
    ...{ speed: FIELD_FORM_SPEED, tile: FORM_TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: butterflies(cosmeticRandom(9621), "red-admiral", [
      { center: { x: 340, y: 1980 }, reach: 190, pair: false },
      { center: { x: 1250, y: 2480 }, reach: 180, pair: false },
    ]),
  };
}

/** The hard, warm light of the hot afternoon. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff0d8", strength: 2.2, from: [-0.65, 0.75, 1] }],
  around: { color: "#f6ead6", strength: 0.86 },
};

/** The form "stubble": the cut field with its bales in the hot afternoon. */
export const STUBBLE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FIELD_FORM_SPEED },
  plants: { paint: paintThings, speed: FIELD_FORM_SPEED },
  workers: () => fieldAnts([ANT_LINE], 9611),
  fliers: fliersOf,
  near: (random) =>
    paintNearLeaves(random, {
      groups: 4,
      tones: [
        { hue: 62, saturation: 24, lightness: 12 },
        { hue: 40, saturation: 26, lightness: 13 },
      ],
      lengths: [150, 220],
    }),
  blur: (random) =>
    paintFieldAir(random, {
      shafts: { count: 4, hue: 38, saturation: 60, lightness: 74, strength: 0.02 },
      clouds: {
        count: 8,
        color: { hue: 34, saturation: 40, lightness: 68 },
        strength: 0.045,
        edge: 420,
      },
      leaves: null,
    }),
  haze: new Color(0.05, 0.03, 0.012),
  lights: LIGHTS,
  dust: 0.24,
};

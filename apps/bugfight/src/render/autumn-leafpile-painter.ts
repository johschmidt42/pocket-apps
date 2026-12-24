import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  autumnShade,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  settle,
  sideness,
} from "./autumn-form-kit.ts";
import { heapAt } from "./autumn-form-shapes.ts";
import { paintBasket } from "./autumn-fruit-things.ts";
import { paintLeafRake } from "./autumn-garden-things.ts";
import { floorSheet, FORM_TILE, paintStrokes, thingsSheet } from "./forest-kit.ts";
import { type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  glow,
  softGround,
  traceBlob,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import { layLongShades, putStamp, sunOf } from "./sunflower-form-kit.ts";

/**
 * The painter of the form "leafpile" of the autumn garden: the arena of the Night Wanderer, the end boss of chapter 9. In
 * the last red light, somebody raked all leaves of the garden into one huge heap. The rake and the basket still lie beside
 * it. The heap fills the ground of the arena. Its middle is dark and even: the leaves that move in the fight, and the
 * hedgehog, show on it. At its foot to the light, the leaves glow rust red.
 */

/** The middle of the heap in the tile, and its radius. */
const HEAP: Point = { x: WIDTH / 2, y: FORM_TILE / 2 };
const RADIUS = 770;

const LAWN: Tone[] = [
  { hue: 98, saturation: 18, lightness: 9 },
  { hue: 86, saturation: 20, lightness: 13 },
  { hue: 72, saturation: 22, lightness: 18 },
  { hue: 56, saturation: 24, lightness: 23 },
];
const FLOOR: Tone = { hue: 82, saturation: 19, lightness: 13 };
const LEAVES: Tone[] = [
  { hue: 14, saturation: 36, lightness: 19 },
  { hue: 20, saturation: 38, lightness: 20 },
  { hue: 26, saturation: 34, lightness: 20 },
  { hue: 6, saturation: 30, lightness: 16 },
  { hue: 34, saturation: 26, lightness: 19 },
];
/** How much lighter the leaves of the heap are, from the side in the shade to the side in the light. */
const LEVELS = [-7, -4, -2, 0, 2];

const RAKE = { center: { x: 1130, y: 2620 }, length: 860, angle: -0.42 };
const BASKET = { center: { x: 300, y: 620 }, radius: 165 };
const SUN = {
  ...{ seed: 9997, count: 8, strength: 0.1 },
  sun: { hue: 16, saturation: 64, lightness: 60 },
};

/** The far layer: the evening lawn with the lines of the rake, and the deep shade under the heap. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(random, FLOOR, [
    { tones: LAWN.slice(0, 3), count: 60, sizes: [80, 230], alpha: 0.4 },
  ]);
  const { context, tile } = sheet;
  paintStrokes(sheet, LAWN, 0.75, 12500, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    const { part } = heapAt(center, HEAP, RADIUS);
    if (part < 0.9) return null;
    // The rake combed the grass to the heap.
    const angle = Math.atan2(HEAP.y - center.y, HEAP.x - center.x) + between(random, -0.55, 0.55);
    return {
      center,
      ...{ length: between(random, 13, 30), width: between(random, 2, 3.8), angle },
      light: random() ** 1.2,
    };
  });
  layLongShades(sheet, {
    seed: 9998,
    places: [{ center: BASKET.center, radius: BASKET.radius }],
    angle: 0.75,
    length: [420, 420],
    color: autumnShade,
    alpha: 0.4,
  });
  const by = { x: HEAP.x + 70, y: HEAP.y + 105 };
  fill(
    context,
    glow(context, by, 0, RADIUS * 1.24, [
      autumnShade(1),
      autumnShade(1),
      autumnShade(0.96),
      autumnShade(0.6),
      autumnShade(0),
    ]),
    () => {
      traceOval(context, by, RADIUS * 1.24, RADIUS * 1.24, 0, 0);
    },
  );
  context.globalCompositeOperation = "overlay";
  context.drawImage(sunOf(SUN), 0, 0, WIDTH, tile);
  context.globalCompositeOperation = "source-over";
  return { canvas: softGround(sheet, 0.5, toneColor(FLOOR, 0)), tile };
}

/** Lays the leaves of the heap: from its foot to its top, each in the light of its place on the round slope. */
function layHeap(sheet: Sheet, random: Random): void {
  const { context } = sheet;
  // A dark body under the leaves: no lawn shows through the heap.
  fill(context, hsl(14, 34, 7), () => {
    traceBlob(context, blob(random, HEAP, RADIUS * 0.93, 0.05, 22, 1, 0), 0);
  });
  const stamps = LEVELS.map((lift) =>
    leafStamps(
      sheet,
      random,
      {
        ...{ kinds: ["maple", "oak", "heart", "long", "maple", "hand"], sizes: [40, 62] },
        tones: LEAVES.map((tone) => ({
          ...tone,
          lightness: Math.max(tone.lightness + lift, 5),
          saturation: tone.saturation + lift,
        })),
      },
      13,
    ),
  );
  const places = Array.from({ length: 2500 }, () =>
    away(HEAP, random() * FULL, RADIUS * 1.04 * Math.sqrt(random())),
  ).toSorted((one, other) => heapAt(other, HEAP, RADIUS).part - heapAt(one, HEAP, RADIUS).part);
  for (const place of places) {
    const { part, light } = heapAt(place, HEAP, RADIUS);
    // The edge of the heap is ragged: some leaves slid down onto the lawn.
    if (part > 0.96 && random() < 0.5) continue;
    // The middle has one even dark tone: only at the slope, the light and the shade begin.
    const level =
      1.35 +
      (light - 0.5) * 5.6 * Math.min(part * 1.25, 1) +
      between(random, -0.55, 0.55) * (0.5 + part);
    const row = stamps[Math.min(Math.max(Math.round(level), 0), LEVELS.length - 1)] ?? [];
    const stamp = row[Math.floor(random() * row.length)];
    if (stamp !== undefined) putStamp(sheet, stamp, place);
  }
  // A soft shade over the middle: the leaves there are one calm dark ground for the fight.
  context.globalCompositeOperation = "source-atop";
  fill(
    context,
    glow(context, HEAP, 0, RADIUS * 0.8, [
      autumnShade(0.28),
      autumnShade(0.25),
      autumnShade(0.13),
      autumnShade(0),
    ]),
    () => {
      traceOval(context, HEAP, RADIUS * 0.8, RADIUS * 0.8, 0, 0);
    },
  );
  context.globalCompositeOperation = "source-over";
}

/** The middle layer: leaves on the lawn, the heap, the rake and the basket. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  const loose = leafStamps(
    sheet,
    random,
    { kinds: ["maple", "oak", "heart", "long"], tones: LEAVES, sizes: [30, 52] },
    36,
  );
  const near = (place: Point) => heapAt(place, HEAP, RADIUS).part;
  layLeaves(
    sheet,
    random,
    loose,
    driftOf(random, tile, 620, (place) =>
      near(place) < 0.9
        ? 0
        : 0.14 + 0.75 * Math.max(1.35 - near(place), 0) + 0.3 * sideness(place.x, 420),
    ),
  );
  layHeap(sheet, random);
  drawTurned(sheet, random, BASKET.center, 0, BASKET.radius * 1.6, (context, own) => {
    paintBasket(context, own, BASKET.radius, () => {
      for (let leaf = 0; leaf < 40; leaf++) {
        const stamp = loose[Math.floor(own() * loose.length)];
        const at = away({ x: 0, y: 0 }, own() * FULL, BASKET.radius * 0.66 * Math.sqrt(own()));
        if (stamp !== undefined)
          context.drawImage(
            stamp.canvas,
            at.x - stamp.reach,
            at.y - stamp.reach,
            stamp.reach * 2,
            stamp.reach * 2,
          );
      }
    });
  });
  drawTurned(sheet, random, RAKE.center, RAKE.angle, RAKE.length * 0.75, (context) => {
    paintLeafRake(context, RAKE.length);
  });
  // Some leaves still hang in the tines of the rake.
  const fan = away(RAKE.center, RAKE.angle + Math.PI, RAKE.length * 0.6);
  layLeaves(
    sheet,
    random,
    loose,
    Array.from({ length: 7 }, () => away(fan, random() * FULL, between(random, 10, 95))),
  );
  settle(sheet, sunOf(SUN), { by: 12, alpha: 0.6 });
  return { canvas: sheet.canvas, tile };
}

/** The last light of the day: low and red from the left, with a dull sky. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffd2ae", strength: 2.15, from: [-1, 0.6, 0.8] },
    { color: "#8c96a8", strength: 0.4, from: [1, -0.5, -0.2] },
  ],
  around: { color: "#d8c8c0", strength: 0.74 },
};

/** The form "leafpile": the arena of the Night Wanderer on the great heap of leaves. */
export const LEAFPILE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  // An arena has no small life: it would walk on while the flight stands.
  workers: null,
  fliers: null,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 6, lengths: [230, 340], bark: { hue: 14, saturation: 20, lightness: 8 } },
      leaves: {
        kinds: ["maple"],
        sizes: [60, 88],
        each: 2,
        tones: [
          { hue: 10, saturation: 40, lightness: 11 },
          { hue: 22, saturation: 36, lightness: 11 },
        ],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: null,
      clouds: {
        count: 7,
        color: { hue: 12, saturation: 60, lightness: 48 },
        strength: 0.028,
        edge: 320,
      },
      leaves: {
        kinds: ["maple", "oak"],
        count: 6,
        color: hsl(10, 46, 5, 0.6),
        small: hsl(14, 56, 16, 0.5),
      },
    }),
  haze: new Color(0.024, 0.012, 0.009),
  lights: LIGHTS,
  dust: 0.22,
  arena: HEAP.y,
};

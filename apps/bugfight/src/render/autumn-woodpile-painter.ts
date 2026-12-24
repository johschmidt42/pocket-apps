import { Color } from "three";
import {
  AUTUMN_FORM_SPEED,
  driftOf,
  layLeaves,
  leafStamps,
  paintAutumnAir,
  paintAutumnTwigs,
  settle,
  sideness,
} from "./autumn-form-kit.ts";
import {
  paintAxe,
  paintChip,
  paintDrillHoles,
  paintLog,
  paintLogEnd,
  paintLogTop,
  paintSplit,
  type Bark,
} from "./autumn-wood-things.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { floorSheet, FORM_TILE, paintStrokes, thingsSheet } from "./forest-kit.ts";
import { lightOver, type Random } from "./greenhouse-form-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  drawTurned,
  fill,
  FULL,
  softGround,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  hsl,
  lightAt,
  pick,
  tileDistance,
  toneColor,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt } from "./scene-art.ts";
import { putStamp, stampFor, sunOf } from "./sunflower-form-kit.ts";

/**
 * The painter of the form "woodpile" of the autumn garden: the arena of the Drillmaster, the first mini boss of chapter 9.
 * The way goes over a yard with sawdust, split wood and an axe in its block. Then the great pile of logs begins: long trunks
 * lie side by side across the field. The flight stops over its middle. The bark in the middle is calm and dark: the holes
 * and the logs of the fight show on it. At the two sides, short logs stand on their cut end and show their year rings.
 */

/** The y of the middle of the pile in the tile: there the flight stops. */
const ARENA = FORM_TILE / 2;
/** Half of the length of the pile along the flight. */
const HALF_PILE = 860;

const YARD: Tone = { hue: 28, saturation: 26, lightness: 23 };
const EARTH: Tone[] = [
  { hue: 22, saturation: 26, lightness: 13 },
  { hue: 26, saturation: 27, lightness: 18 },
  { hue: 30, saturation: 28, lightness: 24 },
  { hue: 33, saturation: 28, lightness: 30 },
  { hue: 35, saturation: 28, lightness: 36 },
];
const BARKS: Bark[] = [
  { tone: { hue: 23, saturation: 22, lightness: 23 }, rough: 0.9, bands: false },
  { tone: { hue: 26, saturation: 16, lightness: 24 }, rough: 0.55, bands: false },
  { tone: { hue: 20, saturation: 25, lightness: 22 }, rough: 0.7, bands: false },
  { tone: { hue: 36, saturation: 13, lightness: 25 }, rough: 0.8, bands: false },
];
const BIRCH: Bark = { tone: { hue: 36, saturation: 7, lightness: 38 }, rough: 0, bands: true };
const MOSS: Tone[] = [
  { hue: 84, saturation: 26, lightness: 22 },
  { hue: 74, saturation: 26, lightness: 25 },
];
const LEAVES: Tone[] = [
  { hue: 16, saturation: 46, lightness: 26 },
  { hue: 26, saturation: 46, lightness: 28 },
  { hue: 36, saturation: 32, lightness: 24 },
];
const SUN = {
  ...{ seed: 9951, count: 10, strength: 0.13 },
  sun: { hue: 32, saturation: 46, lightness: 66 },
};

/** The logs of the pile, from top to bottom. The birch lies near its top and its foot, not in the middle. */
type Log = { y: number; half: number; bark: Bark; lean: number; from: number; to: number };
function logsOf(): Log[] {
  const random = cosmeticRandom(9957);
  const logs: Log[] = [];
  let y = ARENA - HALF_PILE;
  while (y < ARENA + HALF_PILE) {
    const half = between(random, 46, 104);
    y += half;
    const index = logs.length;
    const birch = Math.abs(y - ARENA) > 470 && index % 4 === 1;
    logs.push({
      y,
      half,
      bark: birch ? BIRCH : pick(random, BARKS, BIRCH),
      lean: between(random, -0.034, 0.034),
      // Some logs end inside of the picture, by turns at the left and at the right side.
      from: index % 3 === 0 ? between(random, 60, 200) : -60,
      to: index % 3 === 1 ? WIDTH - between(random, 60, 200) : WIDTH + 60,
    });
    y += half * 0.88;
  }
  return logs;
}

/** The short logs that stand on their end at the sides: on the pile's edge and in the yard. */
const TOPS: Spot[] = [
  { center: { x: 120, y: 940 }, radius: 128 },
  { center: { x: 1500, y: 1070 }, radius: 112 },
  { center: { x: 1462, y: 860 }, radius: 84 },
  { center: { x: 88, y: 1440 }, radius: 106 },
  { center: { x: 1512, y: 1640 }, radius: 122 },
  { center: { x: 104, y: 1960 }, radius: 118 },
  { center: { x: 1488, y: 2190 }, radius: 104 },
  { center: { x: 250, y: 2140 }, radius: 76 },
  { center: { x: 1330, y: 2560 }, radius: 92 },
  { center: { x: 1490, y: 330 }, radius: 100 },
];
/** The block with the axe. */
const BLOCK: Spot = { center: { x: 330, y: 2900 }, radius: 165 };

/** True if a place is on the pile. */
function onPile(y: number, margin = 0): boolean {
  return Math.abs(y - ARENA) < HALF_PILE + margin;
}

/** The far layer: the yard full of sawdust and bark. Under the pile it is black. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(
    random,
    YARD,
    [
      { tones: EARTH.slice(0, 3), count: 44, sizes: [90, 240], alpha: 0.42 },
      { tones: EARTH.slice(3), count: 34, sizes: [80, 200], alpha: 0.3 },
    ],
    ({ context }) => {
      context.fillStyle = hsl(18, 34, 6, 0.95);
      context.fillRect(-40, ARENA - HALF_PILE + 30, WIDTH + 80, 2 * HALF_PILE - 40);
    },
  );
  const { tile } = sheet;
  paintStrokes(sheet, EARTH, 0.62, 5200, () => {
    const center = { x: random() * WIDTH, y: random() * tile };
    if (onPile(center.y, -40)) return null;
    return {
      center,
      ...{ length: between(random, 8, 24), width: between(random, 3, 8), angle: random() * FULL },
      light: 0.6 * random() + 0.4 * lightAt(center.x, center.y, tile),
    };
  });
  // Fine sawdust: pale grains in drifts around the block and before the pile.
  paintStrokes(
    sheet,
    [
      { hue: 32, saturation: 28, lightness: 33 },
      { hue: 34, saturation: 27, lightness: 40 },
    ],
    0.75,
    5200,
    () => {
      const near = random() < 0.55;
      const center = near
        ? away(BLOCK.center, random() * FULL, 120 + 420 * random() ** 1.6)
        : { x: random() * WIDTH, y: random() * tile };
      const y = (center.y + tile) % tile;
      if (onPile(y, -40)) return null;
      return {
        center: { x: center.x, y },
        ...{
          length: between(random, 2.5, 6),
          width: between(random, 2, 3.4),
          angle: random() * FULL,
          light: random(),
        },
      };
    },
  );
  lightOver(sheet, sunOf(SUN));
  return { canvas: softGround(sheet, 0.5, toneColor(YARD, 0)), tile };
}

/** Puts the logs of the pile on the sheet, the lower ones in the picture on top of the shade of the ones above. */
function putLogs(sheet: Sheet, random: Random): void {
  for (const { y, half, bark, lean, from, to } of logsOf()) {
    const center = { x: (from + to) / 2, y };
    drawTurned(sheet, random, center, lean, half * 2, (context, own) => {
      const length = to - from;
      paintLog(context, own, length, half, bark);
      for (const end of [from > 0 ? -1 : 0, to < WIDTH ? 1 : 0]) {
        if (end === 0) continue;
        context.save();
        context.translate((end * length) / 2, 0);
        paintLogEnd(context, half, end);
        context.restore();
      }
      // Small beetles drilled into some of the logs, away from the middle.
      if (bark.bands || own() < 0.4) return;
      context.save();
      context.translate((own() < 0.5 ? -1 : 1) * between(own, 330, 560), -half * 0.1);
      paintDrillHoles(context, own, Math.floor(between(own, 3, 8)), half);
      context.restore();
    });
    // Moss grows on some of the logs, at the two sides only.
    if (bark.bands || random() < 0.35) continue;
    const left = random() < 0.5;
    const x = left ? between(random, 120, 330) : WIDTH - between(random, 120, 330);
    for (let cushion = 0; cushion < 5; cushion++) {
      const at = {
        x: x + between(random, -130, 130),
        y: y + between(random, -half * 0.6, half * 0.15),
      };
      const size = between(random, 14, 34);
      drawTurned(sheet, random, at, 0, size * 2.4, (context, own) => {
        paintMossPad(context, own, size, pick(own, MOSS, BIRCH.tone));
      });
    }
  }
}

/** Paints a flat pad of moss around (0, 0): many small dots, the dark ones first. */
function paintMossPad(
  context: CanvasRenderingContext2D,
  random: Random,
  size: number,
  tone: Tone,
): void {
  for (const [lift, by, count] of [
    [-9, 2, 60],
    [-2, 0, 80],
    [7, -1.5, 44],
  ] as const) {
    fill(context, toneColor(tone, lift, 0.9), () => {
      for (let dot = 0; dot < count; dot++) {
        const at = away(
          { x: by, y: by },
          random() * FULL,
          size * Math.sqrt(random()) * between(random, 0.7, 1.1),
        );
        const wide = between(random, 1.8, 4.4);
        context.moveTo(at.x * 1.7 + wide, at.y);
        context.arc(at.x * 1.7, at.y, wide, 0, FULL);
      }
    });
  }
}

/** The middle layer: the yard with its split wood and its block, then the pile. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  const chips = Array.from({ length: 26 }, () =>
    stampFor(sheet, 24, (context) => {
      paintChip(context, random, between(random, 6, 17));
    }),
  );
  const chipAt = (place: Point) => {
    const stamp = pick(random, chips, chips[0] ?? stampFor(sheet, 1, () => undefined));
    putStamp(sheet, stamp, place);
  };
  for (const place of driftOf(random, tile, 900, ({ y }) => (onPile(y) ? 0 : 0.5))) chipAt(place);
  for (let chip = 0; chip < 170; chip++) {
    const at = away(BLOCK.center, random() * FULL, 150 + 300 * random() ** 1.5);
    chipAt({ x: at.x, y: (at.y + tile) % tile });
  }
  const leaves = leafStamps(
    sheet,
    random,
    { kinds: ["oak", "long", "maple"], tones: LEAVES, sizes: [26, 42] },
    30,
  );
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 260, ({ x, y }) => (onPile(y, 20) ? 0 : 0.15 + 0.85 * sideness(x, 500))),
  );
  // Split wood in loose heaps in the yard.
  for (const [x, y, count] of [
    [1290, 150, 9],
    [260, 420, 11],
    [1340, 2830, 10],
    [760, 2640, 4],
    [850, 330, 3],
    [240, 2530, 6],
  ] as const) {
    for (let piece = 0; piece < count; piece++) {
      const at = away({ x, y }, piece * 2.4, 34 + 46 * Math.sqrt(piece));
      drawTurned(
        sheet,
        random,
        { x: at.x, y: (at.y + tile) % tile },
        between(random, -0.7, 0.7),
        150,
        (context, own) => {
          paintSplit(
            context,
            own,
            between(own, 130, 210),
            between(own, 32, 56),
            pick(own, BARKS, BIRCH).tone,
          );
        },
      );
    }
  }
  putLogs(sheet, random);
  for (const { center, radius } of [...TOPS, BLOCK]) {
    drawTurned(sheet, random, center, 0, radius * 1.6, (context, own) => {
      paintLogTop(context, own, radius, pick(own, BARKS, BIRCH).tone, between(own, -4, 3));
    });
  }
  drawTurned(sheet, random, away(BLOCK.center, 2.6, 24), 0, 420, (context) => {
    paintAxe(context, 150, 0.5);
  });
  // A few leaves lie on the pile, none in its middle.
  const free = ({ x, y }: Point) =>
    TOPS.every(({ center, radius }) => tileDistance({ x, y }, center, tile) > radius * 0.8) &&
    onPile(y);
  layLeaves(
    sheet,
    random,
    leaves,
    driftOf(random, tile, 330, (place) => (free(place) ? sideness(place.x, 480) ** 1.3 : 0)),
  );
  settle(sheet, sunOf({ ...SUN, strength: 0.09 }), { by: 13, alpha: 0.55 });
  return { canvas: sheet.canvas, tile };
}

/** The clear light of an afternoon behind a shed: warm, a little weak. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#fff2e0", strength: 2.1, from: [-0.6, 0.8, 1] }],
  around: { color: "#efe6dc", strength: 0.9 },
};

/** The form "woodpile": the arena of the Drillmaster on the great pile of logs. */
export const WOODPILE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: AUTUMN_FORM_SPEED },
  plants: { paint: paintThings, speed: AUTUMN_FORM_SPEED },
  workers: null,
  fliers: null,
  near: (random) =>
    paintAutumnTwigs(random, {
      ...{ count: 5, lengths: [200, 320], bark: { hue: 20, saturation: 20, lightness: 10 } },
      leaves: {
        kinds: ["oak"],
        sizes: [56, 80],
        each: 2,
        tones: [{ hue: 18, saturation: 40, lightness: 12 }],
      },
    }),
  blur: (random) =>
    paintAutumnAir(random, {
      shafts: null,
      clouds: {
        count: 6,
        color: { hue: 32, saturation: 40, lightness: 62 },
        strength: 0.04,
        edge: 340,
      },
      leaves: {
        kinds: ["oak", "maple"],
        count: 6,
        color: hsl(16, 40, 6, 0.55),
        small: hsl(20, 46, 18, 0.5),
      },
    }),
  haze: new Color(0.034, 0.02, 0.012),
  lights: LIGHTS,
  dust: 0.26,
  arena: ARENA,
};

import { Color } from "three";
import {
  CELLAR_SPEED,
  hewnBox,
  paintAir,
  paintCandleStump,
  paintStone,
  putOn,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { crack } from "./cellar-shapes.ts";
import {
  carveKnot,
  carveLetters,
  carveWoodlouse,
  paintChain,
  paintChest,
  paintColumn,
  paintMouseBones,
} from "./cellar-vault-things.ts";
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
import { paintNearby } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "vault" of the cellar: its oldest part, seen from above. Huge worn flagstones carry carved signs and
 * letters that many feet made faint. Columns stand at both sides. Between them lie the bones of a mouse, burned candles,
 * rusty chains and a chest. The stone is a cold blue with a little violet, and all is still. It is not more violet: the warm light of a candle makes violet stone
 * pink, and pink is the color of the enemy shots.
 */

/** The colors of the old stone. The form "well" has the same stone. */
export const OLD_STONE: Tone[] = [
  { hue: 232, saturation: 14, lightness: 42 },
  { hue: 226, saturation: 15, lightness: 39 },
  { hue: 240, saturation: 12, lightness: 44 },
  { hue: 219, saturation: 13, lightness: 41 },
];

const ROWS = 7;
const ROW = FORM_TILE / ROWS;
/** The joints of each row: the places of the edges between its stones. */
const JOINTS = [
  [-60, 470, 1010, 1660],
  [-260, 250, 800, 1330, 1800],
  [-40, 560, 1120, 1700],
  [-200, 330, 900, 1450, 1900],
  [-80, 440, 1080, 1660],
  [-300, 260, 760, 1290, 1800],
  [-120, 520, 1150, 1720],
];

/** What is carved in a stone: its row, its place in the row, and the sign. */
type Sign = { row: number; column: number; carve: "woodlouse" | "knot" | string[] };
const SIGNS: Sign[] = [
  { row: 0, column: 1, carve: ["HIC DORMIT", "ASELLUS", "MAGNUS"] },
  { row: 1, column: 2, carve: "knot" },
  { row: 2, column: 1, carve: "woodlouse" },
  { row: 3, column: 1, carve: ["SUB TERRA", "SUB LAPIDE", "SUB AQUA"] },
  { row: 4, column: 1, carve: ["NOLI", "EXCITARE"] },
  { row: 5, column: 2, carve: "woodlouse" },
  { row: 6, column: 1, carve: "knot" },
];

/** The far layer: the flagstones with their signs, their cracks and the dust in the joints. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(250, 26, 8);
  context.fillRect(0, 0, WIDTH, tile);
  JOINTS.forEach((joints, row) => {
    joints.slice(0, -1).forEach((left, column) => {
      const right = joints[column + 1] ?? left;
      const center = { x: (left + right) / 2, y: (row + 0.5) * ROW };
      const sign = SIGNS.find((one) => one.row === row && one.column === column);
      drawTurned(sheet, random, center, between(random, -0.006, 0.006), 350, (own, draws) => {
        paintFlag(own, draws, { wide: right - left, high: ROW }, sign);
      });
    });
  });
  paintAge(sheet, random);
  return { canvas: softGround(sheet, 0.5, hsl(246, 18, 14)), tile };
}

/** One flagstone around its own middle, worn hollow in its middle by many feet. */
export function paintFlag(
  context: Context,
  random: Random,
  { wide, high }: { wide: number; high: number },
  sign?: Sign,
): void {
  const gap = 6;
  const box = {
    left: gap - wide / 2,
    right: wide / 2 - gap,
    top: gap - high / 2,
    bottom: high / 2 - gap,
  };
  const tone = OLD_STONE[Math.floor(random() * OLD_STONE.length)] ?? {
    hue: 240,
    saturation: 13,
    lightness: 41,
  };
  const outline = hewnBox(random, box, 3.4, 74);
  paintStone(context, random, outline, { tone, lift: between(random, -3, 3), edge: 5, grain: 13 });
  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  // The marks of the chisel along its rim.
  stroke(context, toneColor(tone, -9, 0.3), 2, () => {
    for (let x = box.left + 10; x < box.right; x += 17) {
      for (const y of [box.top, box.bottom - 20]) {
        context.moveTo(x, y + 3);
        context.lineTo(x + 6, y + 19);
      }
    }
  });
  if (sign !== undefined) {
    const half = Math.min(wide, high) / 2 - 46;
    if (sign.carve === "woodlouse") carveWoodlouse(context, tone, half, 0.75);
    else if (sign.carve === "knot") carveKnot(context, tone, half, 0.7);
    else if (typeof sign.carve !== "string") {
      carveLetters(context, random, tone, { lines: sign.carve, size: 60, alpha: 0.85 });
    }
    // Feet wore the sign away in some places.
    for (let worn = 0; worn < 4; worn++) {
      const place = { x: between(random, -0.4, 0.4) * wide, y: between(random, -0.4, 0.4) * high };
      for (let step = 0; step < 6; step++) {
        const shape = blob(random, place, 110 - step * 13, 0.22, 10, 0.7, 0.4);
        fill(context, toneColor(tone, 2, 0.13), () => {
          traceBlob(context, shape, 0);
        });
      }
    }
  }
  for (let one = random() < 0.6 ? 0 : 1; one < 2; one++) {
    const start = {
      x: random() < 0.5 ? box.left : box.right,
      y: between(random, -0.4, 0.4) * high,
    };
    const heading = start.x < 0 ? between(random, -0.7, 0.7) : Math.PI + between(random, -0.7, 0.7);
    const line = crack(random, start, heading, between(random, 150, 380), 9);
    for (const [color, by, width] of [
      [toneColor(tone, 17, 0.5), 2.4, 2.4],
      [shade(0.8), 0, 3],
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
  context.restore();
}

/** The age of the floor: pale dust in the corners, dark damp places, and the lighter way in the middle. */
export function paintAge({ context, tile }: Sheet, random: Random): void {
  const soft = createSheet(128, 256, tile);
  for (let patch = 0; patch < 60; patch++) {
    const middle = patch % 3 === 0;
    const x = middle
      ? between(random, 480, 1120)
      : random() < 0.5
        ? 480 * random()
        : WIDTH - 480 * random();
    const place = { x, y: random() * tile };
    const size = between(random, 90, 270);
    const shape = blob(random, place, size, 0.3, 10, between(random, 0.6, 1), random() * 3);
    const color = middle ? hsl(232, 24, 78, 0.07) : hsl(254, 44, 5, 0.2);
    fill(soft.context, color, () => {
      for (const shift of wrapShifts(place.y, size * 1.4, tile))
        traceBlob(soft.context, shape, shift);
    });
  }
  context.drawImage(soften(soft, 4), 0, 0, WIDTH, tile);
}

/** The places of the columns: the two rows stand opposite each other. */
const COLUMNS = [220, 1020, 1820, 2620].flatMap((y) => [
  { x: 108, y },
  { x: WIDTH - 108, y },
]);
const COLUMN: Tone = { hue: 230, saturation: 14, lightness: 40 };

/** The middle layer: the columns, the bones, the candles, the chains and the chest. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const put = putOn(sheet, random);
  for (const [points, size] of [
    [swing({ x: 240, y: 1090 }, { x: 440, y: 1640 }, 120), 17],
    [swing({ x: 1380, y: 2560 }, { x: 1230, y: 2080 }, -130), 17],
    [swing({ x: 1390, y: 330 }, { x: 1320, y: 760 }, -70), 14],
  ] as const) {
    const start = points[0] ?? { x: 0, y: 0 };
    put(start, 0, 700, (context) => {
      paintChain(
        context,
        points.map(({ x, y }) => ({ x: x - start.x, y: y - start.y })),
        size,
      );
    });
  }
  put({ x: 1370, y: 1430 }, -0.2, 330, (context, own) => {
    paintChest(context, own, 300);
  });
  put({ x: 360, y: 640 }, 0.5, 330, (context, own) => {
    paintMouseBones(context, own, 290);
  });
  put({ x: 1240, y: 2880 }, 2.5, 280, (context, own) => {
    paintMouseBones(context, own, 220);
  });
  for (const [x, y, size] of [
    [300, 2330, 36],
    [372, 2402, 25],
    [262, 2432, 20],
    [1330, 1010, 32],
    [1288, 1082, 21],
    [230, 1900, 24],
    [1370, 120, 28],
  ] as const) {
    put({ x, y }, random() * 3, size * 5, (context, own) => {
      paintCandleStump(context, own, size);
    });
  }
  for (const place of COLUMNS) {
    put(place, 0, 260, (context, own) => {
      paintColumn(context, own, 138, COLUMN);
    });
  }
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** A line from one place to the other that hangs to the side by `bow`. */
function swing(from: Point, to: Point, bow: number): Point[] {
  return Array.from({ length: 24 }, (_, step) => {
    const part = step / 23;
    const off = Math.sin(part * Math.PI) * bow + 16 * Math.sin(part * 9);
    return { x: from.x + (to.x - from.x) * part + off, y: from.y + (to.y - from.y) * part };
  });
}

/** The near layer: the ribs of the vault that go out from the walls, dark and out of focus. Their ends fade. */
export function paintRibs(random: Random): Painting {
  return paintNearby(3200, { shade: shade(1), by: { x: 24, y: 36 }, alpha: 0.4 }, (sheet) => {
    for (const [right, y] of [
      [false, 500],
      [true, 1300],
      [false, 2100],
      [true, 2900],
    ] as const) {
      const x = right ? WIDTH + 60 : -60;
      drawTurned(sheet, random, { x, y }, right ? Math.PI : 0, 420, (context) => {
        for (const turn of [-0.85, 0, 0.85]) {
          const tip = away({ x: 0, y: 0 }, turn, 260);
          for (const [lift, width] of [
            [7, 66],
            [11, 46],
            [17, 14],
          ] as const) {
            const fade = context.createLinearGradient(0, 0, tip.x, tip.y);
            fade.addColorStop(0, hsl(246, 18, lift));
            fade.addColorStop(0.5, hsl(246, 18, lift, 0.9));
            fade.addColorStop(1, hsl(246, 18, lift, 0));
            stroke(context, fade, width, () => {
              context.moveTo(0, 0);
              context.lineTo(tip.x, tip.y);
            });
          }
        }
        fill(context, hsl(246, 18, 9), () => {
          context.ellipse(0, 0, 120, 130, 0, 0, FULL);
        });
      });
    }
  });
}

/** The light of the vault: pale violet from far above, and hardly more. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#e2ddff", strength: 2.1, from: [-0.6, 0.8, 1] },
    { color: "#8a7fd0", strength: 0.55, from: [0.6, -0.5, 0.6] },
  ],
  around: { color: "#d2cfea", strength: 0.78 },
};

/** The form "vault": the oldest part, with its carved stones and its columns. */
export const VAULT_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CELLAR_SPEED },
  plants: { paint: paintThings, speed: CELLAR_SPEED },
  workers: null,
  fliers: null,
  near: paintRibs,
  blur: (random) =>
    paintAir(
      random,
      { count: 2, hue: 246, saturation: 30, strength: 0.05, lightness: 68 },
      { count: 6, reach: [220, 340], alpha: 0.15, hue: 244 },
    ),
  haze: new Color(0.021, 0.018, 0.046),
  lights: LIGHTS,
  dust: 0.26,
};

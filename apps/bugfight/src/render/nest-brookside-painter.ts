import { Color } from "three";
import { paintGrain, paintPupa, paintSmall } from "./antnest-painter.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { pondDragonflies, type Fliers } from "./fliers.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";
import { scatter, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  paintBlurLeaves,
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
  tileDistance,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintGrassTuft } from "./plant-brushes.ts";
import {
  GRAIN_TONES,
  inGrass,
  NEST_ANTS,
  NEST_FORM_SPEED,
  NEST_TILE,
  onSand,
  paintDryLeaf,
  paintGrassEdges,
  paintNearGrass,
  paintStone,
  paintTwig,
  SAND,
  SAND_TONES,
  sandSheet,
  type GrassEdge,
} from "./nest-form-kit.ts";
import { DAY_DUST, type SceneArt } from "./scene-art.ts";
import { netPattern, streakPattern } from "./water-patterns.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";

/**
 * The painter of the form "brookside" of the ant nest: the small brook at the top of the painted map of chapter 1. A
 * clear rill winds down the field over a bed of sand and pebbles, and it widens to a puddle at one place. The water cut
 * into the sandy bank of the nest and laid its galleries bare: beside the brook, the open tunnels show as winding grooves
 * in the damp sand, with small round chambers on them. The ants still walk in them. Stones lie in the water, and a twig is
 * caught in it. Grass grows at the edges of the field, and a darter patrols over the water.
 *
 * The bed of the brook is the ground, with the moving light of the water over it. The bank is in the layer of the plants:
 * it is cut out where the water is, as the ledges of the drain of the cellar.
 */

const TILE = NEST_TILE;

/** The damp sand near the water: darker and cooler than the dry sand. */
const DAMP: Tone = { hue: 30, saturation: 24, lightness: 25 };
/** The floor of a gallery: packed, damp sand. */
const GALLERY: Tone = { hue: 30, saturation: 26, lightness: 27 };
/** The bed of the brook under the water. */
const BED: Tone = { hue: 34, saturation: 24, lightness: 32 };
/** The clear water: a cool, dull blue green. */
const WATER: Tone = { hue: 186, saturation: 24, lightness: 24 };
const TUFT: Tone = { hue: 82, saturation: 28, lightness: 30 };

const PLAN_SEED = 8301;
const LIFE_SEED = 8321;

/** The middle of the brook at a height: it winds along the flight. */
const BROOK_WAVES: Wave[] = [
  { turns: 1, reach: 230, phase: 1.1 },
  { turns: 3, reach: 70, phase: 0.2 },
];
const brookAt = (y: number) => WIDTH * 0.5 + waveAt(y, TILE, BROOK_WAVES);

/** The place of the puddle in the tile, and how much wider the brook gets there. */
const POOL = { y: 2150, wide: 150, reach: 210 };

/** The half width of the brook at a height: 55 to 85, and wider at the puddle. */
function halfAt(y: number): number {
  const near = tileDistance({ x: 0, y }, { x: 0, y: POOL.y }, TILE);
  const pool = POOL.wide * Math.exp(-((near / POOL.reach) ** 2));
  return (
    68 +
    waveAt(y, TILE, [
      { turns: 2, reach: 12, phase: 0.7 },
      { turns: 7, reach: 6, phase: 2 },
    ]) +
    pool
  );
}

/** The small bays and points of each bank: the water does not cut a smooth line. */
const BANK_WAVES: Record<number, Wave[]> = {
  [-1]: [
    { turns: 11, reach: 9, phase: 0.4 },
    { turns: 19, reach: 5, phase: 2.2 },
    { turns: 29, reach: 3, phase: 1.3 },
  ],
  [1]: [
    { turns: 13, reach: 8, phase: 1.7 },
    { turns: 23, reach: 5, phase: 0.1 },
    { turns: 31, reach: 3, phase: 2.6 },
  ],
};

/** The edge of the brook on one side (`side` -1 is the left one), `by` farther out, from above the tile to below it. */
function edgeLine(side: number, by = 0): Point[] {
  const waves = BANK_WAVES[side] ?? [];
  return Array.from({ length: 321 }, (_, step) => {
    const y = -40 + (step / 320) * (TILE + 80);
    const bay = side === 0 ? 0 : waveAt(y, TILE, waves);
    return { x: brookAt(y) + side * (halfAt(y) + bay + by), y };
  });
}

/** The outline of the water: the right edge down, the left edge back up. */
function waterOutline(by = 0): Point[] {
  return [...edgeLine(1, by), ...edgeLine(-1, by).reverse()];
}

/** The grass at the two edges of the field: narrow, the bank is wide. */
const EDGES: GrassEdge[] = [
  {
    right: false,
    reach: 120,
    waves: [
      { turns: 2, reach: 50, phase: 2.3 },
      { turns: 6, reach: 22, phase: 0.6 },
    ],
  },
  {
    right: true,
    reach: 130,
    waves: [
      { turns: 3, reach: 50, phase: 0.9 },
      { turns: 5, reach: 24, phase: 1.9 },
    ],
  },
];

/** A gallery that the water laid bare: its line from the brook outward, its chambers, and a branch. */
type Gallery = { line: Point[]; branch: Point[]; chambers: { center: Point; radius: number }[] };

/** The half width of a groove of a gallery. */
const GROOVE = 13;

/** The distance of a place from the water: negative in the water. */
function fromWater(place: Point): number {
  return Math.abs(place.x - brookAt(place.y)) - halfAt(place.y);
}

/** A walk out from a start, in steps that turn a little: it ends before the grass or the water. */
function walk(random: () => number, start: Point, angle: number, steps: number): Point[] {
  const points = [start];
  let heading = angle;
  for (let step = 0; step < steps; step++) {
    heading += between(random, -0.45, 0.45);
    // It bends back to its first direction: a gallery does not turn around.
    heading += (angle - heading) * 0.25;
    const next = away(points.at(-1) ?? start, heading, 22);
    if (next.x < 40 || next.x > WIDTH - 40 || inGrass(EDGES, next, TILE, 50)) break;
    if (step > 1 && fromWater(next) < 30) break;
    points.push(next);
  }
  return points;
}

/** The galleries of the tile: by turns at the left and the right of the brook, each from the water into the bank. */
function galleriesOf(): Gallery[] {
  const random = cosmeticRandom(PLAN_SEED);
  const count = 12;
  const galleries: Gallery[] = [];
  for (let index = 0; index < count; index++) {
    const side = index % 2 === 0 ? -1 : 1;
    const y = ((index + between(random, 0.25, 0.75)) * TILE) / count;
    if (tileDistance({ x: 0, y }, { x: 0, y: POOL.y }, TILE) < 260) continue;
    const start = { x: brookAt(y) + side * (halfAt(y) - 4), y };
    const angle = (side < 0 ? Math.PI : 0) + between(random, -0.7, 0.7);
    const line = walk(random, start, angle, Math.floor(between(random, 9, 17)));
    if (line.length < 5) continue;
    const from = line[Math.floor(line.length * between(random, 0.35, 0.65))] ?? start;
    const branch = walk(
      random,
      from,
      angle + (random() < 0.5 ? -1 : 1) * between(random, 0.7, 1.2),
      Math.floor(between(random, 4, 8)),
    );
    const end = line.at(-1) ?? start;
    const chambers = [{ center: end, radius: between(random, 22, 32) }];
    const branchEnd = branch.at(-1);
    if (branch.length > 3 && branchEnd !== undefined)
      chambers.push({ center: branchEnd, radius: between(random, 17, 25) });
    galleries.push({
      line: smoothPath(line, 4),
      branch: branch.length > 1 ? smoothPath(branch, 4) : [],
      chambers,
    });
  }
  return galleries;
}

/** The pools of sun on the bank. */
const SUN = [
  { center: { x: 420, y: 700 }, radius: 360 },
  { center: { x: 1150, y: 1700 }, radius: 340 },
  { center: { x: 520, y: 2800 }, radius: 380 },
];

/** The far layer: the bed of the brook. Sand and pebbles under the clear water, deeper in its middle. */
function paintBed(random: () => number): Painting {
  const sheet = createSheet(1024, 2048, TILE);
  const { context } = sheet;
  context.fillStyle = toneColor(BED, 0);
  context.fillRect(0, 0, WIDTH, TILE);
  // Pebbles of the bed, most of them near the middle of the brook.
  for (let index = 0; index < 900; index++) {
    const y = random() * TILE;
    const across = between(random, -1, 1) * (halfAt(y) + 16);
    const place = { x: brookAt(y) + across, y };
    const size = between(random, 3, 11) * (1 - 0.4 * Math.abs(across / (halfAt(y) + 16)));
    const tone: Tone = {
      hue: random() < 0.4 ? 205 : 30,
      saturation: between(random, 6, 14),
      lightness: between(random, 26, 40),
    };
    const shape = blob(random, place, size, 0.2, 8, between(random, 0.6, 0.95), random() * FULL);
    for (const shift of wrapShifts(y, size * 2, TILE)) {
      fill(context, hsl(200, 30, 6, 0.35), () => {
        traceBlob(
          context,
          shape.map(({ x, y: at }) => ({ x: x + size * 0.25, y: at + size * 0.3 })),
          shift,
        );
      });
      fill(context, toneColor(tone, 0), () => {
        traceBlob(context, shape, shift);
      });
      fill(context, toneColor(tone, 8, 0.6), () => {
        traceOval(
          context,
          { x: place.x - size * 0.3, y: place.y - size * 0.3 },
          size * 0.45,
          size * 0.3,
          -0.7,
          shift,
        );
      });
    }
  }
  // The water: clear at the sides, deeper and cooler in the middle.
  const water = createSheet(256, 512, TILE);
  fill(water.context, toneColor(WATER, 0, 0.3), () => {
    traceLine(water.context, waterOutline(), 0, true);
  });
  stroke(water.context, toneColor(WATER, -6, 0.32), 60, () => {
    traceLine(water.context, edgeLine(0, 0), 0);
  });
  context.drawImage(soften(water, 3), 0, 0, WIDTH, TILE);
  return { canvas: softGround(sheet, 0.6, toneColor(BED, 0)), tile: TILE };
}

/** Paints a groove: the shade of its wall at the top left, its damp floor, and a lit lip at its bottom right. */
function paintGroove(sheet: Sheet, line: Point[], half: number): void {
  if (line.length < 2) return;
  const { context, tile } = sheet;
  const moved = (by: Point) => line.map(({ x, y }) => ({ x: x + by.x, y: y + by.y }));
  const ys = line.map(({ y }) => y);
  const middle = (Math.min(...ys) + Math.max(...ys)) / 2;
  const reach = (Math.max(...ys) - Math.min(...ys)) / 2 + half * 3;
  for (const shift of wrapShifts(middle, reach, tile)) {
    stroke(context, toneColor(DAMP, -4, 0.35), half * 3.6, () => {
      traceLine(context, line, shift);
    });
    stroke(context, toneColor(DAMP, -6, 0.5), half * 2.6, () => {
      traceLine(context, line, shift);
    });
    stroke(context, hsl(24, 34, 8), half * 2, () => {
      traceLine(context, line, shift);
    });
    stroke(context, toneColor(GALLERY, 0), half * 1.5, () => {
      traceLine(context, moved({ x: half * 0.3, y: half * 0.36 }), shift);
    });
    stroke(context, toneColor(GALLERY, 6, 0.8), half * 0.6, () => {
      traceLine(context, moved({ x: half * 0.55, y: half * 0.62 }), shift);
    });
    stroke(context, toneColor(SAND, 12, 0.45), half * 0.35, () => {
      traceLine(context, moved({ x: half * 1.05, y: half * 1.15 }), shift);
    });
  }
}

/** Paints a chamber of a gallery: a round hollow with its shade at the top left, and what the ants keep in it. */
function paintChamber(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  for (const shift of wrapShifts(center.y, radius * 1.6, tile)) {
    fill(context, toneColor(DAMP, -4, 0.5), () => {
      traceOval(context, center, radius * 1.3, radius * 1.2, 0, shift);
    });
    fill(context, hsl(24, 34, 8), () => {
      traceOval(context, center, radius, radius * 0.9, 0, shift);
    });
    fill(context, toneColor(GALLERY, 2), () => {
      traceOval(
        context,
        { x: center.x + radius * 0.16, y: center.y + radius * 0.18 },
        radius * 0.82,
        radius * 0.72,
        0,
        shift,
      );
    });
    stroke(context, toneColor(SAND, 12, 0.45), radius * 0.12, () => {
      context.arc(center.x + radius * 0.1, center.y + radius * 0.1 + shift, radius * 1.02, 0, 1.6);
    });
  }
  // A few seeds or pupae that the ants did not carry away yet.
  const pupae = random() < 0.45;
  const count = Math.floor(between(random, 2, 7));
  for (let index = 0; index < count; index++) {
    const place = away(
      { x: center.x + radius * 0.15, y: center.y + radius * 0.15 },
      random() * FULL,
      radius * 0.5 * Math.sqrt(random()),
    );
    paintSmall(sheet, random, place, pupae ? paintPupa : paintGrain, -3);
  }
}

/** Cuts the water out of the bank. Then the bank throws its shade on the water, and its wet edge shines. */
function cutBrook(sheet: Sheet): void {
  const { context } = sheet;
  context.globalCompositeOperation = "destination-out";
  fill(context, "#000", () => {
    traceLine(context, waterOutline(), 0, true);
  });
  context.globalCompositeOperation = "source-over";
  context.save();
  context.beginPath();
  traceLine(context, waterOutline(), 0, true);
  context.clip();
  // The light comes from the top left: the left bank throws the longer shade.
  for (let step = 0; step < 10; step++) {
    stroke(context, hsl(200, 40, 4, 0.05), 8 + step * 7, () => {
      traceLine(context, edgeLine(-1, 0), 0);
    });
  }
  for (let step = 0; step < 4; step++) {
    stroke(context, hsl(200, 40, 4, 0.05), 6 + step * 5, () => {
      traceLine(context, edgeLine(1, 0), 0);
    });
  }
  // The wet line where the water touches the bank.
  stroke(context, hsl(196, 16, 62, 0.22), 2.4, () => {
    traceLine(context, edgeLine(1, -4), 0);
    traceLine(context, edgeLine(-1, -5), 0);
  });
  context.restore();
  // The edge of the bank: a dark wet band, and a light dry lip on the right bank, which faces the light.
  stroke(context, toneColor(DAMP, -8, 0.55), 7, () => {
    traceLine(context, edgeLine(1, 3), 0);
    traceLine(context, edgeLine(-1, 3), 0);
  });
  stroke(context, toneColor(SAND, 10, 0.35), 3, () => {
    traceLine(context, edgeLine(1, 9), 0);
  });
}

/** The places of the stones in the water: the bank layer and the bed need them. */
function waterStones(): { center: Point; radius: number }[] {
  const random = cosmeticRandom(PLAN_SEED + 2);
  return Array.from({ length: 9 }, (_, index) => {
    const y = ((index + random()) * TILE) / 9;
    const across = between(random, -0.6, 0.6) * halfAt(y);
    return { center: { x: brookAt(y) + across, y }, radius: between(random, 14, 30) };
  });
}

/** Paints a stone in the water: wet and dark at its foot, with a small wake of light below it (the brook flows down). */
function paintWaterStone(sheet: Sheet, random: () => number, center: Point, radius: number): void {
  const { context, tile } = sheet;
  for (const shift of wrapShifts(center.y, radius * 4, tile)) {
    stroke(context, hsl(192, 18, 66, 0.22), 2, () => {
      for (const side of [-1, 1]) {
        context.moveTo(center.x + side * radius * 0.8, center.y + radius * 0.5 + shift);
        context.quadraticCurveTo(
          center.x + side * radius * 1.3,
          center.y + radius * 2 + shift,
          center.x + side * radius * 1.1,
          center.y + radius * 3.4 + shift,
        );
      }
      context.moveTo(center.x - radius * 0.9, center.y - radius * 0.6 + shift);
      context.quadraticCurveTo(
        center.x,
        center.y - radius * 1.35 + shift,
        center.x + radius * 0.9,
        center.y - radius * 0.6 + shift,
      );
    });
    fill(context, hsl(196, 30, 10, 0.4), () => {
      traceOval(context, center, radius * 1.25, radius * 1.15, 0, shift);
    });
  }
  drawTurned(sheet, random, center, 0, radius * 1.4, (own, dice) => {
    paintStone(own, dice, radius, { hue: 205, saturation: 7, lightness: 38 });
    // The wet foot of the stone, dark in the water.
    fill(own, hsl(196, 24, 14, 0.35), () => {
      traceOval(own, { x: radius * 0.1, y: radius * 0.15 }, radius * 1.02, radius * 0.95, 0, 0);
    });
  });
}

/** Paints the twig that is caught across the brook at a stone, with foam in front of it. */
function paintCaughtTwig(sheet: Sheet, random: () => number): void {
  const y = 1180;
  const center = { x: brookAt(y), y };
  const half = halfAt(y);
  const { context } = sheet;
  stroke(context, hsl(196, 14, 70, 0.28), 3, () => {
    for (let line = 0; line < 3; line++) {
      context.moveTo(center.x - half * 0.8, center.y - 8 - line * 6);
      context.quadraticCurveTo(
        center.x,
        center.y - 18 - line * 7,
        center.x + half * 0.7,
        center.y - 6 - line * 6,
      );
    }
  });
  fill(context, hsl(196, 12, 72, 0.3), () => {
    for (let bit = 0; bit < 18; bit++) {
      const place = {
        x: center.x + between(random, -half * 0.8, half * 0.7),
        y: center.y - between(random, 6, 22),
      };
      traceOval(context, place, between(random, 1.5, 4), between(random, 1, 2.5), 0, 0);
    }
  });
  drawTurned(sheet, random, center, 0.18, half * 1.6, (own, dice) => {
    paintTwig(own, dice, half * 2.4, 9);
  });
}

/**
 * The sand that the high water washed: soft ripples along the water, and a line of small drift (bits of leaves and
 * stems) where the water stood last.
 */
function paintWashedSand(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  for (const side of [-1, 1]) {
    for (let index = 0; index < 120; index++) {
      const y = random() * tile;
      const out = between(random, 14, 110);
      const x = brookAt(y) + side * (halfAt(y) + out);
      const place = { x, y };
      if (inGrass(EDGES, place, tile, 20)) continue;
      const long = between(random, 18, 40);
      const bend = between(random, 3, 7);
      for (const shift of wrapShifts(y, long, tile)) {
        for (const [color, by] of [
          [toneColor(DAMP, -8, 0.4), 1.6],
          [toneColor(SAND, 8, 0.4), -1],
        ] as const) {
          stroke(context, color, 2, () => {
            context.moveTo(x - side * bend + by, y - long / 2 + shift + by);
            context.quadraticCurveTo(
              x + side * bend + by,
              y + shift + by,
              x - side * bend + by,
              y + long / 2 + shift + by,
            );
          });
        }
      }
    }
    // The drift line: small dark bits in a thin wavy band.
    fill(context, hsl(26, 30, 14, 0.6), () => {
      for (let bit = 0; bit < 700; bit++) {
        const y = random() * tile;
        const x =
          brookAt(y) + side * (halfAt(y) + 52 + 8 * Math.sin(y / 37) + between(random, -6, 6));
        if (inGrass(EDGES, { x, y }, tile, 10)) continue;
        traceOval(
          context,
          { x, y },
          between(random, 0.8, 2.6),
          between(random, 0.6, 1.4),
          random() * FULL,
          0,
        );
      }
    });
  }
}

/** Roots that the water laid bare: they reach out of the bank over the water, lit at their top left. */
function paintBankRoots(sheet: Sheet, random: () => number): void {
  const { context, tile } = sheet;
  for (let index = 0; index < 10; index++) {
    const side = index % 2 === 0 ? -1 : 1;
    const y = ((index + random()) * tile) / 10;
    const from = { x: brookAt(y) + side * (halfAt(y) + 30), y };
    const angle = (side < 0 ? 0 : Math.PI) + between(random, -0.5, 0.5);
    const points = smoothPath(
      [
        from,
        away(from, angle + between(random, -0.3, 0.3), between(random, 24, 40)),
        away(from, angle + between(random, -0.4, 0.4), between(random, 44, 70)),
      ],
      8,
    );
    const wide = between(random, 3, 6);
    for (const shift of wrapShifts(y, 90, tile)) {
      for (const [color, grow, by] of [
        [hsl(200, 30, 5, 0.35), 1.5, wide * 0.8],
        [hsl(26, 22, 22), 1, 0],
        [hsl(30, 20, 36, 0.6), 0.4, -wide * 0.2],
      ] as const) {
        stroke(context, color, wide * grow, () => {
          traceLine(
            context,
            points.map((point) => ({ x: point.x + by, y: point.y + by })),
            shift,
          );
        });
      }
    }
  }
}

/** The middle layer: the bank of the nest with its galleries, cut out where the brook flows. */
function paintBank(random: () => number): Painting {
  const sheet = thingsSheet();
  const { context } = sheet;
  const sand = sandSheet(
    random,
    SAND,
    [
      { tones: SAND_TONES, count: 110, sizes: [70, 220], alpha: 0.45 },
      { tones: [DAMP], count: 26, sizes: [80, 170], alpha: 0.35 },
    ],
    { tones: GRAIN_TONES, count: 14000, alpha: 0.32 },
  );
  context.drawImage(sand.canvas, 0, 0, WIDTH, TILE);
  // The damp sand along the water: soft and dark.
  const damp = createSheet(256, 512, TILE);
  for (const side of [-1, 1]) {
    stroke(damp.context, toneColor(DAMP, -4, 0.65), 90, () => {
      traceLine(damp.context, edgeLine(side, 18), 0);
    });
  }
  context.drawImage(soften(damp, 5), 0, 0, WIDTH, TILE);
  // The sun on the bank.
  const sun = createSheet(256, 512, TILE);
  for (const { center, radius } of SUN) {
    fill(sun.context, hsl(44, 40, 72, 0.12), () => {
      traceOval(sun.context, center, radius, radius * 0.8, 0.5, 0);
    });
  }
  context.globalCompositeOperation = "overlay";
  context.drawImage(soften(sun, 8), 0, 0, WIDTH, TILE);
  context.globalCompositeOperation = "source-over";
  paintGrassEdges(sheet, random, EDGES);
  const galleries = galleriesOf();
  for (const { line, branch } of galleries) {
    paintGroove(sheet, branch, GROOVE * 0.8);
    paintGroove(sheet, line, GROOVE);
  }
  for (const { chambers } of galleries) {
    for (const { center, radius } of chambers) paintChamber(sheet, random, center, radius);
  }
  const free = (reach: number) => (place: Point) =>
    fromWater(place) > reach &&
    !inGrass(EDGES, place, TILE, reach * 0.5) &&
    galleries.every(({ line, branch, chambers }) =>
      [...line, ...branch, ...chambers.map(({ center }) => center)].every(
        (point) => tileDistance(point, place, TILE) > reach + 34,
      ),
    );
  scatter(sheet, random, {
    ...{ count: 14, apart: 240, reach: 60, turned: false },
    where: (own) => onSand(own, EDGES, 60),
    free: free(40),
    paint: (own, dice) => {
      paintStone(own, dice, between(dice, 14, 38));
    },
  });
  scatter(sheet, random, {
    ...{ count: 70, apart: 44, reach: 14, turned: false },
    where: (own) => onSand(own, EDGES, 30),
    free: free(8),
    paint: (own, dice) => {
      paintStone(own, dice, between(dice, 4, 9));
    },
  });
  scatter(sheet, random, {
    ...{ count: 24, apart: 140, reach: 46, turned: false },
    where: (own) => onSand(own, EDGES, 40),
    free: free(30),
    paint: (own, dice) => {
      paintGrassTuft(own, dice, TUFT, between(dice, 0.3, 1));
    },
  });
  scatter(sheet, random, {
    ...{ count: 7, apart: 420, reach: 80, turned: true },
    where: (own) => onSand(own, EDGES, 80),
    free: free(50),
    paint: (own, dice) => {
      paintTwig(own, dice, between(dice, 70, 130), between(dice, 4, 6));
    },
  });
  scatter(sheet, random, {
    ...{ count: 10, apart: 300, reach: 50, turned: true },
    where: (own) => onSand(own, EDGES, 50),
    free: free(30),
    paint: (own, dice) => {
      paintDryLeaf(own, dice, between(dice, 38, 60));
    },
  });
  paintWashedSand(sheet, random);
  cutBrook(sheet);
  paintBankRoots(sheet, random);
  for (const { center, radius } of waterStones()) paintWaterStone(sheet, random, center, radius);
  paintCaughtTwig(sheet, random);
  return { canvas: sheet.canvas, tile: TILE };
}

/** The ants: in the galleries, from their chambers to the brook and back, and along the bank between two of them. */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const trails: Trail[] = [];
  for (const { line, branch } of galleriesOf()) {
    trails.push(
      trailAlong(line.toReversed(), {
        ...NEST_ANTS,
        gap: 6,
        load: "grain",
        carried: "out",
        speed: between(random, 12, 17),
      }),
    );
    if (branch.length > 8)
      trails.push(trailAlong(branch.toReversed(), { ...NEST_ANTS, gap: 5, carriers: 0.2 }));
  }
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** Darters that patrol over the brook and the puddle. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  return {
    ...{ speed: NEST_FORM_SPEED, tile: TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: pondDragonflies(
      random,
      [600, POOL.y, 2900].map((y) => ({
        home: { x: brookAt(y), y },
        reach: { x: 160, y: 200 },
        stops: 7,
      })),
    ),
  };
}

/** The cool, clear light at the water. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#f4fbff", strength: 2.15, from: [-0.6, 0.8, 1] }],
  around: { color: "#f2f6fb", strength: 0.88 },
};

/** The form "brookside": the brook that laid the galleries of the nest bare. */
export const BROOKSIDE_ART: SceneArt = {
  ground: { paint: paintBed, speed: NEST_FORM_SPEED },
  plants: { paint: paintBank, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) => paintNearGrass(random, { groups: 10, hue: [84, 104], lengths: [220, 380] }),
  blur: (random) => paintBlurLeaves(random, hsl(110, 30, 8, 0.5)),
  haze: new Color(0.03, 0.045, 0.04),
  lights: LIGHTS,
  dust: DAY_DUST,
  water: {
    ground: { x: 2, y: 1.5, length: 220, seconds: 3.8 },
    films: [
      {
        // The net of light of the small waves, pulled long by the stream that flows down.
        ...{ pattern: netPattern, join: "least", size: { x: 360, y: 820 } },
        ...{
          drifts: [
            { x: 4, y: -46 },
            { x: -5, y: -62 },
          ],
          flow: 1,
        },
        ...{ color: "#a8cdc4", strength: 0.26, from: 0.06, to: 0.8 },
        ...{ mode: "light", over: "ground" },
      },
      {
        // Faint streaks of the current.
        ...{ pattern: streakPattern, join: "both", size: { x: 260, y: 900 } },
        ...{
          drifts: [
            { x: 2, y: -70 },
            { x: -3, y: -90 },
          ],
          flow: 1,
        },
        ...{ color: "#8fb7b0", strength: 0.12, from: 0.2, to: 0.9 },
        ...{ mode: "light", over: "ground" },
      },
    ],
  },
};

import { Color } from "three";
import { paintFungus, paintHeap } from "./antnest-painter.ts";
import { root } from "./antnest-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { gnatColumn, type Fliers } from "./fliers.ts";
import { paintCap, type CapLook } from "./forest-caps.ts";
import { cutPiece, waveAt, type Wave } from "./forest-form-shapes.ts";
import { castShade, paintPools, paintWood, scatter, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
  paintBlurLeaves,
  paintNestHole,
  soften,
  softGround,
  stroke,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  clearOf,
  hsl,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Spot,
  type Tone,
} from "./paint-shapes.ts";
import { paintMossCushion } from "./plant-brushes.ts";
import {
  grassFoot,
  NEST_ANTS,
  NEST_FORM_SPEED,
  NEST_TILE,
  paintGrassEdges,
  paintNearGrass,
  paintStone,
  sandSheet,
  SHADE,
  type GrassEdge,
} from "./nest-form-kit.ts";
import { smoothPath, trailAlong, workersOn, type Trail, type Workers } from "./workers.ts";
import type { SceneArt } from "./scene-art.ts";

/**
 * The painter of the form "hollow" of the ant nest: the dark hollow of the painted map of chapter 1, where the roof of a
 * large chamber of the nest fell in. The field is inside the hollow. Its steep, crumbly walls stand at the left and at
 * the right, with roots that hang out of them and the grass of the surface that hangs over their rims. The left rim
 * throws its shade into the hollow; the right wall gets the light. On the damp floor, the leafcutter ants keep their
 * gardens of fungus: gray, spongy mounds with cut pieces of green leaves around them. Small pale mushrooms grow in
 * groups, moss grows at the foot of the walls, roots run across the floor, and heaps of the fallen roof lie around.
 */

const TILE = NEST_TILE;

/** The damp loam of the floor: darker and cooler than the sand in the sun. */
const LOAM: Tone = { hue: 34, saturation: 18, lightness: 27 };
const LOAM_TONES: Tone[] = [
  { hue: 30, saturation: 20, lightness: 22 },
  { hue: 36, saturation: 16, lightness: 30 },
  { hue: 58, saturation: 14, lightness: 25 },
  { hue: 26, saturation: 18, lightness: 19 },
  { hue: 40, saturation: 12, lightness: 28 },
];
const GRAINS: Tone[] = [
  { hue: 28, saturation: 20, lightness: 15 },
  { hue: 32, saturation: 18, lightness: 21 },
  { hue: 36, saturation: 18, lightness: 27 },
  { hue: 40, saturation: 16, lightness: 32 },
];
/** The cut walls: layers of sand and loam. */
const WALL: Tone = { hue: 32, saturation: 20, lightness: 30 };
/** The crumbs at the holes in the foot of the walls. */
const CRUMB: Tone = { hue: 32, saturation: 22, lightness: 34 };
/** Roots: gray brown. */
const ROOT: Tone = { hue: 26, saturation: 20, lightness: 26 };
/** The cut pieces of the leaves: dull greens, some already yellow brown. */
const PIECES: Tone[] = [
  { hue: 96, saturation: 30, lightness: 28 },
  { hue: 108, saturation: 28, lightness: 24 },
  { hue: 84, saturation: 30, lightness: 30 },
  { hue: 64, saturation: 26, lightness: 30 },
];
/** The lost pieces on the floor: older, dry, yellow brown, so that they never look like the leaves that enemies throw. */
const DRY_PIECES: Tone[] = [
  { hue: 52, saturation: 24, lightness: 26 },
  { hue: 40, saturation: 24, lightness: 24 },
  { hue: 66, saturation: 20, lightness: 24 },
];
/** The moss of the damp foot of the walls. */
const MOSS: Tone[] = [
  { hue: 92, saturation: 30, lightness: 22 },
  { hue: 104, saturation: 28, lightness: 18 },
  { hue: 80, saturation: 26, lightness: 25 },
];
/** The small mushrooms: dull gray white, cool, never cream as the seeds of Seven. */
const CAPS: CapLook[] = [
  {
    cap: { hue: 40, saturation: 8, lightness: 56 },
    middle: { hue: 34, saturation: 12, lightness: 44 },
    rim: { hue: 44, saturation: 6, lightness: 62 },
    skin: "stripes",
  },
  {
    cap: { hue: 30, saturation: 10, lightness: 48 },
    middle: { hue: 26, saturation: 14, lightness: 36 },
    rim: { hue: 34, saturation: 8, lightness: 56 },
    skin: "smooth",
  },
];

const PLAN_SEED = 8401;
const LIFE_SEED = 8411;

/** The rims of the hollow: the grass of the surface ends there, and the wall falls down to the floor. */
const RIMS: GrassEdge[] = [
  {
    right: false,
    reach: 120,
    waves: [
      { turns: 2, reach: 38, phase: 0.8 },
      { turns: 5, reach: 14, phase: 2.4 },
    ],
  },
  {
    right: true,
    reach: 110,
    waves: [
      { turns: 3, reach: 34, phase: 2.2 },
      { turns: 7, reach: 12, phase: 0.6 },
    ],
  },
];

/** How deep the wall falls from its rim to the floor, seen from above: wider where the wall is less steep. */
const DEPTH_WAVES: Wave[] = [
  { turns: 2, reach: 40, phase: 1.3 },
  { turns: 4, reach: 22, phase: 0.2 },
];

/** The x of the foot of the wall of one side at a height: the floor starts there. */
function footAt(rim: GrassEdge, y: number): number {
  const top = grassFoot(rim, y, TILE);
  const depth = 150 + waveAt(y + (rim.right ? 900 : 0), TILE, DEPTH_WAVES);
  return rim.right ? top - depth : top + depth;
}

/** True if a place is on the floor of the hollow, `margin` away from the foot of both walls. */
function onFloor(place: Point, margin: number): boolean {
  const [left, right] = RIMS;
  if (left === undefined || right === undefined) return false;
  return place.x > footAt(left, place.y) + margin && place.x < footAt(right, place.y) - margin;
}

/** A random place on the floor, near the foot of a wall: `band` wide at most. */
function nearWall(random: () => number, band: number): Point {
  const rim = RIMS[random() < 0.5 ? 0 : 1] ?? RIMS[0];
  const y = random() * TILE;
  if (rim === undefined) return { x: WIDTH / 2, y };
  const foot = footAt(rim, y);
  const into = 18 + band * random() ** 1.4;
  return { x: rim.right ? foot - into : foot + into, y };
}

/** A random place anywhere on the floor. */
function anyFloor(random: () => number, margin: number): Point {
  for (let tries = 0; tries < 30; tries++) {
    const place = { x: between(random, 0, WIDTH), y: random() * TILE };
    if (onFloor(place, margin)) return place;
  }
  return { x: WIDTH / 2, y: random() * TILE };
}

/** The gardens of fungus: most of them near the walls, some in the open. The things and the ants share them. */
function gardensOf(): Spot[] {
  const random = cosmeticRandom(PLAN_SEED);
  const gardens: Spot[] = [];
  for (let tries = 0; tries < 400 && gardens.length < 8; tries++) {
    const center = gardens.length % 3 === 2 ? anyFloor(random, 260) : nearWall(random, 170);
    const radius = between(random, 46, 84);
    if (onFloor(center, radius + 10) && clearOf(center, radius + 320, gardens, TILE)) {
      gardens.push({ center, radius });
    }
  }
  return gardens;
}

/** The holes of the tunnels in the foot of the walls: the leafcutter ants bring the leaves in through them. */
function holesOf(): Point[] {
  const random = cosmeticRandom(PLAN_SEED + 1);
  return Array.from({ length: 7 }, (_, index) => {
    const rim = RIMS[index % 2] ?? RIMS[0];
    const y = ((index + between(random, 0.2, 0.8)) * TILE) / 7;
    if (rim === undefined) return { x: WIDTH / 2, y };
    const foot = footAt(rim, y);
    return { x: rim.right ? foot - 14 : foot + 14, y };
  });
}

/** The trails of the ants: from each hole to the nearest garden of fungus. */
function pathsOf(): Point[][] {
  const random = cosmeticRandom(PLAN_SEED + 2);
  const gardens = gardensOf();
  return holesOf().flatMap((hole) => {
    const near = gardens
      .map((garden) => ({
        garden,
        far: Math.hypot(garden.center.x - hole.x, garden.center.y - hole.y),
      }))
      .sort((one, two) => one.far - two.far)[0];
    if (near === undefined || near.far > 1100) return [];
    const { center, radius } = near.garden;
    const angle = Math.atan2(hole.y - center.y, hole.x - center.x);
    const end = away(center, angle, radius * 0.9);
    const bend = {
      x: (hole.x + end.x) / 2 + between(random, -70, 70),
      y: (hole.y + end.y) / 2 + between(random, -60, 60),
    };
    return [smoothPath([hole, bend, end], 16)];
  });
}

/** Paints the wall of one side: its face from the rim down to the foot, with layers, lumps and a crumbly foot. */
function paintWall(sheet: Sheet, random: () => number, rim: GrassEdge): void {
  const { context } = sheet;
  const step = 16;
  const ys = Array.from(
    { length: Math.ceil((TILE + 160) / step) + 1 },
    (_, index) => -80 + index * step,
  );
  const line = (part: number) =>
    ys.map((y) => {
      const top = grassFoot(rim, y, TILE);
      return { x: top + (footAt(rim, y) - top) * part, y };
    });
  const edge = rim.right ? WIDTH + 40 : -40;
  const face = [...line(1), { x: edge, y: TILE + 80 }, { x: edge, y: -80 }];
  // The left wall faces away from the light: it is in the shade. The right wall faces the light.
  const lift = rim.right ? 2 : -2;
  fill(context, toneColor(WALL, lift), () => {
    traceLine(context, face, 0, true);
  });
  // The layers of sand and loam in the wall: bands along it, some lighter, some darker.
  for (let band = 0; band < 9; band++) {
    const part = (band + between(random, 0.2, 0.8)) / 9;
    const light = band % 3 === 0 ? 7 : band % 3 === 1 ? -6 : 2;
    const wobble = ys.map((y) => ({ y, by: between(random, -3, 3) }));
    stroke(context, toneColor(WALL, lift + light, 0.4), between(random, 5, 12), () => {
      traceLine(
        context,
        line(part).map((point, index) => ({ x: point.x + (wobble[index]?.by ?? 0), y: point.y })),
        0,
      );
    });
  }
  // The runnels that the rain cut down the face, from the rim to the foot: dark grooves and light ribs between them.
  const runnels: Point[][] = [];
  for (let y = 0; y < TILE; y += between(random, 6, 18)) {
    const top = grassFoot(rim, y, TILE);
    const foot = footAt(rim, y);
    const start = between(random, 0.02, 0.3);
    const end = between(random, start + 0.25, 1);
    const lean = between(random, -14, 14);
    runnels.push(
      Array.from({ length: 6 }, (_, step) => {
        const part = start + (end - start) * (step / 5);
        return { x: top + (foot - top) * part, y: y + lean * part + between(random, -4, 4) };
      }),
    );
  }
  for (const [by, light, alpha, width] of [
    [0, -12, 0.38, 3],
    [4, 8, 0.26, 2.4],
  ] as const) {
    for (let from = 0; from < runnels.length; from += 120) {
      stroke(context, toneColor(WALL, lift + light, alpha), width, () => {
        for (const points of runnels.slice(from, from + 120)) {
          const moved = points.map(({ x, y }) => ({ x, y: y + by }));
          for (const shift of wrapShifts(moved[0]?.y ?? 0, 40, TILE))
            traceLine(context, moved, shift);
        }
      });
    }
  }
  // The crumbly lip of the rim, where the grass roots hold the earth: lit at the top, a dark groove under it.
  stroke(context, toneColor(WALL, lift - 16, 0.6), 7, () => {
    traceLine(context, line(0.1), 0);
  });
  stroke(context, toneColor(WALL, lift + 16, 0.7), 5, () => {
    traceLine(context, line(0.03), 0);
  });
  // The dark foot, where the face meets the floor.
  stroke(context, hsl(30, 30, 7, 0.55), 6, () => {
    traceLine(context, line(1), 0);
  });
  // Lumps of earth in the face: each with its light at the top left and its shade at the bottom right.
  for (let from = 0; from < 1400; from += 280) {
    const lumps = Array.from({ length: 280 }, () => {
      const y = random() * TILE;
      const top = grassFoot(rim, y, TILE);
      const x = top + (footAt(rim, y) - top) * between(random, 0.05, 0.95);
      return { x, y, size: between(random, 2.5, 7) };
    });
    fill(context, toneColor(WALL, lift - 12, 0.5), () => {
      for (const { x, y, size } of lumps) {
        for (const shift of wrapShifts(y, 10, TILE)) {
          traceOval(context, { x: x + size * 0.4, y: y + size * 0.5 }, size, size * 0.8, 0, shift);
        }
      }
    });
    fill(context, toneColor(WALL, lift + 9, 0.55), () => {
      for (const { x, y, size } of lumps) {
        for (const shift of wrapShifts(y, 10, TILE)) {
          traceOval(
            context,
            { x: x - size * 0.3, y: y - size * 0.35 },
            size * 0.6,
            size * 0.45,
            0,
            shift,
          );
        }
      }
    });
  }
}

/** The far layer: the damp floor, the two walls, the grass on their rims, and the shade of the left rim. */
function paintFloor(random: () => number): Painting {
  const sheet = sandSheet(
    random,
    LOAM,
    [
      { tones: LOAM_TONES, count: 120, sizes: [70, 230], alpha: 0.45 },
      {
        tones: [{ hue: 70, saturation: 16, lightness: 24 }],
        count: 26,
        sizes: [60, 140],
        alpha: 0.35,
        where: (own) => nearWall(own, 160),
      },
    ],
    { tones: GRAINS, count: 15000, alpha: 0.3 },
  );
  for (const rim of RIMS) paintWall(sheet, random, rim);
  // The shade of the rims on the floor: wide at the left (the light comes from the top left), a thin dark foot at the
  // right.
  const shade = createSheet(256, 512, TILE);
  const [left, right] = RIMS;
  if (left !== undefined && right !== undefined) {
    const step = 20;
    const ys = Array.from(
      { length: Math.ceil((TILE + 160) / step) + 1 },
      (_, index) => -80 + index * step,
    );
    // Not too dark: the runnels and the lumps of the left wall must show in its shade (at 0.5, until 76.3, the wall was
    // only a dark band).
    fill(shade.context, hsl(150, 30, 3, 0.32), () => {
      traceLine(
        shade.context,
        [
          ...ys.map((y) => ({ x: footAt(left, y) + 90 + waveAt(y, TILE, DEPTH_WAVES) * 0.8, y })),
          ...[...ys].reverse().map((y) => ({ x: grassFoot(left, y, TILE) + 10, y })),
        ],
        0,
        true,
      );
    });
    fill(shade.context, hsl(150, 30, 3, 0.3), () => {
      traceLine(
        shade.context,
        [
          ...ys.map((y) => ({ x: footAt(right, y) - 22, y })),
          ...[...ys].reverse().map((y) => ({ x: footAt(right, y) + 30, y })),
        ],
        0,
        true,
      );
    });
  }
  sheet.context.drawImage(soften(shade, 3), 0, 0, WIDTH, TILE);
  paintGrassEdges(sheet, random, RIMS);
  // Pale cool light falls in through the open roof, on the middle of the floor.
  paintPools(sheet, random, {
    color: (alpha) => hsl(120, 18, 66, alpha),
    strength: 0.26,
    pools: [
      { center: { x: 900, y: 500 }, radius: 360 },
      { center: { x: 760, y: 1700 }, radius: 330 },
      { center: { x: 940, y: 2700 }, radius: 380 },
    ],
    mode: "overlay",
  });
  return { canvas: softGround(sheet, 0.7, toneColor(LOAM, 0)), tile: TILE };
}

/** Paints a cut piece of a leaf at (0, 0): a half moon with veins, lit at its top left. */
function paintPiece(
  context: CanvasRenderingContext2D,
  random: () => number,
  size: number,
  tones: Tone[] = PIECES,
): void {
  const outline = cutPiece(random, size);
  const tone = pick(random, tones, LOAM);
  const lift = between(random, -3, 2);
  fill(context, hsl(150, 30, 3, 0.35), () => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x + size * 0.12, y: y + size * 0.16 })),
      0,
      true,
    );
  });
  fill(
    context,
    glow(context, { x: -size * 0.3, y: -size * 0.4 }, 0, size * 1.7, [
      toneColor(tone, lift + 7),
      toneColor(tone, lift),
      toneColor(tone, lift - 8),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  stroke(context, toneColor(tone, lift + 12, 0.55), Math.max(size * 0.06, 0.8), () => {
    const lean = between(random, -0.3, 0.3) * size;
    context.moveTo(0, size * 0.12);
    context.lineTo(lean, -size * 0.45);
    for (const side of [-1, 1]) {
      context.moveTo(lean * 0.4, -size * 0.1);
      context.lineTo(side * size * 0.55, -size * 0.3);
    }
  });
}

/** A group of small mushrooms around (0, 0): some caps of one kind, the larger ones in the middle. */
function paintMushrooms(context: CanvasRenderingContext2D, random: () => number): void {
  const look = CAPS[random() < 0.6 ? 0 : 1] ?? CAPS[0];
  if (look === undefined) return;
  const count = 3 + Math.floor(random() * 6);
  const caps = Array.from({ length: count }, () => {
    const at = away({ x: 0, y: 0 }, random() * FULL, 26 * random() ** 0.8);
    return { at, radius: between(random, 4.5, 10) * (1 - Math.hypot(at.x, at.y) / 60) };
  }).sort((one, two) => one.at.y - two.at.y);
  for (const { at, radius } of caps) {
    context.save();
    context.translate(at.x, at.y);
    paintCap(context, random, look, radius, radius * 0.8);
    context.restore();
  }
}

/** The middle layer: the gardens of fungus and their leaves, mushrooms, moss, roots, heaps of the fallen roof. */
function paintThings(random: () => number): Painting {
  const sheet = thingsSheet();
  const gardens = gardensOf();
  const holes = holesOf();
  const keep: Spot[] = [
    ...gardens.map(({ center, radius }) => ({ center, radius: radius * 1.3 })),
    ...holes.map((center) => ({ center, radius: 40 })),
  ];
  const free = (reach: number) => (place: Point) =>
    onFloor(place, reach) && clearOf(place, reach, keep, TILE);
  // The roots that hang out of the walls: from the rim down over the face, some on over the floor.
  for (const rim of RIMS) {
    for (let index = 0; index < 9; index++) {
      const y = ((index + random()) * TILE) / 9;
      const top = grassFoot(rim, y, TILE);
      const start = { x: top + (rim.right ? 6 : -6), y };
      const angle = (rim.right ? Math.PI : 0) + between(random, -0.45, 0.45);
      const length = between(random, 150, 320);
      const one = root(random, start, angle, length, between(random, 5, 10), 10);
      for (const shift of wrapShifts(y, length, TILE)) {
        sheet.context.save();
        sheet.context.translate(0, shift);
        paintWood(sheet.context, random, one, ROOT, 2);
        sheet.context.restore();
      }
    }
  }
  // Long roots across the floor, half in the loam.
  for (let index = 0; index < 4; index++) {
    const rim = RIMS[index % 2] ?? RIMS[0];
    if (rim === undefined) continue;
    const y = ((index + between(random, 0.2, 0.8)) * TILE) / 4;
    const start = { x: footAt(rim, y), y };
    const angle = (rim.right ? Math.PI : 0) + between(random, -0.3, 0.3);
    const one = root(random, start, angle, between(random, 360, 640), between(random, 14, 22), 16);
    for (const shift of wrapShifts(y, 680, TILE)) {
      sheet.context.save();
      sheet.context.translate(0, shift);
      paintWood(sheet.context, random, one, ROOT, 3);
      sheet.context.restore();
    }
  }
  for (const hole of holes) {
    drawTurned(sheet, random, hole, 0, 50, (context, own) => {
      paintNestHole(context, own, between(own, 20, 28), CRUMB);
    });
  }
  // Heaps of the fallen roof, grown over with moss.
  scatter(sheet, random, {
    ...{ count: 5, apart: 500, reach: 80, turned: false },
    where: (own) => anyFloor(own, 120),
    free: free(70),
    paint: () => undefined,
  }).forEach((place) => {
    paintHeap(sheet, random, place, between(random, 34, 56));
    drawTurned(sheet, random, away(place, -0.9, 20), 0, 40, (context, own) => {
      paintMossCushion(context, own, between(own, 12, 20), 0.3, MOSS);
    });
  });
  // The crumbs that fell down the walls: a band of small clods along the foot.
  scatter(sheet, random, {
    ...{ count: 150, apart: 26, reach: 12, turned: false },
    where: (own) => nearWall(own, 26),
    free: (place) => clearOf(place, 10, keep, TILE),
    paint: (context, own) => {
      paintStone(context, own, between(own, 3, 8), { hue: 32, saturation: 22, lightness: 30 });
    },
  });
  // Fresh clods of the roof that fell down: lighter, broken into some pieces.
  scatter(sheet, random, {
    ...{ count: 12, apart: 300, reach: 40, turned: false },
    where: (own) => anyFloor(own, 100),
    free: free(36),
    paint: (context, own) => {
      const size = between(own, 12, 20);
      for (let bit = 0; bit < 5; bit++) {
        const place = away(
          { x: 0, y: 0 },
          own() * FULL,
          bit === 0 ? 0 : size * between(own, 1, 1.8),
        );
        context.save();
        context.translate(place.x, place.y);
        paintStone(context, own, bit === 0 ? size : size * between(own, 0.25, 0.45), WALL);
        context.restore();
      }
    },
  });
  // Cut pieces of leaves that the ants lost on the floor.
  scatter(sheet, random, {
    ...{ count: 26, apart: 110, reach: 18, turned: true },
    where: (own) => anyFloor(own, 30),
    free: free(16),
    paint: (context, own) => {
      paintPiece(context, own, between(own, 8, 14), DRY_PIECES);
    },
  });
  scatter(sheet, random, {
    ...{ count: 14, apart: 220, reach: 50, turned: false },
    where: (own) => anyFloor(own, 60),
    free: free(40),
    paint: (context, own) => {
      paintStone(context, own, between(own, 10, 30), { hue: 30, saturation: 12, lightness: 36 });
    },
  });
  scatter(sheet, random, {
    ...{ count: 30, apart: 110, reach: 50, turned: true },
    where: (own) => nearWall(own, 90),
    free: free(20),
    paint: (context, own) => {
      paintMossCushion(context, own, between(own, 14, 34), 0.3, MOSS);
    },
  });
  // The gardens of fungus, with the cut leaves at their edge that the ants bring in.
  for (const { center, radius } of gardens) {
    for (let piece = 0; piece < 16; piece++) {
      const place = away(center, random() * FULL, radius * between(random, 0.8, 1.35));
      drawTurned(sheet, random, place, random() * FULL, 30, (context, own) => {
        paintPiece(context, own, between(own, 9, 16));
      });
    }
    paintFungus(sheet, random, center, radius, between(random, 0.7, 0.9));
    // Some fresh pieces on top of the garden.
    for (let piece = 0; piece < 5; piece++) {
      const place = away(center, random() * FULL, radius * 0.5 * random());
      drawTurned(sheet, random, place, random() * FULL, 24, (context, own) => {
        paintPiece(context, own, between(own, 8, 12));
      });
    }
  }
  // Lost pieces along the trails.
  for (const path of pathsOf()) {
    for (let piece = 0; piece < 4; piece++) {
      const on = path[Math.floor(random() * path.length)];
      if (on === undefined) continue;
      const place = { x: on.x + between(random, -16, 16), y: on.y + between(random, -16, 16) };
      drawTurned(sheet, random, place, random() * FULL, 24, (context, own) => {
        paintPiece(context, own, between(own, 8, 13));
      });
    }
  }
  scatter(sheet, random, {
    ...{ count: 16, apart: 200, reach: 60, turned: false },
    where: (own) => (own() < 0.7 ? nearWall(own, 220) : anyFloor(own, 80)),
    free: free(36),
    paint: paintMushrooms,
  });
  castShade(sheet, SHADE, { x: 4, y: 5 }, 0.55, 1.2);
  return { canvas: sheet.canvas, tile: TILE };
}

/** The leafcutter ants: from the holes in the walls to the gardens, with pieces of leaves. */
function workersOf(): Workers {
  const random = cosmeticRandom(LIFE_SEED);
  const trails: Trail[] = pathsOf().map((path) =>
    trailAlong(path, {
      ...NEST_ANTS,
      speed: between(random, 11, 15),
      load: "leaf",
      carried: "out",
      carriers: 0.6,
      spacing: { least: 9, most: 20 },
    }),
  );
  return workersOn(TILE, trails, LIFE_SEED + 1);
}

/** Fungus gnats dance over some gardens and mushrooms. */
function fliersOf(): Fliers {
  const random = cosmeticRandom(LIFE_SEED + 2);
  const gardens = gardensOf().filter((_, index) => index % 2 === 0);
  return {
    ...{ speed: NEST_FORM_SPEED, tile: TILE, light: { kind: "sun" }, lift: 0.12 },
    fliers: gardens.flatMap(({ center }) =>
      gnatColumn(random, { x: center.x, y: center.y - 20 }, 12),
    ),
  };
}

/** Hanging roots in the near layer: thin, dark, out of focus, from the top of the edges. */
function hangingRoots(sheet: Sheet, random: () => number): void {
  for (let index = 0; index < 14; index++) {
    const right = index % 2 === 1;
    const start = { x: right ? WIDTH + 20 : -20, y: ((index + random()) * sheet.tile) / 14 };
    const points = [start];
    let heading = (right ? Math.PI : 0) + between(random, -0.6, 0.6);
    for (let step = 0; step < 8; step++) {
      heading += between(random, -0.3, 0.3);
      points.push(away(points[points.length - 1] ?? start, heading, between(random, 18, 30)));
    }
    stroke(sheet.context, hsl(26, 24, 8), between(random, 4, 8), () => {
      for (const shift of wrapShifts(start.y, 260, sheet.tile))
        traceLine(sheet.context, points, shift);
    });
  }
}

/** The cool shade of the hollow: the light from the open roof, weaker than the sun outside. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#eef4ee", strength: 1.9, from: [-0.6, 0.8, 1] }],
  around: { color: "#e6ece8", strength: 0.85 },
};

/** The form "hollow": the fallen-in chamber of the fungus gardens. */
export const HOLLOW_ART: SceneArt = {
  ground: { paint: paintFloor, speed: NEST_FORM_SPEED },
  plants: { paint: paintThings, speed: NEST_FORM_SPEED },
  workers: workersOf,
  fliers: fliersOf,
  near: (random) =>
    paintNearGrass(random, { groups: 12, hue: [80, 104], lengths: [180, 340] }, (sheet) => {
      hangingRoots(sheet, random);
    }),
  blur: (random) => paintBlurLeaves(random, hsl(110, 30, 6, 0.55)),
  haze: new Color(0.025, 0.035, 0.028),
  lights: LIGHTS,
  dust: 0.1,
};

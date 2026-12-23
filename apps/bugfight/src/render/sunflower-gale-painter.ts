import { Color } from "three";
import { floorSheet, FORM_TILE, paintStrokes, thingsSheet } from "./forest-kit.ts";
import { lightOver, type Context, type Random } from "./greenhouse-form-kit.ts";
import { strapLeaf } from "./greenhouse-form-shapes.ts";
import type { SceneLights } from "./lights.ts";
import { paintStone } from "./nest-form-kit.ts";
import {
  createSheet,
  drawTurned,
  fill,
  soften,
  softGround,
  stroke,
  traceBlade,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import type { SceneArt, SceneWater } from "./scene-art.ts";
import {
  BLOOM,
  FIELD_FORM_SPEED,
  facing,
  finishThings,
  headIn,
  headShade,
  paintFieldAir,
  paintHead,
  putStamp,
  shade,
  shifted,
  stampFor,
  sunOf,
  type HeadAir,
  type ToLight,
} from "./sunflower-form-kit.ts";
import { leanAt, pressedAt } from "./sunflower-form-shapes.ts";
import { cloudPattern, streakPattern } from "./water-patterns.ts";
import { waveAt, type Wave } from "./forest-form-shapes.ts";

/**
 * The painter of the form "gale" of the sunflower field: the open slope in the storm. Ripe wheat lies in the wind in pale
 * waves, with strips of grass and small bent sunflowers between. Straw, petals and dust fly over it.
 *
 * The levels of this form play from the side: the camera turns by a quarter, and what goes down in this painting goes from
 * the right to the left on the screen. Thus three things differ from all other forms:
 * - The wind blows down the tile: on the screen, it blows from the right, against Seven.
 * - The light comes from the BOTTOM left of the tile (`SIDE_LIGHT`): after the turn, this is the top left of the screen.
 * - The screen shows a part of 900 by 1600 units, the middle of the tile. Thus the whole width is painted equally rich, and
 *   no thing that matters stands only at the edges.
 */

/** The direction to the light in the tile. A quarter turn makes it the top left of the screen. */
export const SIDE_LIGHT: ToLight = { x: -0.8, y: 0.6 };
const WIND: HeadAir = { light: SIDE_LIGHT, wind: { angle: Math.PI / 2, force: 0.75 } };

/** The wheat, from its dark foot to the pale side of the flat stalks. A gray straw: the pollen is golden. */
const WHEAT: Tone[] = [
  { hue: 32, saturation: 32, lightness: 15 },
  { hue: 36, saturation: 33, lightness: 21 },
  { hue: 38, saturation: 34, lightness: 27 },
  { hue: 40, saturation: 34, lightness: 32 },
  { hue: 42, saturation: 33, lightness: 37 },
  { hue: 44, saturation: 29, lightness: 43 },
];
const FLOOR: Tone = { hue: 37, saturation: 30, lightness: 24 };
/** The strips of wild grass between the wheat: a gray green. */
const GRASS: Tone[] = [
  { hue: 104, saturation: 22, lightness: 14 },
  { hue: 96, saturation: 22, lightness: 21 },
  { hue: 86, saturation: 22, lightness: 29 },
  { hue: 76, saturation: 20, lightness: 36 },
];
const LEAF: Tone = { hue: 98, saturation: 24, lightness: 23 };
const STONE: Tone = { hue: 40, saturation: 7, lightness: 32 };
const PETAL: Tone = { hue: 36, saturation: 50, lightness: 34 };

const SUN = {
  ...{ seed: 9401, count: 9, strength: 0.12 },
  sun: { hue: 48, saturation: 34, lightness: 78 },
};

/** The two strips of grass: they wind down the slope through the wheat. `x` is their middle, `wide` half of their width. */
const STRIPS: { x: number; wide: number; waves: Wave[] }[] = [
  {
    ...{ x: 560, wide: 74 },
    waves: [
      { turns: 1, reach: 190, phase: 0.4 },
      { turns: 3, reach: 36, phase: 2 },
    ],
  },
  {
    ...{ x: 1210, wide: 58 },
    waves: [
      { turns: 1, reach: 150, phase: 3.3 },
      { turns: 2, reach: 60, phase: 1 },
    ],
  },
];

/** How deep a place is in a strip of grass: 1 in its middle, 0 at its edge, less than 0 in the wheat. */
function inStrip({ x, y }: Point): number {
  return Math.max(
    ...STRIPS.map(
      (strip) => 1 - Math.abs(x - strip.x - waveAt(y, FORM_TILE, strip.waves)) / strip.wide,
    ),
  );
}

/** A random place in a strip of grass. */
function onStrip(random: Random): Point {
  const strip = STRIPS[random() < 0.5 ? 0 : 1];
  const y = random() * FORM_TILE;
  if (strip === undefined) return { x: WIDTH / 2, y };
  const across = (random() + random() - 1) * 1.15 * strip.wide;
  return { x: strip.x + waveAt(y, FORM_TILE, strip.waves) + across, y };
}

/** The far layer: the wheat in the wind, in pale crests and dark troughs, and the strips of grass. */
function paintFloor(random: Random): Painting {
  const sheet = floorSheet(
    random,
    FLOOR,
    [{ tones: WHEAT.slice(0, 4), count: 40, sizes: [90, 220], alpha: 0.35 }],
    ({ context, tile }) => {
      const step = 12.5;
      for (let y = 0; y < tile; y += step) {
        for (let x = 0; x < WIDTH; x += step) {
          const at = { x: x + step / 2, y: y + step / 2 };
          const press = pressedAt(at, tile);
          context.fillStyle =
            inStrip(at) > 0
              ? hsl(98, 22, 13 + 11 * press, 0.7)
              : press > 0.45
                ? hsl(43, 34, 44, (press - 0.45) * 0.7)
                : hsl(28, 40, 6, (0.45 - press) * 0.6);
          context.fillRect(x, y, step + 0.5, step + 0.5);
        }
      }
    },
  );
  const { tile } = sheet;
  const stalks = (tones: Tone[], count: number, grass: boolean) => {
    paintStrokes(sheet, tones, 0.75, count, () => {
      const center = grass ? onStrip(random) : { x: random() * WIDTH, y: random() * tile };
      const deep = inStrip(center) + between(random, -0.16, 0.16);
      if (!grass && deep > 0) return null;
      const press = pressedAt(center, tile);
      return {
        center,
        // A stalk that lies flat shows its whole length. One that stands shows less.
        length: (grass ? 18 : 22) + 34 * press * between(random, 0.7, 1.1),
        width: between(random, 2.2, 4.2),
        angle: leanAt(center, tile) + between(random, -0.2, 0.2) * (1.3 - press),
        light: 0.52 * press + 0.52 * random(),
      };
    });
  };
  stalks(WHEAT, 15000, false);
  stalks(GRASS, 3600, true);
  lightOver(sheet, sunOf(SUN));
  return { canvas: softGround(sheet, 0.6, toneColor(FLOOR, 0)), tile };
}

/** The directions of the ears that have a stamp of their own, and the distance between two of them. */
const LEANS = 7;
const LEAN_STEP = 0.12;

/** Paints an ear of wheat from (0, 0) in the direction `angle`: two rows of grains, with long awns in the wind. */
function paintEar(context: Context, angle: number, size: number, tone: Tone): void {
  const line = (from: number, to: number, spread: number[], by: number) => () => {
    for (const side of spread) {
      const start = away({ x: by, y: -by }, angle, from * size);
      const end = away({ x: by, y: -by }, angle + side, to * size);
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
    }
  };
  stroke(context, shade(0.4), 7, line(0, 1, [0], 4));
  stroke(context, toneColor(tone, -8), 2, line(-1.6, 0, [0], 0));
  stroke(context, toneColor(tone, 2, 0.6), 0.9, line(0.7, 1.9, [-0.16, -0.06, 0.06, 0.16], 0));
  for (const [lift, alpha, grow, by] of [
    [-9, 1, 1.12, -0.7],
    [0, 1, 1, 0],
    [8, 0.7, 0.5, 0.8],
  ] as const) {
    fill(context, toneColor(tone, lift, alpha), () => {
      for (let grain = 0; grain < 10; grain++) {
        const side = grain % 2 === 0 ? 1 : -1;
        const on = away({ x: 0, y: 0 }, angle, (grain / 9) * size);
        const out = away(on, angle + (side * Math.PI) / 2, 2.7 * (1 - grain / 16));
        const place = { x: out.x + SIDE_LIGHT.x * by, y: out.y + SIDE_LIGHT.y * by };
        traceOval(context, place, 4.4 * grow, 2.3 * grow, angle + side * 0.35, 0);
      }
    });
  }
}

/** Puts the ears of the wheat on the sheet. Most of them show on the pale crests, where the wheat lies on its side. */
function putEars(sheet: Sheet, random: Random): void {
  const { tile } = sheet;
  // One stamp for each of three tones in each of seven directions.
  const stamps = WHEAT.slice(2, 5).map((tone) =>
    Array.from({ length: LEANS }, (_, lean) =>
      stampFor(sheet, 56, (context) => {
        const angle = Math.PI / 2 + (lean - (LEANS - 1) / 2) * LEAN_STEP;
        paintEar(context, angle, between(random, 20, 28), tone);
      }),
    ),
  );
  for (let tries = 0; tries < 2700; tries++) {
    const at = { x: random() * WIDTH, y: random() * tile };
    const press = pressedAt(at, tile);
    if (inStrip(at) > -0.25 || random() > 0.4 + press) continue;
    const off = leanAt(at, tile) + between(random, -0.16, 0.16) - Math.PI / 2;
    const lean = Math.min(Math.max(Math.round(off / LEAN_STEP + (LEANS - 1) / 2), 0), LEANS - 1);
    const light = Math.min(Math.floor(3 * (0.6 * press + between(random, 0, 0.4))), 2);
    const stamp = stamps[light]?.[lean];
    if (stamp !== undefined) putStamp(sheet, stamp, at);
  }
}

/** Paints a small sunflower that the storm bends, from its root at (0, 0): the stem lies in the wind, the leaves fly. */
function paintBent(context: Context, random: Random, radius: number): void {
  const long = radius * between(random, 2.8, 3.6);
  const lean = Math.PI / 2 + between(random, -0.22, 0.22);
  const head = away({ x: 0, y: 0 }, lean, long);
  const stem = (by: number, wide: number) =>
    blade(
      { x: -SIDE_LIGHT.x * by, y: -SIDE_LIGHT.y * by },
      lean,
      long,
      radius * 0.26 * wide,
      radius * 0.17 * wide,
      radius * 0.2,
    );
  // Four narrow leaves in the wind, far apart: the stem shows between them.
  for (let leaf = 0; leaf < 4; leaf++) {
    const side = leaf % 2 === 0 ? 1 : -1;
    const from = away({ x: 0, y: 0 }, lean, long * (0.05 + 0.18 * leaf));
    const turn = lean + side * between(random, 0.85, 1.25);
    const length = radius * between(random, 0.85, 1.15);
    const flying = strapLeaf(from, turn, length, length * 0.46, 0.4, 8);
    fill(context, shade(0.34), () => {
      traceLine(context, shifted(flying, SIDE_LIGHT, 9), 0, true);
    });
    fill(context, toneColor(LEAF, 4 * facing(turn, SIDE_LIGHT)), () => {
      traceLine(context, flying, 0, true);
    });
    // The half away from the light is darker, and the vein along the middle is pale.
    const tip = away(from, turn, length);
    fill(context, hsl(100, 30, 5, 0.26), () => {
      traceLine(
        context,
        [from, ...(side > 0 ? flying.slice(8) : flying.slice(0, 9)), tip],
        0,
        true,
      );
    });
    stroke(context, toneColor(LEAF, 13, 0.6), radius * 0.03, () => {
      context.moveTo(from.x, from.y);
      context.lineTo(tip.x, tip.y);
    });
  }
  for (const [by, wide, color] of [
    [12, 1, shade(0.35)],
    [0, 1, toneColor(LEAF, -5)],
    [-2.5, 0.5, toneColor(LEAF, 7)],
  ] as const) {
    fill(context, color, () => {
      traceBlade(context, stem(by, wide), 0);
    });
  }
  context.save();
  context.translate(head.x, head.y);
  headShade(context, radius, SIDE_LIGHT);
  paintHead(context, random, radius, headIn(BLOOM, -1, 0), WIND);
  context.restore();
}

/** The middle layer: the ears of the wheat, the bent sunflowers in the strips of grass, stones and torn petals. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { tile } = sheet;
  putEars(sheet, random);
  for (let stone = 0; stone < 12; stone++) {
    const at = onStrip(random);
    const size = between(random, 12, 30);
    drawTurned(sheet, random, at, Math.PI, size * 1.8, (own, dice) => {
      paintStone(own, dice, size, STONE);
    });
  }
  // The small sunflowers: about one after each 200 units, by turns in the two strips.
  const plants = 17;
  for (let index = 0; index < plants; index++) {
    const strip = STRIPS[index % 2];
    if (strip === undefined) continue;
    const y = ((index + between(random, 0.2, 0.8)) * tile) / plants;
    const x = strip.x + waveAt(y, tile, strip.waves) + between(random, -46, 46);
    const radius = between(random, 40, 66);
    drawTurned(sheet, random, { x, y }, 0, radius * 5, (own, dice) => {
      paintBent(own, dice, radius);
    });
  }
  finishThings(sheet, sunOf(SUN), { by: 13, alpha: 0.5, light: SIDE_LIGHT });
  return { canvas: sheet.canvas, tile };
}

/** The near layer: blades of grass at the two edges, in the wind, dark and out of focus. */
function paintNear(random: Random): Painting {
  const sheet = createSheet(512, 1024, FORM_TILE);
  const { context, tile } = sheet;
  for (let group = 0; group < 12; group++) {
    const right = group % 2 === 1;
    const y = ((group + random()) * tile) / 12;
    // The camera of the side view shows 350 to 1250 only: the groups stand at the edges of the whole field.
    const base = { x: right ? WIDTH + 20 : -20, y };
    for (let one = 0; one < 7; one++) {
      const angle = Math.PI / 2 + (right ? 1 : -1) * between(random, 0.1, 0.8);
      const long = between(random, 150, 300);
      const shape = blade(base, angle, long, 16, 11, between(random, -20, 20));
      fill(context, hsl(between(random, 40, 84), 24, between(random, 9, 14)), () => {
        for (const shift of wrapShifts(y, 320, tile)) traceBlade(context, shape, shift);
      });
    }
  }
  return { canvas: soften(sheet, 1.6), tile };
}

/** A piece of straw in the wind, in a square from -0.5 to 0.5. */
function paintFlyingStraw(context: Context, random: Random): void {
  const bend = between(random, -0.1, 0.1);
  for (const [color, wide, by] of [
    [shade(0.35), 0.035, 0.05],
    [hsl(40, 32, 42), 0.032, 0],
    [hsl(44, 26, 54, 0.8), 0.012, -0.008],
  ] as const) {
    stroke(context, color, wide, () => {
      context.moveTo(-0.42 + by, by);
      context.quadraticCurveTo(by, bend + by, 0.42 + by, by);
    });
  }
}

/** A petal in the wind, in a square from -0.5 to 0.5: dull, long and folded. */
function paintFlyingPetal(context: Context): void {
  const petal = blade({ x: -0.34, y: 0 }, 0, 0.68, 0.06, 0.13, 0.05);
  const outline = [petal.left, petal.outer, petal.tip, petal.inner, petal.right];
  fill(context, shade(0.3), () => {
    traceLine(context, shifted(outline, SIDE_LIGHT, 0.05), 0, true);
  });
  fill(context, toneColor(PETAL, 0), () => {
    traceBlade(context, petal, 0);
  });
  stroke(context, toneColor(PETAL, -14, 0.7), 0.018, () => {
    context.moveTo(-0.3, 0.02);
    context.quadraticCurveTo(0, 0.09, 0.3, 0);
  });
}

/** The storm: gusts that run over the wheat, streaks of dust, and straw and petals that fly with the wind. */
const STORM: SceneWater = {
  plants: { x: 5, y: 4, length: 520, seconds: 1.9 },
  films: [
    // The gusts: soft dark and pale fields that run down the slope, much faster than the flight.
    {
      ...{ pattern: cloudPattern, join: "both", size: { x: 1300, y: 760 }, flow: 1 },
      drifts: [
        { x: 24, y: -210 },
        { x: -30, y: -150 },
      ],
      ...{ color: "#120b04", strength: 0.26, from: 0.12, to: 0.6, mode: "cover", over: "plants" },
    },
    // The dust in long thin streaks along the wind.
    {
      ...{ pattern: streakPattern, join: "one", size: { x: 1100, y: 1500 }, flow: 1 },
      drifts: [
        { x: 10, y: -620 },
        { x: 0, y: 0 },
      ],
      ...{ color: "#a08a68", strength: 0.12, from: 0.1, to: 1, mode: "cover", over: "near" },
    },
  ],
  drifters: {
    paints: [
      paintFlyingStraw,
      (context) => {
        paintFlyingPetal(context);
      },
      paintFlyingStraw,
    ],
    ...{ count: 18, sizes: [34, 62], down: 330, side: 26, swing: 34, turns: 0.35 },
  },
};

/** The gray gold light of a storm: a little pale. */
const LIGHTS: SceneLights = {
  beams: [{ color: "#f8f0e0", strength: 1.95, from: [-0.6, 0.8, 1] }],
  around: { color: "#eae6dc", strength: 1 },
};

/** The form "gale": the slope of wheat in the storm. Its levels play from the side. */
export const GALE_ART: SceneArt = {
  ground: { paint: paintFloor, speed: FIELD_FORM_SPEED },
  plants: { paint: paintThings, speed: FIELD_FORM_SPEED },
  workers: null,
  // No insect flies in this wind.
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintFieldAir(random, {
      shafts: null,
      clouds: {
        count: 9,
        color: { hue: 36, saturation: 28, lightness: 60 },
        strength: 0.05,
        edge: WIDTH / 2,
      },
      leaves: null,
    }),
  haze: new Color(0.034, 0.027, 0.018),
  lights: LIGHTS,
  dust: 0.24,
  water: STORM,
};

import { Color } from "three";
import {
  CELLAR_SPEED,
  paintAir,
  paintBar,
  paintRivets,
  paintStone,
  putOn,
  shade,
  type Random,
} from "./cellar-form-kit.ts";
import {
  paintBoot,
  paintBroom,
  paintClayPot,
  paintDoormat,
  paintFallenBoot,
} from "./cellar-stairs-things.ts";
import { crack } from "./cellar-shapes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { castShade, FORM_TILE, onTile, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import { paintLitterLeaf } from "./litter-things.ts";
import {
  createSheet,
  fill,
  FULL,
  softGround,
  stroke,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  between,
  hsl,
  leaf,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintNearby } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { patternOf, type Pattern } from "./water-patterns.ts";
import { loneSpiders, workersOn, type Workers } from "./workers.ts";

/**
 * The painter of the form "stairs" of the cellar: the last daylight, seen from above. Wide steps of sandstone go down, one
 * after the other: we fly down, so each next step lies lower. A step has a light, worn edge, and the shade of this edge
 * lies on the step after it. The cool daylight comes from the open door behind us and fades to the top of the picture. The
 * wind blew dry leaves in. On a landing lies a doormat; pots, boots and a broom stand at the sides.
 */

const STONES: Tone[] = [
  { hue: 34, saturation: 14, lightness: 45 },
  { hue: 30, saturation: 12, lightness: 42 },
  { hue: 38, saturation: 13, lightness: 47 },
  { hue: 26, saturation: 12, lightness: 43 },
];
const LEAVES: Tone[] = [
  { hue: 24, saturation: 44, lightness: 34 },
  { hue: 17, saturation: 42, lightness: 29 },
  { hue: 32, saturation: 40, lightness: 38 },
  { hue: 30, saturation: 26, lightness: 27 },
];
const GREEN_RUBBER: Tone = { hue: 150, saturation: 26, lightness: 25 };
const BLUE_RUBBER: Tone = { hue: 208, saturation: 34, lightness: 30 };
const IRON: Tone = { hue: 214, saturation: 10, lightness: 24 };

/** The depth of each step, from the top of the tile to its bottom. The long one is the landing with the doormat. */
const DEPTHS = [262, 254, 270, 620, 262, 250, 266, 258, 252, 250, 256];
/** Where each step begins: its edge, from which it goes down to the step over it in the picture. */
const EDGES = DEPTHS.map((_, index) =>
  DEPTHS.slice(0, index).reduce((sum, depth) => sum + depth, 0),
);
const LANDING = { top: EDGES[3] ?? 0, deep: DEPTHS[3] ?? 0 };

/** How far the edge of a step is worn down at a place across it: most where all the feet went. */
function wornAt(x: number, step: number): number {
  const middle = WIDTH * (0.5 + 0.07 * Math.sin(step * 2.3));
  return 26 * Math.exp(-(((x - middle) / 330) ** 2)) + 3 * Math.sin(x / 90 + step * 1.7);
}

/** The far layer: the steps of stone blocks, the shade under each edge, the moss in the corners and the daylight. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(222, 16, 12);
  context.fillRect(0, 0, WIDTH, tile);
  EDGES.forEach((top, step) => {
    const deep = DEPTHS[step] ?? 0;
    const cuts = [
      -60,
      WIDTH * between(random, 0.24, 0.4),
      WIDTH * between(random, 0.6, 0.78),
      1660,
    ];
    cuts.slice(1).forEach((right, block) => {
      const left = cuts[block] ?? 0;
      paintBlock(sheet, random, { left, right, top, deep, step });
    });
  });
  EDGES.forEach((top, step) => {
    shadeStep(sheet, random, top, step);
  });
  return { canvas: softGround(sheet, 0.5, hsl(222, 16, 14)), tile };
}

/** One block of stone of a step. Its upper edge is the worn edge of the step, its other sides are joints. */
function paintBlock(
  sheet: Sheet,
  random: Random,
  block: { left: number; right: number; top: number; deep: number; step: number },
): void {
  const { left, right, top, deep, step } = block;
  const parts = Math.max(Math.round((right - left) / 26), 2);
  const edge = Array.from({ length: parts + 1 }, (_, index) => {
    const x = left + 3 + ((right - left - 6) * index) / parts;
    // Chips broke out of the edge here and there.
    const chip = random() < 0.09 ? between(random, 5, 16) : 0;
    return { x, y: top + wornAt(x, step) + chip + between(random, -1.6, 1.6) };
  });
  const bottom = top + deep + 34;
  const outline = [...edge, { x: right - 3, y: bottom }, { x: left + 3, y: bottom }];
  const tone = pick(random, STONES, { hue: 34, saturation: 14, lightness: 44 });
  const seed = Math.floor(random() * 2 ** 31);
  const cracks = random() < 0.55 ? 1 : 0;
  onTile(sheet, outline, 20, () => {
    const own = cosmeticRandom(seed);
    paintStone(sheet.context, own, outline, {
      tone,
      lift: between(own, -2.5, 2.5),
      ...{ edge: 3, grain: 14 },
    });
    for (let nth = 0; nth < cracks; nth++) {
      const start = { x: between(own, left + 40, right - 40), y: top + deep * 0.1 };
      const line = crack(own, start, 1.57, deep * between(own, 0.4, 0.9), 8);
      for (const [color, by] of [
        [toneColor(tone, 13, 0.4), 1.6],
        [shade(0.75), 0],
      ] as const) {
        stroke(sheet.context, color, 2, () => {
          traceLine(
            sheet.context,
            line.map(({ x, y }) => ({ x: x + by, y })),
            0,
          );
        });
      }
    }
  });
}

/**
 * The light and the shade at the edge of a step: the edge is bright and worn smooth. Over it in the picture lies the next
 * step, which is lower: the edge throws its shade on it.
 */
function shadeStep(sheet: Sheet, random: Random, top: number, step: number): void {
  const { context } = sheet;
  const line = (by: number) =>
    Array.from({ length: 65 }, (_, index) => {
      const x = (WIDTH * index) / 64;
      return { x, y: top + wornAt(x, step) + by };
    });
  const moss = Array.from({ length: 46 }, () => {
    const side = 210 * random() ** 1.6;
    const x = random() < 0.5 ? side : WIDTH - side;
    return { x, y: top - between(random, 4, 26) * random(), size: between(random, 4, 13) };
  });
  onTile(sheet, [{ x: 0, y: top }], 160, () => {
    // The shade on the lower step: dark at the edge, then softer, over a third of the step.
    for (let part = 1; part <= 22; part++) {
      fill(context, shade(0.032 + 0.0035 * part), () => {
        traceLine(
          context,
          [...line(-128 * (1 - part / 22.6) ** 1.35), ...line(0).reverse()],
          0,
          true,
        );
      });
    }
    // The side of the step that we look down on: a narrow dark band with the marks of the chisel.
    fill(context, hsl(28, 14, 19), () => {
      traceLine(context, [...line(-9), ...line(1).reverse()], 0, true);
    });
    stroke(context, hsl(212, 24, 74, 0.16), 34, () => {
      traceLine(context, line(20), 0);
    });
    stroke(context, hsl(206, 22, 76, 0.26), 12, () => {
      traceLine(context, line(8), 0);
    });
    stroke(context, hsl(202, 20, 80, 0.42), 3, () => {
      traceLine(context, line(2.5), 0);
    });
    for (const [lift, part] of [
      [-6, 1],
      [4, 0.66],
    ] as const) {
      fill(context, hsl(92, 30, 24 + lift, 0.85), () => {
        for (const { x, y, size } of moss) {
          traceOval(context, { x, y: y - 10 + lift * -0.3 }, size * part, size * part * 0.6, 0, 0);
        }
      });
    }
  });
}

/** The middle layer: the leaves in the corners of the steps, the doormat, the pots, the boots and the broom. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const put = putOn(sheet, random);
  const middle = LANDING.top + LANDING.deep * 0.5;
  put({ x: 800, y: middle + 10 }, 0.03, 420, (context, own) => {
    paintDoormat(context, own, 700, 360);
  });
  put({ x: 215, y: 2075 }, -1.46, 560, (context, own) => {
    paintBroom(context, own, 760);
  });
  // The wind puts the leaves where a step begins, and to the sides.
  for (let index = 0; index < 96; index++) {
    const step = Math.floor(random() * EDGES.length);
    const foot = (EDGES[step] ?? 0) + (DEPTHS[step] ?? 0);
    const free = index % 4 === 0;
    const side = 560 * random() ** 1.5;
    const place = {
      x: free ? random() * WIDTH : random() < 0.5 ? side : WIDTH - side,
      y: (foot - (free ? between(random, 40, 220) : 26 + 60 * random() ** 2)) % FORM_TILE,
    };
    put(place, random() * FULL, 70, (context, own) => {
      paintLitterLeaf(
        context,
        own,
        own() < 0.6 ? "beech" : "hornbeam",
        between(own, 56, 104),
        pick(own, LEAVES, { hue: 24, saturation: 40, lightness: 32 }),
        1,
      );
    });
  }
  for (const [x, y, size, full] of [
    [1440, 520, 92, true],
    [1330, 640, 60, false],
    [130, 1010, 84, true],
    [1490, 2330, 96, false],
    [1372, 2440, 66, true],
    [122, 2960, 88, false],
    [1500, 1560, 74, true],
  ] as const) {
    put({ x, y }, random() * FULL, size * 2, (context, own) => {
      paintClayPot(context, own, size, full);
    });
  }
  for (const [x, y, turn, tone, left] of [
    [1410, 960, 2.75, GREEN_RUBBER, true],
    [1430, 1160, 2.95, GREEN_RUBBER, false],
    [190, 370, 0.25, BLUE_RUBBER, true],
  ] as const) {
    put({ x, y }, turn, 260, (context) => {
      paintBoot(context, 250, tone, left);
    });
  }
  put({ x: 190, y: 640 }, 0.5, 260, (context) => {
    paintFallenBoot(context, 250, BLUE_RUBBER);
  });
  put({ x: 1440, y: 2860 }, 2.5, 280, (context) => {
    paintFallenBoot(context, 270, { hue: 20, saturation: 24, lightness: 26 });
  });
  castShade(sheet, shade(1), { x: 5, y: 7 }, 0.55, 1.3);
  return { canvas: sheet.canvas, tile: FORM_TILE };
}

/** The near layer: the iron handrails at the two walls, with their posts, and ivy that grew in through the door. */
function paintNear(random: Random): Painting {
  const tile = 3000;
  return paintNearby(tile, { shade: shade(1), by: { x: 30, y: 42 }, alpha: 0.5 }, (sheet) => {
    const { context } = sheet;
    for (const right of [false, true]) {
      const x = right ? WIDTH - 26 : 26;
      paintBar(
        context,
        [
          { x, y: -40 },
          { x, y: tile + 40 },
        ],
        24,
        IRON,
        0,
      );
      const posts = Array.from({ length: 5 }, (_, index) => ({ x, y: 300 + index * 600 }));
      for (const post of posts) {
        paintBar(context, [post, { x: right ? WIDTH + 40 : -40, y: post.y }], 17, IRON, 0);
      }
      paintRivets(context, posts, 19, IRON);
    }
    for (let twig = 0; twig < 5; twig++) {
      const right = twig % 2 === 0;
      const start = {
        x: right ? WIDTH + 20 : -20,
        y: ((twig + between(random, 0.2, 0.8)) * tile) / 5,
      };
      paintIvy(sheet, random, start, right);
    }
  });
}

/** A twig of ivy along the handrail, with its dark leaves of five points. */
function paintIvy(sheet: Sheet, random: Random, start: Point, right: boolean): void {
  const down = random() < 0.5 ? 1 : -1;
  const leaves = Array.from({ length: 15 }, (_, index) => {
    const x = start.x + (right ? -1 : 1) * (30 + 46 * Math.sin(index * 0.8) + index * 3);
    const base = { x, y: start.y + down * index * 34 };
    return { base, angle: random() * FULL, size: between(random, 34, 58) };
  });
  for (const { base, angle, size } of leaves) {
    const tone: Tone = { hue: between(random, 120, 150), saturation: 24, lightness: 13 };
    for (const shift of wrapShifts(base.y, size, sheet.tile)) {
      fill(sheet.context, toneColor(tone, between(random, -3, 4)), () => {
        for (const [turn, part] of [
          [0, 1],
          [0.95, 0.78],
          [-0.95, 0.78],
        ] as const) {
          const shape = leaf(base, angle + turn, size * part, size * 0.52, 0);
          traceLeaf(sheet.context, shape, shift);
        }
      });
    }
  }
}

/**
 * The daylight from the open door behind us, as a still picture over the steps: two beams (the door has a bar in its
 * middle) from the bottom left, which get weaker to the top. The pattern covers more than the field: it does not repeat.
 */
const DAYLIGHT = { wide: 3600, high: 2000 };
function daylightPattern(): Pattern {
  const from = (part: number, size: number) => (part < 0.5 ? part : part - 1) * size;
  const soft = (value: number) => {
    const part = Math.min(Math.max(value, 0), 1);
    return part * part * (3 - 2 * part);
  };
  return patternOf(180, 160, (u, v) => {
    const x = from(u, DAYLIGHT.wide);
    const y = from(v, DAYLIGHT.high);
    const up = (y + 470) / 940;
    // The beams lean to the right and get wider on their way.
    const across = (x + 200 - 330 * up) / (560 + 260 * up);
    const beam = soft((1 - Math.abs(across)) * 3.2) * (1 - 0.55 * Math.exp(-((across * 9) ** 2)));
    return (0.3 + 0.7 * beam) * soft(1.04 - up) * soft((y + 900) / 300);
  });
}

/** Two or three small spiders at the sides: they live in each cellar. */
function workersOf(): Workers {
  const trails = loneSpiders(cosmeticRandom(9301), {
    ...{ tile: FORM_TILE, count: 4, left: 260, right: WIDTH - 260 },
    keepFree: [],
  });
  return workersOn(FORM_TILE, trails, 9302);
}

/** The daylight from the door behind the figures, and the gray light of the stone around them. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#eaf2ff", strength: 1.88, from: [-0.6, 0.8, 1] },
    { color: "#cfe2ff", strength: 0.5, from: [-0.2, -1, 0.2] },
  ],
  around: { color: "#e2e4ea", strength: 0.85 },
};

/** The form "stairs": the worn steps down into the cellar, in the last daylight. */
export const STAIRS_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CELLAR_SPEED },
  plants: { paint: paintThings, speed: CELLAR_SPEED },
  workers: workersOf,
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(
      random,
      { count: 4, hue: 208, saturation: 34, strength: 0.075, lightness: 74 },
      { count: 3, reach: [200, 260], alpha: 0.13, hue: 210 },
    ),
  haze: new Color(0.026, 0.032, 0.046),
  lights: LIGHTS,
  dust: 0.17,
  water: {
    films: [
      {
        pattern: daylightPattern,
        join: "one",
        size: { x: DAYLIGHT.wide, y: DAYLIGHT.high },
        drifts: [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ],
        ...{ flow: 0, color: "#9fc4ea", strength: 0.17, from: 0, to: 1 },
        ...{ mode: "light", over: "plants" },
      },
    ],
  },
};

import { Color } from "three";
import {
  bentPipe,
  COPPER,
  paintCollar,
  paintGauge,
  paintPipe,
  paintRags,
  paintValve,
  PIPE_IRON,
} from "./cellar-boiler-things.ts";
import {
  CELLAR_SPEED,
  fillEach,
  paintAir,
  paintRivets,
  paintWet,
  putOn,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { FORM_TILE, thingsSheet } from "./forest-kit.ts";
import type { SceneLights } from "./lights.ts";
import {
  createSheet,
  drawTurned,
  fill,
  FULL,
  glow,
  soften,
  softGround,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
} from "./paint-canvas.ts";
import {
  between,
  blob,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { within } from "./picnic-form-kit.ts";
import { paintNearby } from "./pond-form-kit.ts";
import type { SceneArt } from "./scene-art.ts";
import { cloudPattern } from "./water-patterns.ts";

/**
 * The painter of the form "boiler" of the cellar: the boiler room, seen from above. The floor is made of riveted iron plates
 * with rust, and through some gratings the fire shows. Thick pipes of copper and iron run along the walls and across the
 * floor, with collars, valves and gauges. Steam drifts over it. The middle is calm: here is the fight with the king of the
 * cockroaches too.
 */

/** The side of a plate. 4 lie next to each other, and 8 rows are in the tile. */
const PLATE = WIDTH / 4;
/** The gratings: the row and the column of their plates (the odd rows are moved by half a plate). */
const GRATINGS = [
  [0, 2],
  [2, 0],
  [3, 2],
  [5, 1],
  [6, 3],
] as const;
/** The fire under the gratings: a deep orange red. */
const FIRE = (lightness: number, alpha = 1) => hsl(15, 82, lightness, alpha);

/** The far layer: the plates with their rivets, their pattern against slipping, the rust, and the gratings. */
function paintFloor(random: Random): Painting {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  const { context, tile } = sheet;
  context.fillStyle = hsl(18, 26, 8);
  context.fillRect(0, 0, WIDTH, tile);
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 5; column++) {
      const x = (column + 0.5 - (row % 2) * 0.5) * PLATE;
      const open = GRATINGS.some(([down, across]) => down === row && across === column);
      const tone: Tone = {
        hue: between(random, 14, 26),
        saturation: between(random, 8, 15),
        lightness: between(random, 33, 39),
      };
      const center = { x, y: (row + 0.5) * PLATE };
      drawTurned(sheet, random, center, 0, PLATE * 0.6, (own, draws) => {
        if (open) paintGrating(own, tone);
        else paintPlate(own, draws, tone, (row * 5 + column * 3) % 4 !== 0);
      });
    }
  }
  paintSoot(context, random, tile);
  return { canvas: softGround(sheet, 0.5, hsl(18, 20, 14)), tile };
}

/** A plate of iron with its rim of rivets. `tread` gives it the raised pattern against slipping. */
function paintPlate(context: Context, random: Random, tone: Tone, tread: boolean): void {
  const half = PLATE / 2 - 3;
  const box = () => {
    context.roundRect(-half, -half, half * 2, half * 2, 8);
  };
  const light = context.createLinearGradient(-half, -half, half, half);
  light.addColorStop(0, toneColor(tone, 5));
  light.addColorStop(0.5, toneColor(tone, 0));
  light.addColorStop(1, toneColor(tone, -6));
  fill(context, light, box);
  within(context, box, () => {
    if (tread) paintTread(context, tone, half - 46);
    for (let spot = 0; spot < 15; spot++) {
      const edge = spot % 3 !== 0;
      const place = {
        x: between(random, -1, 1) * half,
        y: edge
          ? (random() < 0.5 ? -1 : 1) * half * between(random, 0.75, 1)
          : between(random, -1, 1) * half,
      };
      const size = between(random, 16, 76);
      const rust = hsl(
        between(random, 12, 22),
        46,
        between(random, 20, 33),
        between(random, 0.12, 0.3),
      );
      fill(context, rust, () => {
        traceBlob(
          context,
          blob(random, place, size, 0.4, 11, between(random, 0.4, 0.9), random() * 3),
          0,
        );
      });
    }
    stroke(context, toneColor(tone, 17, 0.35), 1.4, () => {
      for (let scratch = 0; scratch < 12; scratch++) {
        const from = { x: between(random, -1, 1) * half, y: between(random, -1, 1) * half };
        context.moveTo(from.x, from.y);
        context.lineTo(from.x + between(random, -70, 70), from.y + between(random, -24, 24));
      }
    });
    stroke(context, shade(0.4), 8, () => {
      context.moveTo(half, -half);
      context.lineTo(half, half);
      context.lineTo(-half, half);
    });
    stroke(context, toneColor(tone, 20, 0.5), 4, () => {
      context.moveTo(-half + 1, half);
      context.lineTo(-half + 1, -half + 1);
      context.lineTo(half, -half + 1);
    });
  });
  const inset = half - 20;
  const rivets = Array.from({ length: 6 }, (_, index) => -inset + (index / 5) * inset * 2).flatMap(
    (along, index) => [
      { x: along, y: -inset },
      { x: along, y: inset },
      ...(index === 0 || index === 5 ? [] : [-1, 1].map((side) => ({ x: side * inset, y: along }))),
    ],
  );
  paintRivets(context, rivets, 8, tone);
}

/** Small raised bars that point to both sides by turns. */
function paintTread(context: Context, tone: Tone, half: number): void {
  const step = (half * 2) / 8;
  const bars: { x: number; y: number; turn: number }[] = [];
  for (let row = 0; row <= 8; row++) {
    for (let column = 0; column <= 8; column++) {
      const turn = (row + column) % 2 === 0 ? 0.785 : -0.785;
      bars.push({ x: -half + column * step, y: -half + row * step, turn });
    }
  }
  for (const [color, by, part] of [
    [shade(0.34), 2.4, 1.1],
    [toneColor(tone, 4), 0, 1],
    [toneColor(tone, 15, 0.65), -1.2, 0.6],
  ] as const) {
    fillEach(context, color, bars, ({ x, y, turn }) => {
      traceOval(context, { x: x + by, y: y + by }, 12.5 * part, 4.2 * part, turn, 0);
    });
  }
}

/** A grating in the floor: the fire far below, and the thick bars over it. */
function paintGrating(context: Context, tone: Tone): void {
  const half = PLATE / 2 - 3;
  const open = half - 42;
  fill(context, toneColor(tone, -5), () => {
    context.roundRect(-half, -half, half * 2, half * 2, 8);
  });
  fill(context, hsl(14, 60, 5), () => {
    context.rect(-open, -open, open * 2, open * 2);
  });
  within(
    context,
    () => {
      context.rect(-open, -open, open * 2, open * 2);
    },
    () => {
      for (const [x, y, reach, lightness, alpha] of [
        [0, 0, 1.25, 25, 0.95],
        [-0.3, 0.2, 0.8, 39, 0.8],
        [0.42, -0.25, 0.55, 37, 0.7],
        [-0.1, 0.1, 0.4, 50, 0.55],
      ] as const) {
        const place = { x: x * open, y: y * open };
        const colors = [FIRE(lightness, alpha), FIRE(lightness * 0.7, alpha * 0.5), FIRE(12, 0)];
        fill(context, glow(context, place, 0, reach * open, colors), () => {
          traceOval(context, place, reach * open, reach * open, 0, 0);
        });
      }
    },
  );
  const bars = Array.from({ length: 12 }, (_, index) => -open + ((index + 0.5) / 12) * open * 2);
  const cross = [-open * 0.5, 0, open * 0.5];
  const lines = (by: number) => () => {
    for (const x of bars) {
      context.moveTo(x + by, -open);
      context.lineTo(x + by, open);
    }
    for (const y of cross) {
      context.moveTo(-open, y + by);
      context.lineTo(open, y + by);
    }
  };
  stroke(context, hsl(12, 46, 7), 13, lines(2));
  stroke(context, toneColor(tone, -13), 9, lines(0));
  stroke(context, toneColor(tone, 12, 0.8), 2.4, lines(-3));
  // The light of the fire on the frame, and the frame itself.
  stroke(context, FIRE(38, 0.35), 15, () => {
    context.rect(-open - 5, -open - 5, open * 2 + 10, open * 2 + 10);
  });
  stroke(context, shade(0.55), 5, () => {
    context.rect(-open, -open, open * 2, open * 2);
  });
  stroke(context, toneColor(tone, 18, 0.5), 4, () => {
    context.moveTo(-half + 1, half);
    context.lineTo(-half + 1, -half + 1);
    context.lineTo(half, -half + 1);
  });
  const corner = half - 20;
  paintRivets(
    context,
    [-1, 0, 1].flatMap((x) =>
      [-1, 0, 1].flatMap((y) => (x === 0 && y === 0 ? [] : [{ x: x * corner, y: y * corner }])),
    ),
    9,
    tone,
  );
}

/** Soot and oil on the plates, and the light of the fire around the gratings: large and soft. */
function paintSoot(context: Context, random: Random, tile: number): void {
  const soft = createSheet(256, 512, tile);
  const spot = (place: Point, size: number, color: string, flat = 0.8) => {
    const shape = blob(random, place, size, 0.34, 10, flat, random() * 3);
    fill(soft.context, color, () => {
      for (const shift of wrapShifts(place.y, size * 1.4, tile))
        traceBlob(soft.context, shape, shift);
    });
  };
  for (let patch = 0; patch < 46; patch++) {
    const place = { x: random() * WIDTH, y: random() * tile };
    const dark = patch % 3 !== 0;
    spot(place, between(random, 50, 210), dark ? hsl(20, 40, 4, 0.2) : hsl(24, 24, 62, 0.07));
  }
  for (const [row, column] of GRATINGS) {
    const x = (column + 0.5 - (row % 2) * 0.5) * PLATE;
    for (const size of [330, 260, 190])
      spot({ x, y: (row + 0.5) * PLATE }, size, FIRE(46, 0.075), 1);
  }
  context.drawImage(soften(soft, 4), 0, 0, WIDTH, tile);
}

/** The ways of the pipes: two along the walls of the whole tile, and three that cross or come out of the floor. */
const PIPES: { corners: Point[]; thick: number; tone: Tone; collars: [Point, number][] }[] = [
  {
    corners: [
      { x: 84, y: -90 },
      { x: 84, y: FORM_TILE + 90 },
    ],
    ...{ thick: 104, tone: PIPE_IRON },
    collars: [480, 1120, 2000, 2760].map((y) => [{ x: 84, y }, Math.PI / 2]),
  },
  {
    corners: [
      { x: 1500, y: -90 },
      { x: 1500, y: FORM_TILE + 90 },
    ],
    ...{ thick: 88, tone: COPPER },
    collars: [260, 1380, 1860, 2900].map((y) => [{ x: 1500, y }, Math.PI / 2]),
  },
  {
    corners: [
      { x: 222, y: 1010 },
      { x: 222, y: 1560 },
      { x: 1640, y: 1560 },
    ],
    ...{ thick: 64, tone: COPPER },
    collars: [
      [{ x: 222, y: 1060 }, Math.PI / 2],
      [{ x: 470, y: 1560 }, 0],
      [{ x: 1180, y: 1560 }, 0],
    ],
  },
  {
    corners: [
      { x: -60, y: 2500 },
      { x: 330, y: 2500 },
      { x: 330, y: 2980 },
      { x: 1350, y: 2980 },
      { x: 1350, y: 2560 },
    ],
    ...{ thick: 46, tone: PIPE_IRON },
    collars: [
      [{ x: 200, y: 2500 }, 0],
      [{ x: 760, y: 2980 }, 0],
      [{ x: 1350, y: 2640 }, Math.PI / 2],
    ],
  },
  {
    corners: [
      { x: 1660, y: 640 },
      { x: 1290, y: 640 },
      { x: 1290, y: 250 },
      { x: 1660, y: 250 },
    ],
    ...{ thick: 54, tone: PIPE_IRON },
    collars: [
      [{ x: 1380, y: 640 }, 0],
      [{ x: 1380, y: 250 }, 0],
    ],
  },
];

/** The middle layer: the drops under the pipes, the pipes with their collars, and the valves and gauges. */
function paintThings(random: Random): Painting {
  const sheet = thingsSheet();
  const { context, tile } = sheet;
  const put = putOn(sheet, random);
  for (const [x, y, size] of [
    [300, 1660, 92],
    [1370, 1450, 70],
    [760, 3070, 84],
    [200, 2110, 76],
    [1230, 720, 60],
  ] as const) {
    put({ x, y }, random() * 3, size * 1.6, (own, draws) => {
      paintWet(own, draws, size);
    });
  }
  // The pipes that cross the floor lie under the thick ones at the walls.
  for (const { corners, thick, tone, collars } of [...PIPES].reverse()) {
    paintPipe(context, random, bentPipe(corners, thick * 1.5), thick, tone);
    for (const [place, turn] of collars) {
      put(place, turn, thick * 1.5, (own) => {
        paintCollar(own, thick, tone);
      });
    }
  }
  put({ x: 790, y: 1560 }, 0, 190, (own, draws) => {
    paintRags(own, draws, 64, 170);
  });
  put({ x: 84, y: 2380 }, Math.PI / 2, 220, (own, draws) => {
    paintRags(own, draws, 104, 210);
  });
  for (const [x, y, radius] of [
    [1010, 1560, 68],
    [84, 800, 88],
    [1500, 2330, 78],
    [1290, 440, 58],
    [560, 2980, 54],
  ] as const) {
    put({ x, y }, random() * FULL, radius * 1.5, (own) => {
      paintValve(own, radius);
    });
  }
  for (const [x, y, radius, needle] of [
    [84, 1780, 62, 5.6],
    [1500, 1010, 56, 6.2],
    [1500, 1130, 40, 4.4],
    [1060, 2980, 40, 5.1],
  ] as const) {
    put({ x, y }, 0, radius * 1.6, (own) => {
      paintGauge(own, radius, needle);
    });
  }
  return { canvas: sheet.canvas, tile };
}

/** The near layer: the round ends of the boilers at the two walls, with their rivets, dark and out of focus. */
function paintNear(random: Random): Painting {
  const tone: Tone = { hue: 20, saturation: 22, lightness: 15 };
  return paintNearby(3200, { shade: shade(1), by: { x: 30, y: 46 }, alpha: 0.5 }, (sheet) => {
    for (const [right, y] of [
      [true, 640],
      [false, 1700],
      [true, 2740],
    ] as const) {
      const x = right ? WIDTH + 150 : -150;
      drawTurned(sheet, random, { x, y }, right ? Math.PI : 0, 330, (context) => {
        for (const [part, lift] of [
          [1, -6],
          [0.96, 0],
          [0.86, -3],
          [0.6, 2],
        ] as const) {
          fill(context, toneColor(tone, lift), () => {
            traceOval(context, { x: 0, y: 0 }, 240 * part, 300 * part, 0, 0);
          });
        }
        const rivets = Array.from({ length: 11 }, (_, index) => {
          const angle = -1.25 + index * 0.25;
          return { x: Math.cos(angle) * 218, y: Math.sin(angle) * 274 };
        });
        paintRivets(context, rivets, 13, tone);
        stroke(context, toneColor(tone, 12, 0.6), 5, () => {
          traceLine(
            context,
            Array.from({ length: 12 }, (_, step) => {
              const angle = -1.3 + step * 0.16;
              return { x: Math.cos(angle) * 236, y: Math.sin(angle) * 296 };
            }),
            0,
          );
        });
      });
    }
  });
}

/** The light of the boiler room: hot from the fire in the floor, and a pale light from above. */
const LIGHTS: SceneLights = {
  beams: [
    { color: "#ffe2cc", strength: 1.72, from: [-0.6, 0.8, 1] },
    { color: "#ff8a4c", strength: 0.7, from: [0.3, -0.8, 0.5] },
  ],
  around: { color: "#ecd2c4", strength: 0.78 },
};

/** The form "boiler": iron, pipes, fire and steam. */
export const BOILER_ART: SceneArt = {
  ground: { paint: paintFloor, speed: CELLAR_SPEED },
  plants: { paint: paintThings, speed: CELLAR_SPEED },
  workers: null,
  fliers: null,
  near: paintNear,
  blur: (random) =>
    paintAir(
      random,
      { count: 3, hue: 18, saturation: 50, strength: 0.05, lightness: 56 },
      { count: 2, reach: [170, 230], alpha: 0.06, hue: 20 },
    ),
  haze: new Color(0.052, 0.018, 0.009),
  lights: LIGHTS,
  dust: 0.12,
  // The fire under the gratings throws some sparks.
  sparks: { count: 16, color: "#ff6a2a", strength: 0.42 },
  water: {
    films: [
      {
        // Steam that rises from the pipes: thin, and it moves on its own.
        ...{ pattern: cloudPattern, join: "both", size: { x: 1500, y: 1250 } },
        ...{
          drifts: [
            { x: 14, y: 34 },
            { x: -20, y: 52 },
          ],
          flow: 0.6,
        },
        ...{ color: "#d9c8bc", strength: 0.2, from: 0.2, to: 0.85 },
        ...{ mode: "cover", over: "plants" },
      },
    ],
  },
};

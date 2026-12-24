import { coldLight, paintCaveSheet, paintSoftRing, paintSpot } from "./cave-sheet.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintCrystal } from "./organ-painter.ts";
import { fill, FULL, glow, paintLump, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, blob, hsl, type Point } from "./paint-shapes.ts";

/**
 * The painted pictures of the dark lake (`echo-view.ts`), from above: the wet rocks, the crystals, the rings on the water,
 * the olm, and what shows in the dark: eyes and glints. The last two pictures are the lights for the map of the light.
 */
type Context = CanvasRenderingContext2D;

export const ECHO_FRAMES = {
  rockA: 0,
  rockB: 1,
  rockC: 2,
  crystal: 3,
  crystalLit: 4,
  water: 5,
} as const;
export const ECHO_FRAME_COUNT = 6;
export const ECHO_LIGHTS = { spot: 0, ring: 1, eyes: 2, glint: 3, wave: 4 } as const;
export const ECHO_LIGHT_COUNT = 5;

/** A round wet rock that comes out of the water: a dark foot, a light top, and small wet glints. */
function paintRock(context: Context, seed: number): void {
  const random = cosmeticRandom(seed);
  // The dark water around its foot.
  paintSpot(context, 98, ["rgba(3, 9, 9, 0.7)", "rgba(3, 9, 9, 0.6)", "rgba(3, 9, 9, 0)"], {
    x: 5,
    y: 7,
  });
  const shape = blob(random, { x: 0, y: 0 }, 80, 0.13, 11);
  paintLump(context, shape, 80, { hue: 150, saturation: 9, lightness: 27 }, 0.55);
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  // Flat steps of stone, each one smaller and lighter: the rock rises to its middle.
  for (const [size, light] of [
    [58, 33],
    [36, 40],
  ] as const) {
    const step = blob(random, { x: -9, y: -10 }, size, 0.2, 9);
    fill(
      context,
      glow(context, { x: -34, y: -36 }, 0, size * 1.9, [
        hsl(140, 10, light + 12, 0.95),
        hsl(150, 9, light, 0.9),
        hsl(160, 12, light - 17, 0.85),
      ]),
      () => {
        traceBlob(context, step, 0);
      },
    );
  }
  for (let index = 0; index < 4; index++) {
    const from = { x: between(random, -50, 40), y: between(random, -50, 40) };
    stroke(context, "rgba(4, 10, 9, 0.42)", 3, () => {
      context.moveTo(from.x, from.y);
      context.lineTo(from.x + between(random, -26, 26), from.y + between(random, 8, 34));
    });
  }
  context.restore();
  for (let index = 0; index < 4; index++)
    fill(context, "rgba(190, 214, 194, 0.3)", () => {
      const angle = between(random, 2.6, 4.8);
      const far = between(random, 34, 68);
      traceOval(
        context,
        { x: Math.cos(angle) * far, y: Math.sin(angle) * far },
        ...([between(random, 4, 11), between(random, 1.5, 3.5), angle + 1.5, 0] as const),
      );
    });
}

/** Rings of small waves around a thing in the water. */
function paintWaterRings(context: Context): void {
  for (const [radius, clear] of [
    [66, 0.4],
    [80, 0.26],
    [93, 0.14],
  ] as const) {
    stroke(context, `rgba(150, 184, 168, ${String(clear)})`, 2.6, () => {
      context.arc(0, 0, radius, 2.5, 5.3);
    });
    stroke(context, `rgba(150, 184, 168, ${String(clear * 0.5)})`, 2, () => {
      context.arc(0, 0, radius - 5, -0.5, 1.7);
    });
  }
}

export function paintEchoThings(): HTMLCanvasElement {
  return paintCaveSheet(1.2, [
    ...[41, 58, 73].map((seed) => (context: Context) => {
      paintRock(context, seed);
    }),
    (context) => {
      paintCrystal(context, false);
    },
    (context) => {
      paintCrystal(context, true);
    },
    paintWaterRings,
  ]);
}

/** The lights over the dark. */
export function paintEchoLights(): HTMLCanvasElement {
  return paintCaveSheet(0.8, [
    (context) => {
      paintSpot(context, 98, [
        coldLight(0.9),
        coldLight(0.42),
        coldLight(0.16),
        coldLight(0.04),
        coldLight(0),
      ]);
    },
    paintSoftRing,
    // Two eyes that shine in the dark.
    (context) => {
      for (const side of [-1, 1]) {
        const at = { x: side * 46, y: 0 };
        paintSpot(
          context,
          46,
          ["rgba(255, 214, 120, 0.5)", "rgba(240, 170, 70, 0.16)", "rgba(240, 170, 70, 0)"],
          at,
        );
        fill(context, "rgba(255, 240, 190, 1)", () => {
          traceOval(context, at, 21, 25, 0, 0);
        });
        fill(context, "rgba(40, 20, 0, 1)", () => {
          traceOval(context, { x: at.x, y: 5 }, 7, 13, 0, 0);
        });
      }
    },
    // The wet edge of a rock: a bow of light at its top left.
    (context) => {
      for (const [wide, clear] of [
        [14, 0.12],
        [8, 0.25],
        [3, 0.6],
      ] as const)
        stroke(context, coldLight(clear, 82), wide, () => {
          context.arc(0, 0, 80, 3.3, 4.75);
        });
      paintSpot(context, 13, [coldLight(0.9, 92), coldLight(0.2), coldLight(0)], {
        x: -52,
        y: -56,
      });
    },
    // A wave of the olm: a bow that opens to its tail. It is pale pink: it hurts.
    (context) => {
      for (const [wide, clear] of [
        [18, 0.1],
        [10, 0.24],
        [4, 0.7],
      ] as const)
        stroke(context, hsl(340, 60, 80, clear), wide, () => {
          context.moveTo(-60, -84);
          context.quadraticCurveTo(76, 0, -60, 84);
        });
    },
  ]);
}

/** The size of the picture of the olm, in units of the field. Its head is at the right. */
export const OLM_PICTURE = { wide: 520, high: 150 };

/** The place on the back of the olm, from its head (0) to the tip of its tail (1), and half its width there. */
function olmAt(part: number): Point & { half: number } {
  const half = part < 0.1 ? 21 + part * 40 : 25 * (1 - ((part - 0.1) / 0.9) ** 2.2) + 3;
  return { x: 215 - part * 440, y: Math.sin(part * 8.5) * 20 * part ** 0.7, half };
}

/** The olm from above: a long pale body, a flat blunt head with no eyes, red tufts of gills, four thin legs. */
export function paintOlm(context: Context): void {
  const steps = Array.from({ length: 60 }, (_, index) => olmAt(index / 59));
  const body = (grow: number, shift: Point) => {
    for (const { x, y, half } of steps) context.lineTo(x + shift.x, y - half - grow + shift.y);
    for (const { x, y, half } of steps.toReversed())
      context.lineTo(x + shift.x, y + half + grow + shift.y);
    context.closePath();
  };
  // Its shadow on the ground of the lake.
  fill(context, "rgba(2, 8, 8, 0.4)", () => {
    body(5, { x: 10, y: 16 });
  });
  const skin = (lightness: number, clear = 1) => hsl(24, 24, lightness, clear);
  for (const [part, turn] of [
    [0.2, 0.5],
    [0.58, 0.35],
  ] as const)
    for (const side of [-1, 1]) {
      const { x, y, half } = olmAt(part);
      stroke(context, skin(56), 9, () => {
        context.moveTo(x, y + side * half * 0.8);
        context.quadraticCurveTo(
          x - 6,
          y + side * (half + 16),
          x - 26 * turn - 10,
          y + side * (half + 26),
        );
      });
    }
  // The gills: red feathers behind its head.
  for (const side of [-1, 1])
    for (const [turn, long] of [
      [0.5, 30],
      [0.95, 34],
      [1.4, 27],
    ] as const) {
      const from = { x: 176, y: side * 19 };
      const to = {
        x: from.x - Math.sin(turn + 0.5) * long * 1.1,
        y: from.y + side * Math.cos(turn - 0.5) * long,
      };
      for (const [color, wide] of [
        ["rgba(120, 24, 22, 0.55)", 13],
        ["rgba(196, 52, 40, 0.95)", 7],
        ["rgba(236, 120, 92, 0.9)", 2.5],
      ] as const)
        stroke(context, color, wide, () => {
          context.moveTo(from.x, from.y);
          context.quadraticCurveTo(from.x - 4, to.y, to.x, to.y);
        });
    }
  fill(context, skin(70), () => {
    body(0, { x: 0, y: 0 });
  });
  context.save();
  context.beginPath();
  body(0, { x: 0, y: 0 });
  context.clip();
  // The body is round: light along its upper side, shade along the lower side.
  for (const [shift, wide, color] of [
    [0.62, 20, "rgba(60, 40, 34, 0.32)"],
    [0.95, 14, "rgba(36, 26, 24, 0.4)"],
    [-0.45, 13, "rgba(255, 244, 226, 0.45)"],
    [-0.5, 5, "rgba(255, 250, 238, 0.5)"],
  ] as const)
    stroke(context, color, wide, () => {
      for (const { x, y, half } of steps) context.lineTo(x, y + half * shift);
    });
  // The folds of its skin.
  for (let index = 8; index < 50; index += 3) {
    const { x, y, half } = steps[index] ?? { x: 0, y: 0, half: 0 };
    stroke(context, "rgba(110, 74, 62, 0.2)", 3, () => {
      context.moveTo(x + 3, y - half);
      context.quadraticCurveTo(x - 6, y, x + 3, y + half);
    });
  }
  context.restore();
  // The flat head, with a wide mouth and two pale spots where its eyes were.
  fill(context, glow(context, { x: 200, y: -10 }, 0, 58, [skin(84), skin(71), skin(52)]), () => {
    traceOval(context, { x: 208, y: 0 }, 38, 26, 0, 0);
  });
  stroke(context, "rgba(96, 48, 42, 0.7)", 3, () => {
    context.moveTo(226, -19);
    context.quadraticCurveTo(250, 0, 226, 19);
  });
  for (const side of [-1, 1])
    fill(context, "rgba(140, 98, 86, 0.45)", () => {
      context.arc(212, side * 12, 3.4, 0, FULL);
    });
}

/** The picture on the sign: a crystal that shines. */
export function paintCrystalSign(context: Context): void {
  context.save();
  context.scale(0.34, 0.34);
  paintCrystal(context, true);
  context.restore();
}

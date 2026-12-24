import { coldLight, paintCaveSheet, paintSoftRing, paintSpot } from "./cave-sheet.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, blob, hsl, type Point } from "./paint-shapes.ts";

/**
 * The painted pictures of the glowing curtain (`curtain-view.ts`), from above: the threads with their beads of glue, the
 * cord, the larvae, the big larva, the midge and the firefly in the glue, and the light. The threads trail up in the
 * picture: their beads get smaller and darker there, because they hang deeper.
 */
type Context = CanvasRenderingContext2D;

export const CURTAIN_FRAMES = {
  ...{ threadA: 0, threadB: 1, threadC: 2, cord: 3, larva: 4, mother: 5, midge: 6, firefly: 7 },
  ...{ flyer: 8, smear: 9 },
} as const;
export const CURTAIN_FRAME_COUNT = 10;
export const CURTAIN_LIGHTS = { spot: 0, ring: 1, star: 2, warm: 3 } as const;
export const CURTAIN_LIGHT_COUNT = 4;

/** Glue: a pale teal green, never cream white (the color of the stones of Seven). */
const glue = (lightness: number, clear: number) => hsl(140, 30, lightness, clear);

/** Two threads: from the cord at the bottom of the picture up to their ends. */
function paintThreads(context: Context, seed: number): void {
  const random = cosmeticRandom(seed);
  for (const x of [-48, 46]) {
    const long = between(random, 138, 192);
    const bend = between(random, -16, 16);
    const at = (part: number): Point => ({
      x: x + bend * Math.sin(part * 2.6) + between(random, -1, 1),
      y: 97 - part * long,
    });
    const line = context.createLinearGradient(0, 97, 0, 97 - long);
    line.addColorStop(0, glue(76, 0.85));
    line.addColorStop(1, glue(44, 0.15));
    const points = Array.from({ length: 12 }, (_, index) => at(index / 11));
    stroke(context, line, 5, () => {
      for (const point of points) context.lineTo(point.x, point.y);
    });
    // The beads: large and light near the cord, small and dark at the far end.
    const beads = 6;
    for (let index = 0; index < beads; index++) {
      const part = (index + between(random, 0.25, 0.75)) / beads;
      const place = at(part);
      const size = (17 - part * 10) * between(random, 0.8, 1.2);
      const clear = 0.95 - part * 0.55;
      context.save();
      context.translate(place.x, place.y);
      // The picture is more high than wide in the field: the beads get round again.
      context.scale(1.35, 0.68);
      paintSpot(context, size * 1.9, [glue(70, 0.35 * clear), glue(60, 0)]);
      fill(
        context,
        glow(context, { x: -size * 0.3, y: -size * 0.35 }, 0, size * 1.3, [
          glue(90, clear),
          glue(68 - part * 18, clear),
          glue(38 - part * 10, clear * 0.9),
        ]),
        () => {
          context.arc(0, 0, size, 0, FULL);
        },
      );
      context.restore();
    }
  }
}

function paintCord(context: Context): void {
  const random = cosmeticRandom(71);
  for (const [y, wide, clear, light] of [
    [5, 15, 0.3, 20],
    [0, 9, 0.8, 50],
    [-3, 3.5, 0.8, 78],
  ] as const)
    stroke(context, glue(light, clear), wide, () => {
      for (let x = -102; x <= 102; x += 12)
        context.lineTo(x, y + 31 - (x / 100) ** 2 * 77 + between(random, -3, 3));
    });
}

/** The rings of a larva from its tail to its head, along a soft curve. */
function paintWorm(
  context: Context,
  places: readonly (Point & { size: number })[],
  tone: { hue: number; saturation: number; lightness: number },
): void {
  for (const { x, y, size } of places)
    fill(context, "rgba(3, 8, 7, 0.3)", () => {
      context.arc(x + size * 0.3, y + size * 0.4, size * 1.05, 0, FULL);
    });
  for (const { x, y, size } of places)
    fill(
      context,
      glow(context, { x: x - size * 0.4, y: y - size * 0.4 }, 0, size * 1.6, [
        hsl(tone.hue, tone.saturation, tone.lightness + 22, 0.97),
        hsl(tone.hue, tone.saturation, tone.lightness, 0.96),
        hsl(tone.hue, tone.saturation, tone.lightness - 26, 0.95),
      ]),
      () => {
        context.arc(x, y, size, 0, FULL);
      },
    );
}

/** A dark shining head with two feelers and two small eyes. It looks down to Seven. */
function paintHead(context: Context, { x, y }: Point, size: number): void {
  fill(
    context,
    glow(context, { x: x - size * 0.4, y: y - size * 0.4 }, 0, size * 1.5, [
      "#8a7256",
      "#4f3c2a",
      "#23180f",
    ]),
    () => {
      traceOval(context, { x, y }, size * 0.92, size, 0, 0);
    },
  );
  for (const side of [-1, 1]) {
    fill(context, "#e8efd2", () => {
      context.arc(x + side * size * 0.42, y + size * 0.35, size * 0.26, 0, FULL);
    });
    fill(context, "#15100a", () => {
      context.arc(x + side * size * 0.38, y + size * 0.44, size * 0.14, 0, FULL);
    });
    stroke(context, "#4f3c2a", size * 0.16, () => {
      context.moveTo(x + side * size * 0.4, y + size * 0.8);
      context.quadraticCurveTo(
        ...([
          x + side * size * 0.7,
          y + size * 1.3,
          x + side * size * 1.05,
          y + size * 1.25,
        ] as const),
      );
    });
  }
}

function paintLarva(context: Context): void {
  const places = Array.from({ length: 9 }, (_, index) => {
    const part = index / 8;
    return {
      x: Math.sin(part * 4.4) * 15,
      y: -68 + part * 112,
      size: 17 + Math.sin(part * 2.6) * 9,
    };
  });
  paintWorm(context, places, { hue: 118, saturation: 24, lightness: 58 });
  // The lamp in its tail shines through its skin.
  paintSpot(context, 46, [hsl(120, 80, 92, 0.95), hsl(120, 60, 74, 0.6), hsl(120, 50, 60, 0)], {
    x: 3,
    y: -56,
  });
  paintHead(context, { x: -14, y: 58 }, 19);
}

function paintMother(context: Context): void {
  const places = Array.from({ length: 13 }, (_, index) => {
    const part = index / 12;
    return {
      x: -74 + part * 142,
      y: -14 + Math.sin(part * 5) * 13,
      size: 20 + Math.sin(part * 3) * 13,
    };
  });
  paintWorm(context, places, { hue: 96, saturation: 22, lightness: 54 });
  for (const index of [1, 4, 7, 10]) {
    const { x, y, size } = places[index] ?? { x: 0, y: 0, size: 10 };
    paintSpot(
      context,
      size * 1.1,
      [hsl(110, 80, 92, 0.9), hsl(115, 60, 72, 0.45), hsl(120, 50, 60, 0)],
      { x, y: y - 3 },
    );
  }
  // Her head bends down to Seven.
  paintHead(context, { x: 74, y: 24 }, 24);
}

/** A drop of glue that holds something: seen through it, the insect. */
function inGlue(context: Context, insect: () => void): void {
  const random = cosmeticRandom(18);
  const shape = blob(random, { x: 0, y: 0 }, 76, 0.09, 11);
  fill(
    context,
    glow(context, { x: 0, y: 0 }, 0, 80, [glue(40, 0.4), glue(46, 0.5), glue(66, 0.72)]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  insect();
  fill(
    context,
    glow(context, { x: -30, y: -34 }, 0, 60, [glue(92, 0.6), glue(80, 0.14), glue(70, 0)]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
}

/** A small midge from above: two clear wings, a thin body, long legs. */
function paintMidge(context: Context, spread: number): void {
  stroke(context, "rgba(34, 30, 26, 0.9)", 3.5, () => {
    for (const side of [-1, 1])
      for (const [from, x, y] of [
        [-14, 46, -40],
        [0, 54, 4],
        [12, 40, 44],
      ] as const) {
        context.moveTo(0, from);
        context.quadraticCurveTo(side * x * 0.7, y - 10, side * x, y);
      }
  });
  for (const side of [-1, 1])
    fill(context, "rgba(196, 214, 204, 0.78)", () => {
      traceOval(context, { x: side * 25, y: 10 }, 13, 38, -side * spread, 0);
    });
  fill(context, glow(context, { x: -6, y: -14 }, 0, 50, ["#8d7f72", "#4d433b", "#211b17"]), () => {
    traceOval(context, { x: 0, y: 14 }, 10, 34, 0, 0);
    traceOval(context, { x: 0, y: -22 }, 13, 14, 0, 0);
    traceOval(context, { x: 0, y: -42 }, 10, 10, 0, 0);
  });
  for (const side of [-1, 1])
    fill(context, "#eee9d8", () => {
      context.arc(side * 6, -46, 5, 0, FULL);
    });
}

function paintFirefly(context: Context): void {
  for (const side of [-1, 1])
    fill(
      context,
      glow(context, { x: side * 14, y: -8 }, 0, 60, ["#5c4a3a", "#33281f", "#1a130e"]),
      () => {
        traceOval(context, { x: side * 14, y: 0 }, 17, 38, -side * 0.16, 0);
      },
    );
  fill(context, glow(context, { x: -5, y: -44 }, 0, 26, ["#d5674b", "#93341f", "#4d150c"]), () => {
    traceOval(context, { x: 0, y: -38 }, 20, 15, 0, 0);
  });
  paintSpot(
    context,
    50,
    ["#fff3b8", "#ffc24a", "rgba(255, 150, 30, 0.45)", "rgba(255, 130, 20, 0)"],
    {
      x: 0,
      y: 40,
    },
  );
}

/** What is left on the floor of threads that fell: a wet line with some flat drops. */
function paintSmear(context: Context): void {
  const random = cosmeticRandom(29);
  stroke(context, glue(46, 0.5), 5, () => {
    context.moveTo(-90, 10);
    context.bezierCurveTo(-40, -34, 20, 46, 88, -8);
  });
  for (let index = 0; index < 9; index++) {
    const at = { x: between(random, -80, 80), y: between(random, -26, 30) };
    const size = between(random, 5, 14);
    fill(context, glow(context, at, 0, size, [glue(64, 0.6), glue(44, 0.5), glue(36, 0)]), () => {
      traceOval(context, at, size, size * 0.8, 0, 0);
    });
  }
}

export function paintCurtainThings(): HTMLCanvasElement {
  return paintCaveSheet(1, [
    ...[5, 16, 27].map((seed) => (context: Context) => {
      paintThreads(context, seed);
    }),
    paintCord,
    paintLarva,
    paintMother,
    (context) => {
      inGlue(context, () => {
        context.save();
        context.rotate(0.5);
        paintMidge(context, 0.7);
        context.restore();
      });
    },
    (context) => {
      inGlue(context, () => {
        context.save();
        context.rotate(-0.4);
        paintFirefly(context);
        context.restore();
      });
    },
    (context) => {
      paintMidge(context, 1.15);
    },
    paintSmear,
  ]);
}

export function paintCurtainLights(): HTMLCanvasElement {
  return paintCaveSheet(0.8, [
    (context) => {
      paintSpot(context, 98, [
        ...[coldLight(0.8), coldLight(0.36), coldLight(0.15), coldLight(0.05)],
        ...[coldLight(0.015), coldLight(0)],
      ]);
    },
    paintSoftRing,
    (context) => {
      paintSpot(context, 70, [coldLight(1, 95), coldLight(0.55, 84), coldLight(0.1), coldLight(0)]);
    },
    (context) => {
      paintSpot(context, 98, [
        "rgba(255, 196, 96, 0.85)",
        "rgba(240, 150, 50, 0.35)",
        "rgba(220, 120, 30, 0.1)",
        "rgba(220, 120, 30, 0)",
      ]);
    },
  ]);
}

/** The picture on the sign: a free midge. */
export function paintMidgeSign(context: Context): void {
  context.save();
  context.scale(0.5, 0.5);
  context.rotate(0.35);
  paintMidge(context, 1.1);
  context.restore();
}

import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlade, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, blade, blob, hsl, type Point } from "./paint-shapes.ts";

/**
 * The painted pictures of the cocoons that hang in the cave (`hanging-cocoons-view.ts`), side by side on one sheet: two
 * closed cocoons, a torn one, what shows through the silk (a warm light, a dark knot of spiderlings, a kicking leg, a fat
 * larva), and what comes out. The silk is a dull grey-olive: cream is the color of the stones of Seven. The light is apricot:
 * gold is the color of the pollen.
 */

type Context = CanvasRenderingContext2D;

export const COCOON_FRAMES = {
  silk: 0,
  torn: 2,
  light: 3,
  knot: 4,
  leg: 5,
  shape: 6,
  shadow: 7,
  scrap: 8,
  fly: 9,
  wing: 10,
  spark: 11,
  strand: 12,
  larva: 13,
  ring: 14,
} as const;
export const COCOON_FRAME_COUNT = 15;
/** Half the side of a picture, in field units. */
export const COCOON_HALF = 84;
const SIDE = COCOON_HALF * 2;
const MIDDLE: Point = { x: 0, y: 0 };

/** The outline of a cocoon: a spindle, fat in its middle, with a neck of silk at its top. */
function traceSpindle(context: Context, wide: number, high: number): void {
  context.moveTo(-5, -high - 12);
  context.bezierCurveTo(-8, -high * 0.8, -wide * 1.06, -high * 0.72, -wide, high * 0.08);
  context.bezierCurveTo(-wide * 0.94, high * 0.72, -wide * 0.34, high * 0.98, 0, high);
  context.bezierCurveTo(wide * 0.34, high * 0.98, wide * 0.94, high * 0.72, wide, high * 0.08);
  context.bezierCurveTo(wide * 1.06, -high * 0.72, 8, -high * 0.8, 5, -high - 12);
  context.closePath();
}

/** Bands of silk around a cocoon. They bow down in its middle: it is round. */
function windings(
  context: Context,
  random: () => number,
  wide: number,
  high: number,
  count: number,
): void {
  for (let index = 0; index < count; index++) {
    const y = between(random, -high * 1.02, high * 0.98);
    const slant = between(random, -20, 20);
    const bow = between(random, 7, 18);
    const lit = random() < 0.62;
    const color = lit
      ? hsl(82, 10, between(random, 58, 71), between(random, 0.2, 0.55))
      : hsl(110, 12, between(random, 16, 26), between(random, 0.2, 0.42));
    stroke(context, color, between(random, 0.7, 2.6), () => {
      context.moveTo(-wide * 1.1, y - slant);
      context.quadraticCurveTo(0, y + bow, wide * 1.1, y + slant);
    });
  }
}

function paintSilk(context: Context, seed: number): void {
  const random = cosmeticRandom(seed);
  const [wide, high] = [40, 62];
  // Loose threads stand off its sides.
  for (let index = 0; index < 15; index++) {
    const side = random() < 0.5 ? -1 : 1;
    const y = between(random, -40, 46);
    const far = between(random, 5, 15);
    stroke(context, hsl(90, 9, 62, 0.34), between(random, 0.6, 1.2), () => {
      context.moveTo(side * wide * 0.8, y);
      context.quadraticCurveTo(side * (wide + far), y + 5, side * wide * 0.72, y + 19);
    });
  }
  const colors = [hsl(78, 11, 63), hsl(88, 11, 48), hsl(110, 13, 29), hsl(130, 15, 17)];
  fill(context, glow(context, { x: -14, y: -20 }, 0, 88, colors), () => {
    traceSpindle(context, wide, high);
  });
  context.save();
  context.beginPath();
  traceSpindle(context, wide, high);
  context.clip();
  windings(context, random, wide, high, 54);
  // The shade at its bottom right gives it its round volume.
  const shade = context.createLinearGradient(-20, -34, 42, 40);
  shade.addColorStop(0.45, "rgba(8, 14, 12, 0)");
  shade.addColorStop(1, "rgba(8, 14, 12, 0.62)");
  fill(context, shade, () => {
    context.rect(-COCOON_HALF, -COCOON_HALF, SIDE, SIDE);
  });
  fill(
    context,
    glow(context, { x: -17, y: -27 }, 0, 24, [
      "rgba(214, 219, 196, 0.4)",
      "rgba(214, 219, 196, 0)",
    ]),
    () => {
      context.arc(-17, -27, 24, 0, FULL);
    },
  );
  context.restore();
}

/** The empty skin: its silk hangs open like a torn sock. */
function paintTorn(context: Context): void {
  const random = cosmeticRandom(3313);
  fill(context, hsl(120, 14, 9), () => {
    traceOval(context, { x: 0, y: 6 }, 30, 44, 0, 0);
  });
  for (const side of [-1, 1] as const) {
    const colors = [hsl(88, 10, side < 0 ? 54 : 38), hsl(120, 12, side < 0 ? 28 : 17)];
    fill(context, glow(context, { x: side * 16 - 8, y: -20 }, 0, 74, colors), () => {
      context.moveTo(0, -74);
      context.bezierCurveTo(side * 12, -50, side * 48, -44, side * 43, 6);
      context.bezierCurveTo(side * 42, 34, side * 34, 48, side * 27, 60);
      context.lineTo(side * 21, 40);
      context.lineTo(side * 13, 55);
      context.bezierCurveTo(side * 22, 20, side * 25, -12, 0, -48);
      context.closePath();
    });
    for (let index = 0; index < 13; index++) {
      const y = between(random, -44, 44);
      stroke(context, hsl(88, 10, between(random, 48, 66), 0.36), between(random, 0.7, 1.7), () => {
        context.moveTo(side * 23, y);
        context.quadraticCurveTo(side * 33, y + 8, side * 41, y + between(random, -4, 6));
      });
    }
    for (let index = 0; index < 6; index++) {
      const x = side * between(random, 7, 28);
      stroke(context, hsl(90, 9, 58, 0.55), between(random, 0.7, 1.4), () => {
        context.moveTo(x, between(random, 36, 50));
        context.quadraticCurveTo(x + between(random, -7, 7), 62, x + between(random, -9, 9), 76);
      });
    }
  }
}

/** A dark knot of spiderlings with its folded legs, soft, as through a cloth. */
function paintKnot(context: Context): void {
  const random = cosmeticRandom(77);
  fill(
    context,
    glow(context, { x: 0, y: 4 }, 0, 42, [
      "rgba(20, 9, 13, 0.75)",
      "rgba(20, 9, 13, 0.5)",
      "rgba(20, 9, 13, 0)",
    ]),
    () => {
      context.arc(0, 4, 42, 0, FULL);
    },
  );
  for (const [x, y, size] of [
    [-10, -12, 11],
    [11, -4, 12],
    [-7, 14, 13],
    [12, 23, 9],
  ] as const) {
    for (let leg = 0; leg < 6; leg++) {
      const angle = (leg / 6) * FULL + between(random, -0.2, 0.2);
      const out = { x: Math.cos(angle), y: Math.sin(angle) };
      stroke(context, "rgba(17, 7, 11, 0.8)", 2.6, () => {
        context.moveTo(x, y);
        context.quadraticCurveTo(
          x + out.x * size * 1.7 - out.y * 6,
          y + out.y * size * 1.7 + out.x * 6,
          x + out.x * size * 1.9,
          y + out.y * size * 1.9,
        );
      });
    }
    fill(context, "rgba(17, 7, 11, 0.9)", () => {
      traceOval(context, { x, y }, size, size * 0.86, 0, 0);
    });
    // Tiny eyes look out.
    for (const side of [-1, 1]) {
      fill(context, "rgba(235, 122, 126, 0.95)", () => {
        context.arc(x + side * 3.4, y - 1, 1.7, 0, FULL);
      });
    }
  }
}

/** A dark leg that kicks through the silk: its root at the left, its claw at the right. */
function paintLeg(context: Context): void {
  for (const [color, wide] of [
    [hsl(345, 26, 8), 9],
    [hsl(350, 26, 19), 4],
  ] as const) {
    stroke(context, color, wide, () => {
      context.moveTo(-62, 10);
      context.quadraticCurveTo(-26, -34, 0, -22);
      context.quadraticCurveTo(34, -8, 58, 30);
    });
  }
  for (let hair = 0; hair < 9; hair++) {
    const x = -44 + hair * 11;
    stroke(context, hsl(345, 26, 10, 0.8), 1.4, () => {
      context.moveTo(x, -20);
      context.lineTo(x + 4, -33);
    });
  }
}

/** The fat larva of a ladybug, curled: as a soft dark shape, or in its colors. */
function paintLarva(context: Context, plain: boolean): void {
  const parts = Array.from({ length: 8 }, (_, index) => {
    const along = index / 7;
    const size = 17 * Math.sin(Math.PI * (0.2 + along * 0.7)) + 3;
    return { x: -40 + along * 80, y: plain ? 15 * Math.cos(along * Math.PI * 1.1) : 0, size };
  });
  if (!plain) {
    for (const [index, { x }] of parts.entries()) {
      if (index < 4 || index > 6) continue;
      for (const side of [-1, 1]) {
        stroke(context, hsl(220, 12, 13), 4, () => {
          context.moveTo(x, side * 8);
          context.quadraticCurveTo(x + 6, side * 24, x + 13, side * 28);
        });
      }
    }
  }
  for (const [index, { x, y, size }] of parts.entries()) {
    const color = plain
      ? "rgba(24, 27, 34, 0.62)"
      : glow(context, { x: x - 4, y: y - 7 }, 0, size * 1.6, [hsl(215, 15, 43), hsl(222, 18, 17)]);
    fill(context, color, () => {
      traceOval(context, { x, y }, 9.4, size, 0, 0);
    });
    if (plain || index === 7) continue;
    // The orange spots of the larva of a seven-spot ladybug.
    for (const side of [-1, 1]) {
      const bright = index === 1 || index === 4;
      fill(context, bright ? hsl(20, 82, 55) : hsl(222, 16, 32), () => {
        context.arc(x, side * size * 0.52, bright ? 3.6 : 2.2, 0, FULL);
      });
    }
  }
  if (plain) return;
  for (const side of [-1, 1]) {
    fill(context, "#f3ece4", () => {
      context.arc(42, side * 5.4, 4, 0, FULL);
    });
    fill(context, "#16131b", () => {
      context.arc(43.4, side * 5, 2.2, 0, FULL);
    });
  }
}

/** A firefly from above, its head to the right, its lamp at the left. Its wings are pictures of their own. */
function paintFly(context: Context): void {
  fill(
    context,
    glow(context, { x: -30, y: 0 }, 0, 44, [
      "rgba(255, 176, 112, 0.8)",
      "rgba(248, 138, 72, 0.3)",
      "rgba(248, 138, 72, 0)",
    ]),
    () => {
      context.arc(-30, 0, 44, 0, FULL);
    },
  );
  fill(context, glow(context, { x: -34, y: -5 }, 0, 26, ["#ffe2c4", "#f79a58", "#c8622f"]), () => {
    traceOval(context, { x: -29, y: 0 }, 23, 17, 0, 0);
  });
  for (const x of [-37, -27, -17]) {
    stroke(context, "rgba(140, 62, 30, 0.45)", 1.8, () => {
      context.moveTo(x, -15);
      context.quadraticCurveTo(x - 4, 0, x, 15);
    });
  }
  for (const side of [-1, 1]) {
    fill(
      context,
      glow(context, { x: 0, y: side * 8 - 8 }, 0, 34, [hsl(24, 34, 41), hsl(16, 40, 15)]),
      () => {
        traceOval(context, { x: 3, y: side * 9 }, 26, 10.5, side * 0.07, 0);
      },
    );
  }
  fill(context, glow(context, { x: 30, y: -6 }, 0, 24, ["#e88d5c", "#97402b"]), () => {
    traceOval(context, { x: 32, y: 0 }, 13, 17, 0, 0);
  });
  for (const side of [-1, 1]) {
    fill(context, "#f6eee6", () => {
      context.arc(42, side * 8, 7, 0, FULL);
    });
    fill(context, "#1a1420", () => {
      context.arc(44.6, side * 7.4, 3.9, 0, FULL);
    });
    stroke(context, hsl(16, 38, 16), 2.4, () => {
      context.moveTo(46, side * 4);
      context.quadraticCurveTo(62, side * 8, 68, side * 20);
    });
  }
}

const softDisc = (context: Context, radius: number, colors: string[]) => {
  fill(context, glow(context, MIDDLE, 0, radius, colors), () => {
    context.arc(0, 0, radius, 0, FULL);
  });
};

/** All pictures side by side. */
export function paintHangingCocoons(): HTMLCanvasElement {
  const pictures: [number, (context: Context) => void][] = [
    [
      COCOON_FRAMES.silk,
      (context) => {
        paintSilk(context, 1201);
      },
    ],
    [
      COCOON_FRAMES.silk + 1,
      (context) => {
        paintSilk(context, 5417);
      },
    ],
    [COCOON_FRAMES.torn, paintTorn],
    [
      COCOON_FRAMES.light,
      (context) => {
        softDisc(context, 82, [
          "rgba(255, 206, 160, 0.95)",
          "rgba(253, 172, 108, 0.56)",
          "rgba(246, 150, 92, 0.19)",
          "rgba(242, 142, 86, 0.055)",
          "rgba(240, 138, 82, 0.012)",
          "rgba(240, 138, 82, 0)",
        ]);
      },
    ],
    [COCOON_FRAMES.knot, paintKnot],
    [COCOON_FRAMES.leg, paintLeg],
    [
      COCOON_FRAMES.shape,
      (context) => {
        paintLarva(context, true);
      },
    ],
    [
      COCOON_FRAMES.shadow,
      (context) => {
        softDisc(context, 82, ["rgba(4, 7, 6, 0.7)", "rgba(4, 7, 6, 0.42)", "rgba(4, 7, 6, 0)"]);
      },
    ],
    [
      COCOON_FRAMES.scrap,
      (context) => {
        fill(context, hsl(92, 10, 52, 0.9), () => {
          traceBlob(context, blob(cosmeticRandom(31), MIDDLE, 54, 0.5, 9, 0.45), 0);
        });
        fill(context, hsl(82, 10, 68, 0.6), () => {
          traceBlob(context, blob(cosmeticRandom(32), { x: -8, y: -6 }, 34, 0.5, 8, 0.4), 0);
        });
      },
    ],
    [COCOON_FRAMES.fly, paintFly],
    [
      COCOON_FRAMES.wing,
      (context) => {
        // Its root is in the middle of the picture. It points up.
        fill(context, "rgba(196, 214, 200, 0.42)", () => {
          traceBlade(context, blade(MIDDLE, -Math.PI / 2, 76, 6, 40, 0), 0);
        });
        stroke(context, "rgba(232, 240, 226, 0.45)", 1.6, () => {
          context.moveTo(0, 0);
          context.quadraticCurveTo(-8, -36, 0, -72);
        });
      },
    ],
    [
      COCOON_FRAMES.spark,
      (context) => {
        softDisc(context, 80, [
          "rgba(240, 255, 226, 1)",
          "rgba(166, 236, 140, 0.8)",
          "rgba(104, 204, 118, 0.26)",
          "rgba(104, 204, 118, 0)",
        ]);
      },
    ],
    [
      COCOON_FRAMES.strand,
      (context) => {
        const random = cosmeticRandom(9);
        for (let index = 0; index < 7; index++) {
          const [from, to] = [between(random, -28, 28), between(random, -28, 28)];
          stroke(context, hsl(95, 10, between(random, 48, 68), 0.7), between(random, 6, 11), () => {
            context.moveTo(-COCOON_HALF - 8, from);
            context.bezierCurveTo(-28, to, 28, from, COCOON_HALF + 8, to);
          });
        }
      },
    ],
    [
      COCOON_FRAMES.larva,
      (context) => {
        paintLarva(context, false);
      },
    ],
    [
      COCOON_FRAMES.ring,
      (context) => {
        const ring = context.createRadialGradient(0, 0, 58, 0, 0, 82);
        ring.addColorStop(0, "rgba(150, 226, 140, 0)");
        ring.addColorStop(0.72, "rgba(176, 240, 156, 0.36)");
        ring.addColorStop(1, "rgba(120, 212, 128, 0)");
        fill(context, ring, () => {
          context.arc(0, 0, 82, 0, FULL);
        });
      },
    ],
  ];
  return canvasOf(SIDE * COCOON_FRAME_COUNT, SIDE, 1.6, (context) => {
    for (const [frame, paint] of pictures) {
      context.save();
      context.translate((frame + 0.5 - COCOON_FRAME_COUNT / 2) * SIDE, 0);
      context.beginPath();
      context.rect(-COCOON_HALF, -COCOON_HALF, SIDE, SIDE);
      context.clip();
      paint(context);
      context.restore();
    }
  });
}

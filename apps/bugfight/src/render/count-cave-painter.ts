import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, hsl, type Point } from "./paint-shapes.ts";

// The stage of the Count (`count-marks-view.ts`), painted one time: the bridge of stone from which he hangs, the pillars of
// dripstone at the sides, whole and after each crash, and the soft picture of a bat for his shadow and for the flight of his
// death. The light comes from the top left. The stone is wet and dull: no edge is hard.

/** The size of each picture in field units. */
export const COUNT_BRIDGE = { width: 1080, height: 250 };
/** One pillar. The picture has three of them side by side: whole, cracked, broken. */
export const COUNT_PILLAR = { size: 250, states: 3 };
/** One bat of the shadow picture. The picture has three of them side by side: his open wings, his closed cape, a small bat. */
export const COUNT_SHADE = { width: 1000, height: 480 };

const p = (x: number, y: number): Point => ({ x, y });

/** Round stone in this outline: a base color, light at the top left, spots of wet rock. */
function paintStone(
  context: CanvasRenderingContext2D,
  random: () => number,
  outline: readonly Point[],
  middle: Point,
  size: number,
): void {
  const shape = () => {
    traceBlob(context, [...outline], 0);
  };
  fill(
    context,
    glow(context, p(middle.x - size * 0.3, middle.y - size * 0.34), 0, size * 1.25, [
      hsl(172, 7, 47),
      hsl(196, 9, 30),
      hsl(232, 16, 14),
    ]),
    shape,
  );
  context.save();
  context.beginPath();
  shape();
  context.clip();
  for (let dab = 0; dab < 150; dab++) {
    const at = p(
      middle.x + between(random, -1.6, 1.6) * size,
      middle.y + between(random, -1, 1) * size,
    );
    const lit = dab % 3 === 0;
    fill(context, lit ? hsl(150, 14, 66, 0.1) : hsl(230, 22, 9, 0.12), () => {
      traceOval(context, at, between(random, 3, 15), between(random, 2, 6), random() * 3, 0);
    });
  }
  context.restore();
}

/** Takes a little color away along the outline: a soft edge. */
function soften(context: CanvasRenderingContext2D, outline: readonly Point[]): void {
  context.save();
  context.globalCompositeOperation = "destination-out";
  for (const [width, alpha] of [
    [14, 0.16],
    [8, 0.25],
    [3, 0.4],
  ] as const)
    stroke(context, `rgba(0, 0, 0, ${String(alpha)})`, width, () => {
      traceBlob(context, [...outline], 0);
    });
  context.restore();
}

/** How thick the bridge is at `x`: thin in its middle, and never even. */
const bridgeAt = (x: number) => 1 - 0.34 * Math.cos((x / 505) * (Math.PI / 2)) ** 2;

/**
 * The bridge of stone: an arch of grown rock, seen from above. Boulders of dripstone grew together, with dark gaps between
 * them, and small dripstones hang at its lower edge.
 */
export function paintCountBridge(): HTMLCanvasElement {
  return canvasOf(COUNT_BRIDGE.width, COUNT_BRIDGE.height, 1.6, (context) => {
    const random = cosmeticRandom(8211);
    // The lumps of the rock: long ones behind, then round ones of all sizes that grew over them.
    const lumps = [
      ...Array.from({ length: 9 }, (_, index) => ({
        x: -416 + index * 104,
        wide: 92,
        high: 52,
        y: -34,
      })),
      ...Array.from({ length: 12 }, (_, index) => ({
        x: -462 + index * 84,
        wide: 60,
        high: 36,
        y: 4,
      })),
      ...Array.from({ length: 15 }, (_, index) => ({
        x: -440 + index * 62,
        wide: 34,
        high: 24,
        y: -28,
      })),
    ];
    const rocks = lumps.map(({ x, y, wide: broad, high: tall }) => {
      const thick = bridgeAt(x);
      const wide = broad * between(random, 0.7, 1.15);
      const high = tall * thick * between(random, 0.8, 1.15);
      const at = p(x + between(random, -20, 20), y * thick - 6 + between(random, -12, 12));
      const outline = Array.from({ length: 9 }, (_, index) => {
        const around = (2 * Math.PI * (index + between(random, -0.25, 0.25))) / 9;
        const far = between(random, 0.76, 1.14);
        return p(at.x + Math.cos(around) * wide * far, at.y + Math.sin(around) * high * far);
      });
      return { at, wide, high, outline };
    });
    // Its shadow on the floor, far below it.
    for (let step = 0; step < 5; step++)
      fill(context, hsl(230, 34, 4, 0.11), () => {
        for (const { at, wide, high } of rocks) {
          context.moveTo(at.x + wide * 1.1 + 10, at.y + 40);
          context.ellipse(
            at.x + 10,
            at.y + 40,
            wide * (0.95 + step * 0.07),
            high * (0.8 + step * 0.1),
            0,
            0,
            2 * Math.PI,
          );
        }
      });
    // Small dripstones hang over its edge.
    for (let drip = 0; drip < 23; drip++) {
      const x = -440 + drip * 40 + between(random, -14, 14);
      const long = between(random, 18, 40);
      const y = 30 * bridgeAt(x);
      fill(
        context,
        glow(context, p(x - 3, y), 0, long * 1.5, [
          hsl(180, 7, 42),
          hsl(200, 9, 25),
          hsl(230, 16, 12),
        ]),
        () => {
          context.moveTo(x - long * 0.4, y - 8);
          context.quadraticCurveTo(x - long * 0.1, y + long * 0.5, x + 1, y + long + 6);
          context.quadraticCurveTo(x + long * 0.18, y + long * 0.5, x + long * 0.4, y - 8);
          context.closePath();
        },
      );
    }
    for (const { at, wide, high, outline } of rocks) {
      fill(context, hsl(230, 24, 7, 0.36), () => {
        traceBlob(
          context,
          outline.map(({ x, y }) => p(x + 2, y + 5)),
          0,
        );
      });
      paintStone(context, random, outline, at, Math.max(wide, high));
      stroke(context, hsl(170, 12, 74, 0.2), 3, () => {
        context.ellipse(at.x, at.y, wide * 0.86, high * 0.84, 0, Math.PI * 1.02, Math.PI * 1.62);
      });
    }
    // The place where his feet hold on: polished by many winters.
    fill(context, hsl(170, 10, 70, 0.14), () => {
      traceOval(context, p(0, 8), 74, 15, 0, 0);
    });
  });
}

/** The three pictures of a pillar side by side: the whole stone, then with cracks, then with its top broken off. */
export function paintCountPillars(): HTMLCanvasElement {
  const { size, states } = COUNT_PILLAR;
  return canvasOf(size * states, size, 1.8, (context) => {
    for (let state = 0; state < states; state++) {
      context.save();
      context.translate((state - (states - 1) / 2) * size, 0);
      paintPillar(context, state);
      context.restore();
    }
  });
}

/** A dripstone from above: ring over ring up to its wet tip. */
function paintPillar(context: CanvasRenderingContext2D, hits: number): void {
  const random = cosmeticRandom(8231);
  const ring = (radius: number, x: number, y: number) =>
    Array.from({ length: 11 }, (_, index) => {
      const around = (2 * Math.PI * index) / 11;
      const far = radius * between(random, 0.82, 1.12);
      return p(x + Math.cos(around) * far, y + Math.sin(around) * far * 0.94);
    });
  // Its shadow falls to the bottom right.
  for (let step = 0; step < 6; step++)
    fill(context, hsl(262, 34, 5, 0.11), () => {
      traceOval(context, p(10 + step * 2, 13 + step * 2), 88 + step * 4, 82 + step * 4, 0, 0);
    });
  const levels = [86, 60, 38, 19].slice(0, hits === 2 ? 3 : 4);
  levels.forEach((radius, level) => {
    // Each level lies a little more to the top left: the tip comes to the light.
    const middle = p(-level * 3, -level * 5);
    const outline = ring(radius, middle.x, middle.y);
    fill(context, hsl(262, 26, 8, 0.34), () => {
      traceBlob(
        context,
        outline.map(({ x, y }) => p(x + 3.5, y + 5)),
        0,
      );
    });
    paintStone(context, random, outline, middle, radius);
    if (level === 0) soften(context, outline);
    stroke(context, hsl(170, 14, 76, 0.13), radius * 0.09, () => {
      context.arc(middle.x, middle.y, radius * 0.7, Math.PI * 1.02, Math.PI * 1.55);
    });
  });
  if (hits < 2) {
    // The wet tip.
    fill(context, hsl(168, 20, 84, 0.55), () => {
      traceOval(context, p(-13, -20), 6, 4, -0.5, 0);
    });
  } else {
    // The top broke off: a rough pale face of stone, and bits around the foot.
    fill(
      context,
      glow(context, p(-10, -12), 0, 34, [hsl(170, 8, 62), hsl(186, 8, 46), hsl(210, 10, 28)]),
      () => {
        traceBlob(context, ring(29, -5, -8), 0);
      },
    );
    for (let bit = 0; bit < 13; bit++) {
      const around = random() * 7;
      const far = between(random, 78, 108);
      const at = p(Math.cos(around) * far, Math.sin(around) * far);
      const radius = between(random, 4, 11);
      fill(context, hsl(262, 30, 6, 0.4), () => {
        traceOval(context, p(at.x + 2.5, at.y + 3.5), radius, radius * 0.8, around, 0);
      });
      fill(
        context,
        glow(context, p(at.x - 2, at.y - 3), 0, radius * 1.4, [
          hsl(172, 8, 54),
          hsl(196, 9, 34),
          hsl(232, 14, 16),
        ]),
        () => {
          traceOval(context, at, radius, radius * 0.8, around, 0);
        },
      );
    }
  }
  for (let crack = 0; crack < hits * 5; crack++) {
    let angle = crack * 1.31 + 0.4;
    let at = p(-6 + Math.cos(angle) * 14, -8 + Math.sin(angle) * 14);
    const points = [at];
    for (let part = 0; part < 5; part++) {
      angle += between(random, -0.6, 0.6);
      const step = between(random, 9, 16);
      at = p(at.x + Math.cos(angle) * step, at.y + Math.sin(angle) * step);
      points.push(at);
    }
    const trace = (off: number) => () => {
      points.forEach(({ x, y }, index) => {
        if (index === 0) context.moveTo(x + off, y + off);
        else context.lineTo(x + off, y + off);
      });
    };
    stroke(context, hsl(170, 12, 70, 0.35), 1.8, trace(1.6));
    stroke(context, hsl(262, 40, 6, 0.8), 2.6, trace(0));
  }
}

/** The outline of the right half of a bat with open wings, from its nose to its foot. */
const OPEN: readonly Point[] = [
  p(0, 120),
  p(34, 128),
  p(48, 84),
  p(130, 74),
  p(250, 92),
  p(370, 66),
  p(478, -28),
  p(420, -72),
  p(398, -140),
  p(330, -112),
  p(262, -166),
  p(206, -104),
  p(140, -112),
  p(62, -168),
  p(20, -130),
  p(0, -140),
];

/** The outline of the right half of the closed cape. */
const CLOSED: readonly Point[] = [
  p(0, 130),
  p(40, 150),
  p(62, 116),
  p(98, 92),
  p(108, 20),
  p(92, -70),
  p(44, -140),
  p(0, -180),
];

/** The outline of the right half of a small bat: its body is thin, its hem has deep bows. It must read at a small size. */
const SMALL: readonly Point[] = [
  p(0, 96),
  p(22, 120),
  p(74, 190),
  p(82, 60),
  p(120, 34),
  p(230, 120),
  p(340, 150),
  p(486, 40),
  p(440, -20),
  p(400, -150),
  p(330, -40),
  p(262, -62),
  p(220, -190),
  p(160, -56),
  p(92, -70),
  p(46, -190),
  p(0, -210),
];

/** The soft white pictures of a bat, side by side: his open wings, his closed cape, and a small bat. The shader gives them their color. */
export function paintCountShade(): HTMLCanvasElement {
  const { width, height } = COUNT_SHADE;
  return canvasOf(width * 3, height, 0.34, (context) => {
    [OPEN, CLOSED, SMALL].forEach((half, index) => {
      const middle = (index - 1) * width;
      const outline = [
        ...half.map(({ x, y }) => p(x, y)),
        ...[...half].reverse().map(({ x, y }) => p(-x, y)),
      ];
      const small = index === 2;
      // Many thin layers of different sizes: a soft edge without a filter. A small bat has a clear edge: it must read.
      for (let layer = 0; layer < 14; layer++) {
        const grow = small ? 1.05 - layer * 0.02 : 1.05 - layer * 0.032;
        fill(context, "rgba(255, 255, 255, 0.15)", () => {
          const points = outline.map(({ x, y }) => p(middle + x * grow, y * grow));
          if (!small) traceBlob(context, points, 0);
          else
            points.forEach(({ x, y }, at) => {
              if (at === 0) context.moveTo(x, y);
              else context.lineTo(x, y);
            });
        });
      }
    });
  });
}

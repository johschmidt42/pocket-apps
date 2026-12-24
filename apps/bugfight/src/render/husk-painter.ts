import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, fan, hsl, type Point } from "./paint-shapes.ts";

/**
 * The painted pictures of the chestnut husks and of the chestnuts, from above, side by side on one sheet (`husks-view.ts`): the
 * green, spiny ball whole and with one and two cracks, the open husk with its pale lining, the twig, a leaf, a shade, a
 * piece of a husk, the shiny chestnut and its pale spot, and the parts of the chestnut man. No outlines: soft volume. The
 * light comes from the top left. The green is fresh: all else in the garden is brown and orange.
 */

type Context = CanvasRenderingContext2D;

export const HUSK_FRAMES = {
  /** The closed husk with 0, 1 and 2 cracks. */
  closed: 0,
  open: 3,
  twig: 4,
  leaf: 5,
  shadow: 6,
  bit: 7,
  nut: 8,
  spot: 9,
  gleam: 10,
  halo: 11,
  match: 12,
  hat: 13,
  face: 14,
  bonk: 15,
} as const;
export const HUSK_FRAME_COUNT = 16;
/** Half the side of a picture, in the units of the painter. */
const HALF = 100;
const SIDE = HALF * 2;
const MIDDLE = { x: 0, y: 0 };
const SUN = { x: -26, y: -30 };
/** The radius of the ball of a husk in its picture, without its spines. */
const BALL = 62;

/** The lines on which the husk cracks: they start at its tip and go to three sides, a little ragged. */
function seams(): Point[][] {
  const random = cosmeticRandom(77);
  return [0.9, 3.05, 5.2].map((angle) =>
    [0.02, 0.2, 0.4, 0.6, 0.8, 0.97].map((part, index) =>
      away(MIDDLE, angle + (index % 2 === 0 ? 0.09 : -0.09) + random() * 0.05, BALL * part),
    ),
  );
}

/** One spine: a thin green thorn with a pale tip. */
function paintSpine(context: Context, from: Point, angle: number, long: number, light: number) {
  const tip = away(from, angle, long);
  fill(context, hsl(84, 42, 26 + light), () => {
    const wide = 2.6;
    context.moveTo(from.x - Math.sin(angle) * wide, from.y + Math.cos(angle) * wide);
    context.lineTo(tip.x, tip.y);
    context.lineTo(from.x + Math.sin(angle) * wide, from.y - Math.cos(angle) * wide);
    context.closePath();
  });
  stroke(context, hsl(70, 46, 56 + light, 0.8), 1, () => {
    traceLine(context, [away(from, angle, long * 0.5), tip], 0);
  });
}

/** A closed husk. `cracks` 0 to 2: a crack shows the brown gloss of the nut in it. */
function paintClosed(context: Context, cracks: number): void {
  const random = cosmeticRandom(431);
  // The spines around the edge, then the ball, then the spines that point at the camera.
  for (const angle of fan(random, 38, 0.6)) {
    const from = away(MIDDLE, angle, BALL * 0.9);
    const lit = -9 * Math.sin(angle + Math.PI / 4);
    paintSpine(context, from, angle + between(random, -0.25, 0.25), between(random, 22, 34), lit);
  }
  const colors = [hsl(78, 46, 45), hsl(86, 45, 34), hsl(96, 44, 21), hsl(110, 42, 11)];
  fill(context, glow(context, SUN, 0, BALL * 1.65, colors), () => {
    traceBlob(context, blob(random, MIDDLE, BALL, 0.03, 20), 0);
  });
  for (let index = 0; index < 60; index++) {
    // Even places on the half ball that the camera sees.
    const part = Math.sqrt((index + 0.5) / 60) * 0.94;
    const angle = index * 2.4;
    const from = away(MIDDLE, angle, BALL * part);
    const long = 7 + 17 * part;
    fill(context, hsl(100, 40, 9, 0.34), () => {
      traceOval(context, { x: from.x + 3, y: from.y + 4 }, 5, 3.4, angle, 0);
    });
    const lit = -8 * Math.sin(angle + Math.PI / 4) * part + 5;
    paintSpine(context, from, angle + between(random, -0.3, 0.3), long, lit);
  }
  if (cracks === 0) return;
  const lines = seams();
  const wide = cracks === 1 ? 9 : 19;
  // The first crack has two arms, the second one all three.
  const shown = cracks === 1 ? lines.slice(0, 2) : lines;
  // The pale torn edge, the dark gap, and the shine of the nut deep in it.
  for (const [color, width] of [
    [hsl(62, 42, 66), wide + 7],
    [hsl(18, 48, 9), wide],
  ] as const) {
    for (const line of shown) traceTaper(context, line, color, width);
  }
  for (const line of shown) traceTaper(context, line, hsl(17, 62, 24), wide * 0.62);
  for (const line of shown) {
    const lit = line.map(({ x, y }) => ({ x: x - wide * 0.12, y: y - wide * 0.14 }));
    traceTaper(context, lit, hsl(26, 58, 48, 0.85), wide * 0.2);
  }
}

/** A line that is wide at its start and gets thin to its end. */
function traceTaper(context: Context, line: readonly Point[], color: string, wide: number): void {
  fill(context, color, () => {
    const left: Point[] = [];
    const right: Point[] = [];
    line.forEach((point, index) => {
      const next = line[index + 1] ?? point;
      const last = line[index - 1] ?? point;
      const angle = Math.atan2(next.y - last.y, next.x - last.x) + Math.PI / 2;
      const half = (wide / 2) * (1 - (index / (line.length - 1)) ** 1.6);
      left.push(away(point, angle, half));
      right.unshift(away(point, angle, -half));
    });
    traceLine(context, [...left, ...right], 0, true);
  });
}

/** The empty husk: three valves lie open as a star, soft and pale inside, with the print of the nut. */
function paintOpen(context: Context): void {
  const random = cosmeticRandom(98);
  for (const angle of [0, 2.09, 4.19].map((turn) => turn - 0.2)) {
    const middle = away(MIDDLE, angle, 43);
    for (const side of fan(random, 17, 0.5)) {
      const from = away(middle, side, 33);
      paintSpine(context, from, side, between(random, 12, 20), -5 * Math.sin(side + Math.PI / 4));
    }
    context.save();
    context.translate(middle.x, middle.y);
    context.rotate(angle);
    fill(context, hsl(92, 42, 20), () => {
      traceOval(context, MIDDLE, 43, 36, 0, 0);
    });
    const lining = [hsl(64, 26, 50), hsl(60, 26, 41), hsl(52, 30, 27)];
    fill(context, glow(context, { x: 12, y: 0 }, 0, 44, lining), () => {
      traceOval(context, { x: -2, y: 0 }, 38, 30, 0, 0);
    });
    context.restore();
  }
  fill(context, glow(context, { x: -5, y: -6 }, 0, 40, ["#8d8457", "#6d6341", "#463c26"]), () => {
    traceBlob(context, blob(random, MIDDLE, 35, 0.07, 14), 0);
  });
  // The hollow where the nut lay.
  const hollow = ["rgba(44, 28, 14, 0.6)", "rgba(44, 28, 14, 0.36)", "rgba(44, 28, 14, 0)"];
  fill(context, glow(context, { x: 5, y: 6 }, 0, 30, hollow), () => {
    traceOval(context, MIDDLE, 32, 30, 0, 0);
  });
}

/** A gray brown twig along +x, with small knots. */
function paintTwig(context: Context): void {
  const body = context.createLinearGradient(0, -11, 0, 11);
  body.addColorStop(0, hsl(30, 20, 44));
  body.addColorStop(0.45, hsl(26, 24, 29));
  body.addColorStop(1, hsl(22, 28, 13));
  fill(context, body, () => {
    context.moveTo(-HALF, -10);
    context.quadraticCurveTo(-40, -14, -10, -8);
    context.quadraticCurveTo(50, -9, HALF, -6);
    context.lineTo(HALF, 6);
    context.quadraticCurveTo(40, 7, -10, 9);
    context.quadraticCurveTo(-50, 13, -HALF, 10);
    context.closePath();
  });
  fill(context, hsl(30, 22, 40), () => {
    traceOval(context, { x: -34, y: -4 }, 8, 5, 0.2, 0);
    traceOval(context, { x: 38, y: 2 }, 7, 4.4, -0.2, 0);
  });
}

/** The leaf of a horse chestnut along +x: five long fingers, dull olive with rusty edges. */
function paintLeaf(context: Context): void {
  const base = { x: -58, y: 0 };
  for (const [turn, long] of [
    [-1.25, 82],
    [1.25, 82],
    [-0.62, 118],
    [0.62, 118],
    [0, 146],
  ] as const) {
    const angle = turn;
    const outline: Point[] = [];
    const sides = [-1, 1] as const;
    for (const side of sides) {
      const points = [0, 0.2, 0.4, 0.58, 0.72, 0.84, 1].map((part, index) => {
        // Widest near its tip: that is the mark of the horse chestnut.
        const wide = [0, 5, 11, 17, 19, 13, 0][index] ?? 0;
        const at = away(base, angle, long * part);
        return away(at, angle + (side * Math.PI) / 2, wide);
      });
      outline.push(...(side === -1 ? points : points.toReversed()));
    }
    const colors = [hsl(74, 30, 32), hsl(66, 34, 30), hsl(38, 44, 29), hsl(24, 46, 22)];
    fill(context, glow(context, base, 0, long, colors), () => {
      traceBlob(context, outline, 0);
    });
    stroke(context, hsl(58, 30, 48, 0.6), 1.8, () => {
      traceLine(context, [base, away(base, angle, long * 0.94)], 0);
    });
    stroke(context, hsl(40, 34, 17, 0.4), 1.1, () => {
      for (const part of [0.3, 0.45, 0.6, 0.74]) {
        const from = away(base, angle, long * part);
        for (const side of sides) traceLine(context, [from, away(from, angle + side * 0.7, 17)], 0);
      }
    });
  }
}

/** The chestnut: a deep, glossy red brown. The light at the top left does not turn with it. */
function paintNut(context: Context): void {
  const colors = [hsl(24, 66, 45), hsl(19, 68, 32), hsl(15, 70, 20), hsl(11, 66, 9)];
  fill(context, glow(context, { x: -30, y: -34 }, 0, 150, colors), () => {
    context.arc(0, 0, 88, 0, FULL);
  });
  // The light of the ground at its lower right edge.
  stroke(context, hsl(28, 60, 50, 0.4), 6, () => {
    context.arc(0, 0, 80, 0.15, 1.35);
  });
}

/** The pale, dull spot of a chestnut, with a soft edge. */
function paintSpot(context: Context): void {
  fill(context, hsl(20, 50, 13, 0.6), () => {
    traceOval(context, MIDDLE, 90, 90, 0, 0);
  });
  fill(
    context,
    glow(context, SUN, 0, 120, [hsl(36, 24, 66), hsl(34, 22, 54), hsl(30, 24, 38)]),
    () => {
      traceBlob(context, blob(cosmeticRandom(6), MIDDLE, 78, 0.06, 16), 0);
    },
  );
}

/** The gloss on the chestnut: it lies over the pale spot. */
function paintGleam(context: Context): void {
  context.save();
  context.translate(-36, -40);
  context.rotate(-0.72);
  const light = [0.92, 0.75, 0].map((part) => `rgba(255, 232, 214, ${String(part)})`);
  fill(context, glow(context, MIDDLE, 0, 30, light), () => {
    traceOval(context, MIDDLE, 30, 14, 0, 0);
  });
  context.restore();
}

/** The soft pale green light of a friend around the chestnut: no enemy has it. */
function paintHalo(context: Context): void {
  const colors = [0.8, 0.7, 0.46, 0.22, 0.07, 0].map(
    (part) => `rgba(206, 232, 176, ${String(part)})`,
  );
  fill(context, glow(context, MIDDLE, 0, 98, colors), () => {
    context.arc(0, 0, 98, 0, FULL);
  });
}

/** A match along +x: its red head is the hand or the foot of the chestnut man. */
function paintMatch(context: Context): void {
  const wood = context.createLinearGradient(0, -11, 0, 11);
  wood.addColorStop(0, hsl(36, 40, 70));
  wood.addColorStop(1, hsl(30, 38, 42));
  fill(context, wood, () => {
    context.roundRect(-96, -11, 160, 22, 4);
  });
  fill(context, glow(context, { x: 64, y: -8 }, 0, 44, ["#d9563a", "#a8321f", "#6a1c12"]), () => {
    traceOval(context, { x: 70, y: 0 }, 27, 21, 0, 0);
  });
}

/** The cap of an acorn as a hat, from above: rings of scales and a small stalk. */
function paintHat(context: Context): void {
  fill(context, glow(context, SUN, 0, 135, ["#a58a5c", "#7f6540", "#4c3a24"]), () => {
    context.arc(0, 0, 84, 0, FULL);
  });
  for (const [radius, count] of [
    [72, 20],
    [50, 14],
    [28, 9],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const angle = ((index + (radius === 50 ? 0.5 : 0)) / count) * FULL;
      const at = away(MIDDLE, angle, radius);
      const lit = -8 * Math.sin(angle + Math.PI / 4);
      fill(context, hsl(34, 30, 21), () => {
        traceOval(context, { x: at.x + 2, y: at.y + 3 }, 12, 9, angle, 0);
      });
      fill(context, hsl(36, 32, 45 + lit), () => {
        traceOval(context, at, 11, 8, angle, 0);
      });
    }
  }
  stroke(context, hsl(28, 32, 20), 15, () => {
    traceLine(
      context,
      [
        { x: 0, y: 0 },
        { x: 17, y: -24 },
      ],
      0,
    );
  });
  stroke(context, hsl(34, 34, 48), 9, () => {
    traceLine(
      context,
      [
        { x: -1, y: -2 },
        { x: 15, y: -25 },
      ],
      0,
    );
  });
}

/** The face of the chestnut man: two googly eyes that look in two directions, and a wide open mouth. */
function paintFace(context: Context): void {
  for (const [x, y, size, lookX, lookY] of [
    [-35, -20, 31, 9, -8],
    [33, -24, 37, -12, 9],
  ] as const) {
    fill(context, "rgba(20, 6, 2, 0.4)", () => {
      traceOval(context, { x: x + 3, y: y + 5 }, size, size, 0, 0);
    });
    fill(
      context,
      glow(context, { x: x - 8, y: y - 10 }, 0, size * 1.5, ["#eef0e4", "#d5d8c6", "#9a9c8a"]),
      () => {
        traceOval(context, { x, y }, size, size, 0, 0);
      },
    );
    fill(context, "#1c1210", () => {
      traceOval(context, { x: x + lookX, y: y + lookY }, size * 0.42, size * 0.42, 0, 0);
    });
    fill(context, "#f6f3e6", () => {
      traceOval(context, { x: x + lookX - 5, y: y + lookY - 5 }, 4.4, 4.4, 0, 0);
    });
  }
  fill(context, "#2a0b08", () => {
    context.moveTo(-34, 30);
    context.quadraticCurveTo(0, 20, 34, 28);
    context.quadraticCurveTo(28, 80, -2, 80);
    context.quadraticCurveTo(-30, 78, -34, 30);
    context.closePath();
  });
  fill(context, "#a8483c", () => {
    traceOval(context, { x: 0, y: 66 }, 19, 11, 0, 0);
  });
}

/** A spiny piece of a husk. */
function paintBit(context: Context): void {
  const random = cosmeticRandom(12);
  for (const angle of fan(random, 11, 0.6))
    paintSpine(context, away(MIDDLE, angle, 34), angle, 34, 4);
  fill(
    context,
    glow(context, SUN, 0, 80, [hsl(78, 44, 46), hsl(88, 42, 29), hsl(100, 40, 16)]),
    () => {
      traceBlob(context, blob(random, MIDDLE, 46, 0.2, 9, 0.7), 0);
    },
  );
}

/** The ring of a knock: short strokes to all sides, as in a comic. Pale, not golden. */
function paintBonk(context: Context): void {
  for (let index = 0; index < 11; index++) {
    const angle = (index / 11) * FULL;
    const long = index % 2 === 0 ? 92 : 70;
    fill(context, hsl(66, 32, 82), () => {
      const from = away(MIDDLE, angle, 42);
      const tip = away(MIDDLE, angle, long);
      const wide = 6;
      context.moveTo(from.x, from.y);
      context.lineTo(
        (from.x + tip.x) / 2 - Math.sin(angle) * wide,
        (from.y + tip.y) / 2 + Math.cos(angle) * wide,
      );
      context.lineTo(tip.x, tip.y);
      context.lineTo(
        (from.x + tip.x) / 2 + Math.sin(angle) * wide,
        (from.y + tip.y) / 2 - Math.cos(angle) * wide,
      );
      context.closePath();
    });
  }
}

function paintShadow(context: Context): void {
  const colors = ["rgba(14, 7, 2, 0.6)", "rgba(14, 7, 2, 0.48)", "rgba(14, 7, 2, 0)"];
  fill(context, glow(context, MIDDLE, 0, 96, colors), () => {
    context.arc(0, 0, 96, 0, FULL);
  });
}

const PAINTERS: readonly (readonly [number, (context: Context) => void])[] = [
  ...[0, 1, 2].map(
    (cracks) =>
      [
        HUSK_FRAMES.closed + cracks,
        (context: Context) => {
          paintClosed(context, cracks);
        },
      ] as const,
  ),
  [HUSK_FRAMES.open, paintOpen],
  [HUSK_FRAMES.twig, paintTwig],
  [HUSK_FRAMES.leaf, paintLeaf],
  [HUSK_FRAMES.shadow, paintShadow],
  [HUSK_FRAMES.bit, paintBit],
  [HUSK_FRAMES.nut, paintNut],
  [HUSK_FRAMES.spot, paintSpot],
  [HUSK_FRAMES.gleam, paintGleam],
  [HUSK_FRAMES.halo, paintHalo],
  [HUSK_FRAMES.match, paintMatch],
  [HUSK_FRAMES.hat, paintHat],
  [HUSK_FRAMES.face, paintFace],
  [HUSK_FRAMES.bonk, paintBonk],
];

/** Paints all pictures side by side. */
export function paintHusks(): HTMLCanvasElement {
  return canvasOf(SIDE * HUSK_FRAME_COUNT, SIDE, 1.2, (context) => {
    for (const [frame, paint] of PAINTERS) {
      context.save();
      context.translate((frame + 0.5 - HUSK_FRAME_COUNT / 2) * SIDE, 0);
      context.beginPath();
      context.rect(-HALF, -HALF, SIDE, SIDE);
      context.clip();
      paint(context);
      context.restore();
    }
  });
}

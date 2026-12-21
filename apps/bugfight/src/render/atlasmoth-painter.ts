import {
  COBRA_PICTURE,
  FORE_FRAME,
  HIND_FRAME,
  wingPicture,
  type WingFrame,
} from "../models/atlasmoth-wings.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { between, hsl, type Point } from "./paint-shapes.ts";

// The painted wings of the Atlas Moth (`models/atlasmoth.ts`), as the real moth: a red brown ground, a cream band with a
// dark edge and a pink fringe, a clear triangular "window" in each wing, a tan outer margin with a wavy line, and at the
// tip of the fore wing the pattern of a snake head. Fine dabs give the scales. The edges are soft: no outline, no hard
// cut. A wing is painted in its own frame (`WingFrame`): `x` along its line from its root, `y` behind the line.

/** Pixels for one unit of the figure. The figure is 4 times as large in the field: a little less than one pixel there. */
const WING_SCALE = 4.6;
const COBRA_SCALE = 7;

/** The colors of its wings. */
const RUST = hsl(14, 56, 38);
const MAROON = hsl(6, 50, 24);
const CREAM = hsl(42, 58, 88);
const FRINGE = hsl(338, 30, 64);
const BAND_EDGE = hsl(10, 45, 16);
const TAN = hsl(30, 42, 58);
const MARGIN = hsl(28, 30, 40);
const LILAC = hsl(330, 22, 72);
const OCHRE = hsl(42, 70, 62);
const EYE_SPOT = hsl(10, 40, 9);

/** One wing: its outline, its lines and its spots, in its frame. */
type WingPlan = {
  frame: WingFrame;
  outline: Point[];
  /** The cream line near the body. */
  inner: Point[];
  /** The big cream band. The outer area beyond it is tan. */
  band: Point[];
  /** The wavy dark line in the outer area, and the outer margin (on the outline). */
  wavy: Point[];
  margin: Point[];
  /** The window: three corners. */
  window: [Point, Point, Point];
  /** The dark dots along the margin of the hind wing. */
  dots: Point[];
  /** The bites and the holes of a torn wing: a middle and a radius. */
  tears: { at: Point; radius: number }[];
  seed: number;
};

const p = (x: number, y: number): Point => ({ x, y });

const FORE: WingPlan = {
  frame: FORE_FRAME,
  outline: [
    p(-1, -1.5),
    p(18, -6),
    p(50, -8.5),
    p(82, -8.5),
    p(102, -7),
    p(112, -6),
    p(117, -3.5),
    p(119.5, 0.5),
    p(117, 5),
    p(111, 10.5),
    p(106.5, 18),
    p(106.5, 30),
    p(104, 44),
    p(97.5, 57),
    p(87, 66),
    p(66, 68),
    p(42, 61),
    p(22, 47),
    p(8, 29),
    p(1, 12),
  ],
  inner: [p(23, -9), p(20, 4), p(23, 16), p(18, 30), p(15, 44)],
  band: [p(84, -10), p(77, 2), p(81, 14), p(75, 26), p(78, 38), p(70, 50), p(66, 62), p(63, 72)],
  wavy: [p(98, 14), p(95, 24), p(98, 34), p(93, 44), p(90, 54), p(81, 62)],
  margin: [p(108, 14), p(106.5, 30), p(104, 44), p(97.5, 57), p(87, 66), p(70, 68.5)],
  window: [p(42, 11), p(62, 14), p(48, 35)],
  dots: [],
  tears: [
    { at: p(106, 40), radius: 7 },
    { at: p(96, 60), radius: 6 },
    { at: p(52, 66), radius: 5 },
    { at: p(86, 24), radius: 2.6 },
    { at: p(66, 40), radius: 2.2 },
  ],
  seed: 6101,
};

const HIND: WingPlan = {
  frame: HIND_FRAME,
  outline: [
    p(-1, -6),
    p(18, -23),
    p(42, -32),
    p(64, -30),
    p(78, -21),
    p(85, -9),
    p(87, 3),
    p(83, 14),
    p(76, 24),
    p(62, 33),
    p(42, 34),
    p(22, 26),
    p(8, 15),
    p(0, 6),
  ],
  inner: [p(18, -26), p(15, -10), p(17, 4), p(12, 18)],
  band: [p(56, -36), p(52, -22), p(57, -10), p(51, 2), p(55, 14), p(46, 26), p(42, 38)],
  wavy: [p(72, -22), p(77, -8), p(78, 4), p(74, 15), p(66, 26), p(56, 31)],
  margin: [p(64, -30), p(78, -21), p(85, -9), p(87, 3), p(83, 14), p(76, 24), p(62, 33), p(48, 35)],
  window: [p(38, 4), p(53, 8), p(42, 22)],
  dots: [p(70, -19), p(75, -9), p(77, 1), p(74, 11), p(68, 20), p(59, 27)],
  tears: [
    { at: p(85, 4), radius: 7 },
    { at: p(64, 33), radius: 6 },
    { at: p(48, 8), radius: 3 },
  ],
  seed: 6131,
};

/** Joins the points with soft curves, from the first to the last. */
function traceCurve(context: CanvasRenderingContext2D, points: Point[]): void {
  points.forEach((point, index) => {
    const next = points[index + 1];
    if (index === 0) context.moveTo(point.x, point.y);
    else if (next === undefined) context.lineTo(point.x, point.y);
    else context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  });
}

/** The area beyond a line: from the line out to far beyond the tip. */
function beyond(line: Point[], far: number): Point[] {
  const first = line.reduce((start) => start);
  const last = line.reduce((_, point) => point);
  return [...line, p(far, last.y), p(far, first.y)];
}

/** Fine dabs of a brush in light and dark: the scales of the wing. */
function paintScales(
  context: CanvasRenderingContext2D,
  random: () => number,
  plan: WingPlan,
): void {
  const { frame } = plan;
  for (const color of [hsl(20, 40, 70, 0.1), hsl(8, 50, 14, 0.12), hsl(36, 50, 80, 0.08)]) {
    fill(context, color, () => {
      for (let dab = 0; dab < 240; dab++) {
        const at = p(
          between(random, frame.from, frame.to),
          between(random, frame.front, frame.back),
        );
        // The scales lie in rows from the root to the margin.
        const angle = Math.atan2(at.y, at.x) + between(random, -0.3, 0.3);
        traceOval(context, at, between(random, 1.2, 2.6), between(random, 0.4, 0.8), angle, 0);
      }
    });
  }
  // The veins: soft dark lines from the root.
  const first = Math.atan2(frame.front * 0.7, frame.length * 0.6);
  const last = Math.atan2(frame.back * 0.7, frame.length * 0.6);
  for (let vein = 0; vein < 7; vein++) {
    const angle = first + ((last - first) * vein) / 6;
    const reach = frame.length * between(random, 0.75, 0.95);
    stroke(context, hsl(8, 45, 18, 0.16), 0.9, () => {
      context.moveTo(4, 1);
      context.quadraticCurveTo(
        reach * 0.5 * Math.cos(angle),
        reach * 0.5 * Math.sin(angle) - 3,
        reach * Math.cos(angle),
        reach * Math.sin(angle),
      );
    });
  }
}

/** The clear window: a dark rim, a cream rim, and inside almost no color. The floor shows through it. */
function paintWindow(context: CanvasRenderingContext2D, window: [Point, Point, Point]): void {
  const trace = () => {
    traceBlob(context, window, 0);
  };
  stroke(context, BAND_EDGE, 2.6, trace);
  stroke(context, CREAM, 1.2, trace);
  context.save();
  context.globalCompositeOperation = "destination-out";
  fill(context, "rgba(0, 0, 0, 0.74)", trace);
  context.restore();
  const [a, b, c] = window;
  const middle = p((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3);
  // A soft glint of the light on the clear skin.
  fill(context, glow(context, middle, 0, 10, [hsl(40, 60, 96, 0.22), hsl(40, 60, 96, 0)]), trace);
}

/** The snake head at the tip of a fore wing: lilac and ochre, a black eye, a red line as its mouth. */
function paintSnakeTip(context: CanvasRenderingContext2D): void {
  fill(context, glow(context, p(111, 1), 0, 11, [LILAC, hsl(330, 22, 70, 0)]), () => {
    traceOval(context, p(111, 1), 11, 8, 0.2, 0);
  });
  fill(context, hsl(42, 70, 62, 0.85), () => {
    traceOval(context, p(105.5, 7.5), 5, 2.6, 0.9, 0);
  });
  stroke(context, hsl(8, 70, 42, 0.9), 0.9, () => {
    context.moveTo(99, -6);
    context.quadraticCurveTo(108, 0, 116, 3.5);
  });
  fill(context, hsl(42, 60, 80), () => {
    traceOval(context, p(109.5, -1), 2.6, 2.2, 0, 0);
  });
  fill(context, EYE_SPOT, () => {
    traceOval(context, p(109.8, -1.2), 1.7, 1.5, 0, 0);
  });
}

/** Softens the edge of the wing: it takes away a little of the color along the outline, more at the outside. */
function featherEdge(context: CanvasRenderingContext2D, outline: Point[]): void {
  context.save();
  context.globalCompositeOperation = "destination-out";
  for (const [width, alpha] of [
    [3.2, 0.22],
    [1.8, 0.3],
    [0.8, 0.45],
  ] as const) {
    stroke(context, `rgba(0, 0, 0, ${String(alpha)})`, width, () => {
      traceBlob(context, outline, 0);
    });
  }
  context.restore();
}

/** Takes the bites and the holes out of a torn wing: each one with an uneven edge. */
function tear(context: CanvasRenderingContext2D, random: () => number, plan: WingPlan): void {
  for (const { at, radius } of plan.tears) {
    const corners = Array.from({ length: 9 }, (_, index) => {
      const around = (2 * Math.PI * index) / 9;
      const far = radius * between(random, 0.6, 1.25);
      return p(at.x + Math.cos(around) * far, at.y + Math.sin(around) * far);
    });
    // A dark frayed rim around the hole.
    stroke(context, hsl(8, 40, 14, 0.55), 1.4, () => {
      traceBlob(context, corners, 0);
    });
    context.save();
    context.globalCompositeOperation = "destination-out";
    fill(context, "#000000", () => {
      traceBlob(context, corners, 0);
    });
    context.restore();
  }
}

/**
 * A painted wing: "fore" or "hind", on the right side (1) or the left side (-1, the mirror picture), whole or torn. The
 * top of the picture is behind the line of the wing: the back of the moth.
 */
export function paintWing(kind: "fore" | "hind", side: 1 | -1, torn: boolean): HTMLCanvasElement {
  const plan = kind === "fore" ? FORE : HIND;
  const { frame } = plan;
  const { width, height, middleAlong, middleBehind } = wingPicture(frame);
  return canvasOf(width, height, WING_SCALE, (context) => {
    const random = cosmeticRandom(plan.seed);
    context.scale(side, -1);
    context.translate(-middleAlong, -middleBehind);
    const shape = () => {
      traceBlob(context, plan.outline, 0);
    };
    // The ground: dark maroon at the root, rust in the middle.
    const ground = context.createRadialGradient(0, 4, 0, 0, 4, frame.length);
    ground.addColorStop(0, MAROON);
    ground.addColorStop(0.35, RUST);
    ground.addColorStop(1, hsl(16, 52, 42));
    fill(context, ground, shape);
    context.save();
    context.beginPath();
    shape();
    context.clip();
    // The outer area beyond the band, in tan, and the darker margin along the edge.
    fill(context, TAN, () => {
      traceLine(context, beyond(plan.band, frame.to + 20), 0, true);
    });
    stroke(context, hsl(28, 30, 40, 0.9), 6, () => {
      traceCurve(context, plan.margin);
    });
    stroke(context, MARGIN, 2.4, () => {
      traceCurve(context, plan.margin);
    });
    stroke(context, hsl(14, 45, 24, 0.75), 1.1, () => {
      traceCurve(context, plan.wavy);
    });
    for (const dot of plan.dots) {
      fill(context, OCHRE, () => {
        traceOval(context, dot, 2.6, 2.2, 0, 0);
      });
      fill(context, EYE_SPOT, () => {
        traceOval(context, dot, 1.6, 1.3, 0, 0);
      });
    }
    // The band: a pink fringe outside, a cream line, a dark edge inside.
    stroke(context, hsl(338, 30, 64, 0.7), 5.2, () => {
      traceCurve(
        context,
        plan.band.map((point) => p(point.x + 2.2, point.y)),
      );
    });
    stroke(context, FRINGE, 2.8, () => {
      traceCurve(
        context,
        plan.band.map((point) => p(point.x + 1.4, point.y)),
      );
    });
    stroke(context, BAND_EDGE, 2.4, () => {
      traceCurve(
        context,
        plan.band.map((point) => p(point.x - 1.6, point.y)),
      );
    });
    stroke(context, CREAM, 2.2, () => {
      traceCurve(context, plan.band);
    });
    // The furry root of the wing: dark, and a soft pale line around it.
    stroke(context, hsl(42, 40, 80, 0.32), 2.4, () => {
      traceCurve(context, plan.inner);
    });
    fill(context, glow(context, p(0, 4), 0, 30, [hsl(6, 50, 18, 0.7), hsl(6, 50, 18, 0)]), shape);
    paintScales(context, random, plan);
    if (kind === "fore") paintSnakeTip(context);
    // Volume: the middle of the wing is lighter, the edges are darker.
    fill(
      context,
      glow(
        context,
        p(frame.length * 0.42, (frame.front + frame.back) * 0.4),
        0,
        frame.length * 0.7,
        [hsl(30, 60, 80, 0.16), hsl(30, 60, 80, 0), hsl(8, 50, 10, 0.18)],
      ),
      shape,
    );
    paintWindow(context, plan.window);
    context.restore();
    if (torn) tear(context, random, plan);
    featherEdge(context, plan.outline);
  });
}

/**
 * The snake head that rears up from the tip of a fore wing, seen from above: a hood with the dark mark of a cobra, and
 * a head in the colors of the tip. Its nose is at the bottom of the picture. Its angry eyes have heavy lids, low at the
 * middle (a V), and a red iris.
 */
export function paintCobraHead(): HTMLCanvasElement {
  const { width, height } = COBRA_PICTURE;
  return canvasOf(width, height, COBRA_SCALE, (context) => {
    const random = cosmeticRandom(6151);
    const hood = () => {
      traceOval(context, p(0, -4), 12.2, 9.6, 0, 0);
    };
    fill(
      context,
      glow(context, p(-3, -7), 0, 15, [LILAC, hsl(340, 24, 54), hsl(14, 48, 34)]),
      hood,
    );
    // The mark on the back of its hood: two dark rings that join.
    stroke(context, hsl(10, 40, 14, 0.7), 1.3, () => {
      traceOval(context, p(-4.2, -6.5), 3, 2.4, 0.3, 0);
      traceOval(context, p(4.2, -6.5), 3, 2.4, -0.3, 0);
    });
    stroke(context, hsl(10, 40, 14, 0.6), 1, () => {
      context.moveTo(-1.6, -5);
      context.quadraticCurveTo(0, -3.4, 1.6, -5);
    });
    const head = () => {
      traceBlob(
        context,
        [
          p(0, -3),
          p(6.6, -0.6),
          p(7.6, 6),
          p(4.4, 12.4),
          p(0, 14.6),
          p(-4.4, 12.4),
          p(-7.6, 6),
          p(-6.6, -0.6),
        ],
        0,
      );
    };
    fill(context, glow(context, p(-2, 2), 0, 13, [hsl(44, 72, 72), OCHRE, hsl(30, 52, 44)]), head);
    // Its scales, and a lilac top.
    fill(context, hsl(330, 24, 70, 0.55), () => {
      traceOval(context, p(0, 1), 4.6, 3, 0, 0);
    });
    fill(context, hsl(20, 40, 24, 0.22), () => {
      for (let dab = 0; dab < 40; dab++) {
        const at = p(between(random, -6, 6), between(random, -1, 12));
        traceOval(context, at, between(random, 0.5, 1), between(random, 0.4, 0.7), 0, 0);
      }
    });
    // The line of its mouth along the sides of its snout.
    stroke(context, hsl(8, 60, 30, 0.8), 0.7, () => {
      context.moveTo(-6.2, 7.2);
      context.quadraticCurveTo(-3.8, 13.2, 0, 14);
      context.quadraticCurveTo(3.8, 13.2, 6.2, 7.2);
    });
    for (const x of [-1.3, 1.3])
      fill(context, EYE_SPOT, () => {
        traceOval(context, p(x, 12.2), 0.45, 0.6, 0, 0);
      });
    for (const side of [-1, 1]) {
      const eye = p(side * 4.2, 6.4);
      fill(context, hsl(48, 80, 90), () => {
        traceOval(context, eye, 2.6, 2.2, 0, 0);
      });
      fill(context, hsl(4, 78, 46), () => {
        traceOval(context, p(eye.x - side * 0.4, eye.y + 0.4), 1.6, 1.6, 0, 0);
      });
      fill(context, EYE_SPOT, () => {
        traceOval(context, p(eye.x - side * 0.4, eye.y + 0.4), 0.45, 1.3, 0, 0);
      });
      fill(context, "#ffffff", () => {
        traceOval(context, p(eye.x - side * 0.9, eye.y - 0.3), 0.4, 0.4, 0, 0);
      });
      // The heavy lid: low at the middle, high at the outside. A thick dark brow over it.
      fill(context, hsl(14, 42, 30), () => {
        context.moveTo(eye.x + side * 3, eye.y - 3);
        context.lineTo(eye.x + side * 3, eye.y - 0.8);
        context.quadraticCurveTo(eye.x, eye.y - 0.6, eye.x - side * 2.8, eye.y + 0.6);
        context.lineTo(eye.x - side * 3, eye.y - 3);
        context.closePath();
      });
      stroke(context, hsl(10, 40, 12), 1.3, () => {
        context.moveTo(eye.x + side * 3.2, eye.y - 2.4);
        context.lineTo(eye.x - side * 2.8, eye.y + 0.4);
      });
    }
    // The light from the top left.
    fill(
      context,
      glow(context, p(-4, -6), 0, 12, [hsl(40, 60, 92, 0.25), hsl(40, 60, 92, 0)]),
      hood,
    );
    featherEdge(context, [
      p(-12, -4),
      p(-9, -12),
      p(0, -14),
      p(9, -12),
      p(12, -4),
      p(8, 4),
      p(4.4, 12.4),
      p(0, 14.8),
      p(-4.4, 12.4),
      p(-8, 4),
    ]);
  });
}

import { ADMIRAL_COLORS, ADMIRAL_WING } from "../models/admiral.ts";
import { FROST_WING, WINTER_MOTH_COLORS } from "../models/wintermoth.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import type { Point } from "./paint-shapes.ts";

// The painted wings of the red admiral and of the winter moth (chapter 9). One picture holds the fore wing and the hind wing of
// one side: a butterfly needs only two draws for its wings. The root of the wings is at (0, 0), x goes to the tip, y to the
// head. The edges are soft, and there is no cream white.

const SCALE = 4;
type Context = CanvasRenderingContext2D;
type Frame = { width: number; height: number; middle: Point };
const p = (x: number, y: number): Point => ({ x, y });

/** A canvas for the wings of one side. `side` -1 is the left one: the mirror picture. */
function wingCanvas(frame: Frame, side: 1 | -1, paint: (context: Context) => void) {
  return canvasOf(frame.width, frame.height, SCALE, (context) => {
    context.scale(side, -1);
    context.translate(-frame.middle.x, -frame.middle.y);
    paint(context);
  });
}

/** Paints in the outline of a wing only. */
function inWing(context: Context, outline: Point[], paint: () => void): void {
  context.save();
  context.beginPath();
  traceBlob(context, outline, 0);
  context.clip();
  paint();
  context.restore();
}

/** A soft edge in one color: it lifts the wing from the dark ground. */
function edge(context: Context, outline: Point[], color: string, width: number): void {
  stroke(context, color, width, () => {
    traceBlob(context, outline, 0);
  });
}

/** A smooth line through points. */
function line(context: Context, color: string, width: number, points: Point[]): void {
  stroke(context, color, width, () => {
    points.forEach((point, index) => {
      const next = points[index + 1];
      if (index === 0) context.moveTo(point.x, point.y);
      else if (next === undefined) context.lineTo(point.x, point.y);
      else
        context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
    });
  });
}

/** Fine hairs and scales: short strokes from the root to the edge. */
function scales(context: Context, seed: number, color: string, count: number, reach: number): void {
  const random = cosmeticRandom(seed);
  for (let index = 0; index < count; index++) {
    const angle = -1.4 + random() * 2.2;
    const far = 6 + random() * reach;
    const from = p(Math.cos(angle) * far, Math.sin(angle) * far);
    line(context, color, 0.5, [
      from,
      p(from.x + Math.cos(angle) * 3.4, from.y + Math.sin(angle) * 3.4),
    ]);
  }
}

const ADMIRAL_FORE = [
  p(-3, 4),
  p(6, 15),
  p(20, 26),
  p(38, 33),
  p(49, 31),
  p(47, 23),
  p(43, 15),
  p(42, 6),
  p(36, 0),
  p(20, -1),
  p(4, -3),
];
const ADMIRAL_HIND = [
  p(-3, 5),
  p(12, 6),
  p(28, 5),
  p(38, -1),
  p(39, -12),
  p(33, -24),
  p(22, -32),
  p(11, -30),
  p(4, -20),
  p(-2, -8),
];

/** The wings of the red admiral: nearly black, with the band of fire red over the fore wing and at the edge of the hind wing. */
export function paintAdmiralWing(side: 1 | -1): HTMLCanvasElement {
  const C = ADMIRAL_COLORS;
  return wingCanvas(ADMIRAL_WING, side, (context) => {
    // The hind wing: velvet brown, the red edge with its black dots.
    fill(context, C.rim, () => {
      traceBlob(context, ADMIRAL_HIND, 0);
    });
    inWing(context, ADMIRAL_HIND, () => {
      const velvet = context.createRadialGradient(4, -4, 2, 8, -6, 38);
      velvet.addColorStop(0, C.root);
      velvet.addColorStop(0.55, C.velvet);
      velvet.addColorStop(1, C.dark);
      context.fillStyle = velvet;
      context.fillRect(-6, -40, 60, 60);
      line(context, C.band, 7.6, [p(36, -8), p(34, -20), p(25, -27.5), p(12, -27)]);
      line(context, C.bandLight, 2.2, [p(36.4, -11), p(33.4, -20.6), p(25.4, -26), p(14, -25.6)]);
      for (const [x, y] of [
        [34.4, -13],
        [31, -20.4],
        [25, -25.4],
        [18, -27],
      ] as const)
        fill(context, C.dark, () => {
          traceOval(context, p(x, y), 1.5, 1.5, 0, 0);
        });
      for (const to of [p(37, -4), p(35, -16), p(27, -26), p(16, -29)])
        line(context, "rgba(18, 12, 12, 0.4)", 0.7, [p(1, 0), p(to.x * 0.5, to.y * 0.42), to]);
      scales(context, 911, "rgba(150, 104, 66, 0.35)", 60, 20);
    });
    edge(context, ADMIRAL_HIND, C.rim, 0.9);
    // The fore wing over it.
    fill(context, "rgba(10, 6, 8, 0.35)", () => {
      traceBlob(context, ADMIRAL_FORE, -2);
    });
    fill(context, C.rim, () => {
      traceBlob(context, ADMIRAL_FORE, 0);
    });
    inWing(context, ADMIRAL_FORE, () => {
      const velvet = context.createLinearGradient(0, 0, 46, 24);
      velvet.addColorStop(0, C.root);
      velvet.addColorStop(0.4, C.velvet);
      velvet.addColorStop(0.62, C.dark);
      context.fillStyle = velvet;
      context.fillRect(-6, -10, 64, 50);
      // The slanted band.
      line(context, C.bandDark, 8.6, [p(13, 24), p(22, 17), p(31, 8), p(38, -1)]);
      line(context, C.band, 6.8, [p(13.4, 24), p(22.4, 17.4), p(31, 8.6), p(38, -1)]);
      line(context, C.bandLight, 2, [p(15.6, 24), p(24.4, 18), p(32.6, 9.4), p(38, 2)]);
      // The pale spots in the dark tip.
      for (const [x, y, wide, high, turn] of [
        [31, 26.6, 4, 2.1, -0.75],
        [38.4, 26.4, 1.7, 1.4, 0],
        [40.6, 21.8, 1.6, 1.4, 0],
        [40.2, 17, 1.4, 1.2, 0],
      ] as const)
        fill(context, C.spot, () => {
          traceOval(context, p(x, y), wide, high, turn, 0);
        });
      for (const to of [p(46, 29), p(45, 20), p(42, 9), p(30, 0)])
        line(context, "rgba(12, 8, 10, 0.42)", 0.7, [p(1, 3), p(to.x * 0.5, 4 + to.y * 0.52), to]);
      scales(context, 917, "rgba(156, 108, 70, 0.35)", 70, 22);
      // The light on the front edge.
      line(context, "rgba(176, 142, 118, 0.55)", 1.3, [p(2, 9), p(12, 19), p(26, 28.5), p(42, 32)]);
    });
    edge(context, ADMIRAL_FORE, C.rim, 0.9);
  });
}

const FROST_FORE = [
  p(-3, 4),
  p(6, 11),
  p(20, 17),
  p(35, 21),
  p(45, 17),
  p(44, 8),
  p(39, -3),
  p(30, -11),
  p(16, -10),
  p(3, -5),
];
const FROST_HIND = [
  p(-3, 3),
  p(12, 2),
  p(27, -3),
  p(31, -13),
  p(25, -23),
  p(13, -25),
  p(4, -17),
  p(-2, -7),
];

/** The wings of the winter moth: pale gray brown and thin as paper, with fine wavy lines and a rim of frost. */
export function paintFrostWing(side: 1 | -1): HTMLCanvasElement {
  const C = WINTER_MOTH_COLORS;
  return wingCanvas(FROST_WING, side, (context) => {
    const paper = (outline: Point[], light: string, dark: string) => {
      fill(context, C.rim, () => {
        traceBlob(context, outline, 0);
      });
      inWing(context, outline, () => {
        const wash = context.createRadialGradient(6, 4, 3, 14, 0, 44);
        wash.addColorStop(0, dark);
        wash.addColorStop(0.45, light);
        wash.addColorStop(1, dark);
        context.fillStyle = wash;
        context.fillRect(-6, -34, 64, 68);
      });
    };
    paper(FROST_HIND, C.hind, C.hindDark);
    inWing(context, FROST_HIND, () => {
      line(context, C.line, 1.1, [p(24, 0), p(24, -9), p(18, -15), p(6, -17)]);
      line(context, C.frost, 1.6, [p(31, -6), p(29, -18), p(20, -24.6), p(8, -22)]);
    });
    fill(context, "rgba(30, 28, 30, 0.3)", () => {
      traceBlob(context, FROST_FORE, -2);
    });
    paper(FROST_FORE, C.wing, C.wingDark);
    inWing(context, FROST_FORE, () => {
      // The wavy lines across the wing.
      const across = [
        [11, 1.5],
        [16, 1],
        [21.5, 1.7],
        [31, 1.9],
        [35.5, 1],
      ] as const;
      for (const [x, width] of across)
        line(context, C.line, width, [
          p(x + 5, 23),
          p(x + 2.4, 14),
          p(x + 3.6, 7),
          p(x - 0.4, 1),
          p(x - 0.4, -6),
          p(x - 5, -13),
        ]);
      line(context, "rgba(118, 104, 90, 0.35)", 7, [p(29, 22), p(27, 11), p(24, 2), p(19, -11)]);
      fill(context, C.lineDark, () => {
        traceOval(context, p(23.6, 8), 1.3, 1.8, 0.2, 0);
      });
      scales(context, 931, "rgba(222, 214, 200, 0.3)", 90, 36);
      // The rim of frost at the outer edge: grains of ice.
      const random = cosmeticRandom(937);
      for (let index = 0; index < 60; index++) {
        const part = random();
        const x = 44 - part * 13 - random() * 5;
        const y = 17 - part * 26 + random() * 3;
        fill(context, C.frost, () => {
          traceOval(context, p(x, y), 0.4 + random() * 0.7, 0.4 + random() * 0.7, 0, 0);
        });
      }
      line(context, "rgba(214, 206, 192, 0.6)", 1.2, [p(3, 7), p(14, 13), p(28, 18), p(40, 19)]);
    });
  });
}

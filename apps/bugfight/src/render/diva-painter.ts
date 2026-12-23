import { DIVA } from "../content/diva.ts";
import { DIVA_WINGS, divaWingPicture } from "../models/diva-wings.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { between, hsl, type Point } from "./paint-shapes.ts";

// The painted pictures of the Diva (`models/diva.ts`) and of her stage: her clear wings with gold veins, a large sunflower
// blossom from above (its dark heart of seeds with the back row of petals), and one petal of its front row. The colors are
// dull, as all the scene: bright are only the things that the player must see. The edges are soft.

/** Pixels for one unit of the figure (4 field units), and for one field unit of the stage. */
const WING_SCALE = 4.4;
const STAGE_SCALE = 1.25;

const p = (x: number, y: number): Point => ({ x, y });

/** A wing in its frame: `x` along its front edge from its root, `y` to the back. */
type WingPlan = {
  outline: Point[];
  /** The strong veins from the root. */
  main: Point[][];
  /** The short veins that close the cells. */
  cross: Point[][];
  seed: number;
};

const FORE: WingPlan = {
  outline: [
    p(-1, -1),
    p(16, -4.6),
    p(38, -4.8),
    p(56, -1.5),
    p(66, 5),
    p(63, 12),
    p(51, 18.5),
    p(36, 22.5),
    p(20, 19),
    p(8, 10),
    p(-1, 4),
  ],
  main: [
    [p(0, 0), p(16, -2.6), p(38, -2.6), p(55, 0.4), p(63, 5)],
    [p(0, 1), p(15, 1), p(32, 1.2), p(46, 3.4), p(61, 9)],
    [p(15, 1), p(28, 6), p(42, 8.6), p(57, 14)],
    [p(1, 2), p(13, 6), p(26, 11.6), p(40, 14.6), p(49, 18.4)],
    [p(1, 3), p(12, 9.6), p(24, 16), p(34, 21)],
    [p(28, 6), p(32, 11), p(37, 13.8)],
  ],
  cross: [
    [p(32, 1.2), p(34, 7)],
    [p(44, 3), p(43, 8.8)],
    [p(52, 5.6), p(50, 11.4)],
    [p(42, 8.8), p(40, 14.6)],
    [p(24, 5), p(22, 9.8)],
    [p(46, 3.4), p(50, -0.6)],
    [p(26, 11.8), p(24, 16)],
  ],
  seed: 7411,
};

const HIND: WingPlan = {
  outline: [
    p(-1, -1),
    p(14, -4),
    p(28, -3.6),
    p(37, 2),
    p(37, 10),
    p(28, 18),
    p(16, 20),
    p(5, 13),
    p(-1, 4),
  ],
  main: [
    [p(0, 0), p(14, -2), p(27, -1.4), p(35, 3)],
    [p(0, 1), p(14, 3), p(26, 6), p(35, 9.4)],
    [p(0, 2), p(11, 8), p(20, 13), p(27, 17.6)],
    [p(0, 3), p(7, 10), p(14, 18)],
  ],
  cross: [
    [p(18, 3.8), p(16, 10.6)],
    [p(27, 6.4), p(25, 15)],
    [p(24, -1.6), p(24, 5.4)],
  ],
  seed: 7433,
};

/** The colors of a wing: with old gold veins, or fresh and pale green after her moult. */
const WING_COLORS = {
  gold: {
    skin: [hsl(46, 34, 62, 0.42), hsl(80, 18, 74, 0.2), hsl(46, 30, 70, 0.3)],
    vein: hsl(41, 52, 44, 0.95),
    veinLit: hsl(46, 66, 68, 0.85),
    shade: hsl(100, 22, 14, 0.5),
    sheen: hsl(170, 24, 88, 0.2),
  },
  pale: {
    skin: [hsl(96, 38, 74, 0.55), hsl(110, 34, 84, 0.28), hsl(96, 36, 80, 0.4)],
    vein: hsl(104, 34, 48, 0.95),
    veinLit: hsl(88, 52, 82, 0.9),
    shade: hsl(120, 26, 26, 0.35),
    sheen: hsl(80, 40, 94, 0.28),
  },
};

/** A smooth line through points. */
function traceSmooth(context: CanvasRenderingContext2D, points: Point[]): void {
  points.forEach((point, index) => {
    const next = points[index + 1];
    if (index === 0) context.moveTo(point.x, point.y);
    else if (next === undefined) context.lineTo(point.x, point.y);
    else context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
  });
}

/** Paints a wing of the Diva. `side` -1 is the left wing: the mirror picture. `pale`: after her moult. */
export function paintDivaWing(
  kind: "fore" | "hind",
  side: 1 | -1,
  pale: boolean,
): HTMLCanvasElement {
  const plan = kind === "fore" ? FORE : HIND;
  const colors = pale ? WING_COLORS.pale : WING_COLORS.gold;
  const { width, height, middleX, middleY } = divaWingPicture(kind);
  const random = cosmeticRandom(plan.seed);
  return canvasOf(width, height, WING_SCALE, (context) => {
    // The frame of the wing has `y` up, as the figure.
    context.scale(side, -1);
    context.translate(-middleX, -middleY);
    const outline = () => {
      traceBlob(context, plan.outline, 0);
    };
    fill(context, glow(context, p(0, 2), 0, DIVA_WINGS[kind].to, colors.skin), outline);
    context.save();
    context.beginPath();
    outline();
    context.clip();
    // The shine of the clear skin: broad soft dabs across the wing.
    for (let index = 0; index < 16; index++) {
      const at = p(between(random, 4, DIVA_WINGS[kind].to), between(random, -4, 22));
      fill(context, colors.sheen, () => {
        traceOval(context, at, between(random, 3, 8), between(random, 0.8, 2), 0.5, 0);
      });
    }
    // Dark smoke at the crossings near the tip, as on the wings of a real cicada.
    for (const [first] of plan.cross.slice(0, 4)) {
      if (first === undefined) continue;
      fill(context, glow(context, first, 0, 4, [colors.shade, hsl(100, 22, 14, 0)]), () => {
        traceOval(context, first, 4, 4, 0, 0);
      });
    }
    context.restore();
    const vein = (line: Point[], wide: number) => {
      stroke(context, colors.shade, wide * 1.5, () => {
        context.save();
        context.translate(0.3, 0.45);
        traceSmooth(context, line);
        context.restore();
      });
      stroke(context, colors.vein, wide, () => {
        traceSmooth(context, line);
      });
      stroke(context, colors.veinLit, wide * 0.35, () => {
        context.save();
        context.translate(-0.15, -0.22);
        traceSmooth(context, line);
        context.restore();
      });
    };
    for (const line of plan.cross) vein(line, 0.6);
    plan.main.forEach((line, index) => {
      vein(line, index === 0 ? 1.5 : 0.95);
    });
    stroke(context, colors.vein, 0.55, outline);
  });
}

/** The radius of the dark heart of a blossom: the petals of the front row start under its edge. */
export const HEART_RADIUS = 92;
/** The picture of a blossom reaches this far from its middle, with its soft shadow. */
export const BLOSSOM_REACH = 236;

/** A petal along +x from (0, 0): its outline with a long, pointed tip. */
function petalOutline(length: number, wide: number, bend: number): Point[] {
  return [
    p(0, -wide * 0.24),
    p(length * 0.3, -wide * 0.5),
    p(length * 0.68, -wide * 0.46 + bend * 0.6),
    p(length * 0.94, -wide * 0.1 + bend),
    p(length * 1.02, bend * 1.1),
    p(length * 0.94, wide * 0.12 + bend),
    p(length * 0.68, wide * 0.46 + bend * 0.6),
    p(length * 0.3, wide * 0.5),
    p(0, wide * 0.24),
  ];
}

/** Paints one petal along +x: soft volume, long folds, darker at its base. `light` makes it lighter or darker. */
function paintOnePetal(
  context: CanvasRenderingContext2D,
  random: () => number,
  length: number,
  wide: number,
  light: number,
): void {
  const bend = between(random, -0.08, 0.08) * wide;
  const outline = petalOutline(length, wide, bend);
  const base = context.createLinearGradient(0, 0, length, 0);
  base.addColorStop(0, hsl(30, 56, 25 + light));
  base.addColorStop(0.35, hsl(39, 60, 42 + light));
  base.addColorStop(0.8, hsl(44, 62, 52 + light));
  base.addColorStop(1, hsl(42, 56, 44 + light));
  fill(context, base, () => {
    traceBlob(context, outline, 0);
  });
  context.save();
  context.beginPath();
  traceBlob(context, outline, 0);
  context.clip();
  // The shade of one half, and the light of the other one: the petal is folded along its middle.
  fill(context, hsl(28, 55, 24, 0.26), () => {
    traceBlob(
      context,
      outline.map(({ x, y }) => p(x, y * 0.55 + wide * 0.3)),
      0,
    );
  });
  fill(context, hsl(50, 72, 74, 0.2), () => {
    traceBlob(
      context,
      outline.map(({ x, y }) => p(x, y * 0.4 - wide * 0.2)),
      0,
    );
  });
  for (let line = 0; line < 7; line++) {
    const y = ((line + 0.5) / 7 - 0.5) * wide * 0.86;
    const dark = line % 2 === 0;
    stroke(context, dark ? hsl(30, 54, 28, 0.3) : hsl(50, 74, 78, 0.26), dark ? 1.3 : 1, () => {
      context.moveTo(length * between(random, 0.02, 0.12), y * 0.6);
      context.quadraticCurveTo(
        length * 0.5,
        y * 1.05 + bend * 0.4,
        length * between(random, 0.76, 0.95),
        y * 0.4 + bend,
      );
    });
  }
  context.restore();
}

/** The size of the picture of one petal, in field units. */
export const PETAL_PICTURE = { width: 132, height: 58 };

/** Paints one petal of the front row, along +x. */
export function paintDivaPetal(): HTMLCanvasElement {
  const { width, height } = PETAL_PICTURE;
  return canvasOf(width, height, STAGE_SCALE * 1.4, (context) => {
    context.translate(-width / 2 + 2, 0);
    paintOnePetal(context, cosmeticRandom(511), width - 6, height - 6, 2);
  });
}

/** Paints a blossom from above without its front row: its soft shadow, the back row of petals and the heart of seeds. */
export function paintDivaBlossom(): HTMLCanvasElement {
  const random = cosmeticRandom(977);
  return canvasOf(BLOSSOM_REACH * 2, BLOSSOM_REACH * 2, STAGE_SCALE, (context) => {
    const middle = p(0, 0);
    fill(
      context,
      glow(context, p(8, 12), 0, 224, [
        hsl(80, 30, 8, 0.55),
        hsl(80, 30, 8, 0.5),
        hsl(80, 30, 8, 0.42),
        hsl(80, 30, 8, 0),
      ]),
      () => {
        traceOval(context, p(8, 12), 224, 224, 0, 0);
      },
    );
    // Some green sepals under it.
    for (let index = 0; index < 9; index++) {
      context.save();
      context.rotate((index / 9) * FULL + 0.2);
      context.translate(100, 0);
      fill(context, hsl(88, 30, between(random, 20, 27)), () => {
        traceBlob(context, petalOutline(104, 60, 6), 0);
      });
      context.restore();
    }
    for (let index = 0; index < DIVA.petals; index++) {
      context.save();
      context.rotate(((index + 0.5) / DIVA.petals) * FULL + between(random, -0.04, 0.04));
      context.translate(HEART_RADIUS - 16, 0);
      paintOnePetal(context, random, between(random, 104, 118), 48, -11);
      context.restore();
    }
    // The heart: a dome with rings of seeds, dark in the middle, with a ring of small brown flowers at its edge.
    fill(
      context,
      glow(context, p(-14, -16), 0, HEART_RADIUS * 1.18, [
        hsl(32, 36, 25),
        hsl(26, 40, 19),
        hsl(24, 42, 14),
        hsl(28, 46, 11),
      ]),
      () => {
        traceOval(context, middle, HEART_RADIUS, HEART_RADIUS, 0, 0);
      },
    );
    // The seeds lie in the spirals of a real sunflower: each next one is a golden angle farther.
    const seeds = 520;
    for (let index = 6; index < seeds; index++) {
      const far = Math.sqrt(index / seeds) * (HEART_RADIUS - 3);
      const angle = index * 2.39996;
      const at = p(Math.cos(angle) * far, Math.sin(angle) * far);
      const outer = far / HEART_RADIUS;
      const lit = 6 * ((-at.x - at.y) / HEART_RADIUS);
      const color =
        outer > 0.74
          ? hsl(35, 54, 32 + lit + between(random, -4, 5), 0.9)
          : hsl(28, 30, 21 + lit + between(random, -3, 4), 0.85);
      fill(context, color, () => {
        traceOval(context, at, 2.5 + outer * 1.4, 1.5 + outer * 0.7, angle, 0);
      });
      if (index % 3 !== 0) continue;
      fill(context, hsl(44, 50, 62, 0.35), () => {
        traceOval(context, p(at.x - 0.7, at.y - 0.8), 0.9, 0.6, angle, 0);
      });
    }
    // The dark edge under the petals gives it depth.
    stroke(context, hsl(24, 44, 9, 0.4), 7, () => {
      traceLine(
        context,
        Array.from({ length: 48 }, (_, index) => {
          const angle = (index / 48) * FULL;
          return p(Math.cos(angle) * (HEART_RADIUS - 2), Math.sin(angle) * (HEART_RADIUS - 2));
        }),
        0,
        true,
      );
    });
  });
}

import { DRILLMASTER } from "../content/drillmaster.ts";
import {
  DRILL_BACK,
  DRILL_FORE,
  DRILL_HELMET,
  DRILL_HIND,
  DRILL_TUBE,
  drillWingPicture,
  type DrillWingFrame,
} from "../models/drillwings.ts";
import { FIELD } from "../sim/field.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, FULL, hsl, type Point } from "./paint-shapes.ts";

// The painted pictures of the Drillmaster (`models/drillmaster.ts`): his amber wings, the skin of his body, and the wood of
// his arena (`drillmaster-marks-view.ts`): the deck of great logs, his holes, the cracks, the burls and the tip of his drill.
// All edges are soft, and the light comes from the top left.

/** Pixels for one unit of the figure (it is 4 times as large in the field), and for one field unit of the wood. */
const WING_SCALE = 5;
const SKIN_SCALE = 8;
const DECK_SCALE = 1.15;
const MARK_SCALE = 1.6;

const p = (x: number, y: number): Point => ({ x, y });

type WingPlan = { frame: DrillWingFrame; outline: Point[]; veins: [Point, Point, Point][] };

const FORE: WingPlan = {
  frame: DRILL_FORE,
  outline: [
    p(-1, -1),
    p(12, -3.2),
    p(28, -4),
    p(39, -2.6),
    p(43.5, 1.4),
    p(42, 5.6),
    p(34, 9.2),
    p(22, 10),
    p(10, 6.6),
    p(1, 2.4),
  ],
  veins: [
    [p(0, 0), p(20, -1.8), p(40, 0)],
    [p(0, 0.8), p(18, 1.6), p(40, 3.4)],
    [p(1, 1.4), p(15, 4), p(32, 8)],
    [p(25, -2.4), p(24, 2.6), p(27, 6.6)],
    [p(14, -1.8), p(14, 1.8), p(17, 5.6)],
    [p(34, -1.6), p(32.5, 1.8), p(34, 5)],
  ],
};

const HIND: WingPlan = {
  frame: DRILL_HIND,
  outline: [
    p(-1, -1),
    p(9, -2.8),
    p(20, -3),
    p(28, -0.4),
    p(29.6, 3.4),
    p(24, 7.6),
    p(13, 8),
    p(3, 3.6),
  ],
  veins: [
    [p(0, 0), p(14, -1.4), p(26, 1)],
    [p(0, 0.8), p(12, 2.2), p(24, 5.4)],
    [p(16, -1.6), p(16, 1.6), p(18, 4.6)],
  ],
};

/** A wing: "fore" or "hind", on the right side (1) or on the left side (-1, the mirror picture). Smoky and dull amber. */
export function paintDrillWing(kind: "fore" | "hind", side: 1 | -1): HTMLCanvasElement {
  const plan = kind === "fore" ? FORE : HIND;
  const { width, height, middleAlong, middleBehind } = drillWingPicture(plan.frame);
  const { to } = plan.frame;
  return canvasOf(width, height, WING_SCALE, (context) => {
    const random = cosmeticRandom(kind === "fore" ? 9101 : 9103);
    context.scale(side, -1);
    context.translate(-middleAlong, -middleBehind);
    const shape = () => {
      traceBlob(context, plan.outline, 0);
    };
    const ground = context.createLinearGradient(0, 0, to, 4);
    ground.addColorStop(0, hsl(30, 40, 20, 0.92));
    ground.addColorStop(0.4, hsl(32, 40, 36, 0.72));
    ground.addColorStop(0.8, hsl(32, 34, 46, 0.6));
    ground.addColorStop(1, hsl(24, 26, 26, 0.78));
    fill(context, ground, shape);
    context.save();
    context.beginPath();
    shape();
    context.clip();
    for (let dab = 0; dab < 22; dab++) {
      const at = p(between(random, 5, to), between(random, -3, 8));
      fill(context, hsl(34, 40, random() < 0.5 ? 66 : 28, 0.1), () => {
        traceOval(context, at, between(random, 3, 8), between(random, 0.6, 1.5), 0.12, 0);
      });
    }
    context.restore();
    for (const [from, over, end] of plan.veins)
      stroke(context, hsl(24, 42, 14, 0.7), 0.5, () => {
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(over.x, over.y, end.x, end.y);
      });
    stroke(context, hsl(24, 40, 12, 0.85), 1.1, () => {
      context.moveTo(0, -0.6);
      context.quadraticCurveTo(22, -4.6, 39, -1.8);
    });
    context.globalCompositeOperation = "destination-out";
    stroke(context, "rgba(0, 0, 0, 0.35)", 1.2, shape);
  });
}

/** Pale dust: many small soft dabs around a place. */
function paintDust(
  context: CanvasRenderingContext2D,
  random: () => number,
  at: Point,
  size: Point,
  count: number,
): void {
  for (let dab = 0; dab < count; dab++) {
    const angle = between(random, 0, FULL);
    const far = Math.sqrt(random());
    const place = p(at.x + Math.cos(angle) * far * size.x, at.y + Math.sin(angle) * far * size.y);
    fill(context, hsl(34, 26, between(random, 58, 74), 0.34 * (1.1 - far)), () => {
      traceOval(context, place, between(random, 0.3, 1.1), between(random, 0.2, 0.7), angle, 0);
    });
  }
}

/** His back: black fur, two ochre patches, an old strap of leather, and dust on both shoulders. */
export function paintDrillBack(): HTMLCanvasElement {
  const { width, height } = DRILL_BACK;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    const random = cosmeticRandom(9111);
    context.scale(1, -1);
    fill(
      context,
      glow(context, p(-4, 4), 0, 16, [
        hsl(22, 12, 26),
        hsl(20, 14, 14),
        hsl(18, 16, 8),
        hsl(18, 16, 7, 0),
      ]),
      () => {
        traceOval(context, p(0, 0), 12.6, 12, 0, 0);
      },
    );
    for (const side of [-1, 1])
      fill(
        context,
        glow(context, p(side * 7.6, -3.4), 0, 5, [
          hsl(38, 42, 46, 0.95),
          hsl(36, 42, 34, 0.7),
          hsl(34, 40, 26, 0),
        ]),
        () => {
          traceOval(context, p(side * 7.6, -3.4), 5, 4.2, side * 0.6, 0);
        },
      );
    for (let hair = 0; hair < 560; hair++) {
      const angle = between(random, 0, FULL);
      const far = Math.sqrt(random());
      const at = p(Math.cos(angle) * far * 11, Math.sin(angle) * far * 10.4);
      const light = Math.max((-Math.cos(angle) + Math.sin(angle)) * 0.5 * far, 0);
      const turn = angle + between(random, -0.5, 0.5);
      const long = between(random, 1, 2.4);
      stroke(context, hsl(26, 14, 13 + light * 30 + between(random, -4, 7), 0.6), 0.34, () => {
        context.moveTo(at.x, at.y);
        context.lineTo(at.x + Math.cos(turn) * long, at.y + Math.sin(turn) * long);
      });
    }
    // The strap of his tool belt, across his back.
    const strap = (shift: number) => () => {
      context.moveTo(-9.5, 8 + shift);
      context.quadraticCurveTo(1, 2 + shift, 9.5, -8.4 + shift);
    };
    stroke(context, hsl(20, 30, 5, 0.5), 4.2, strap(-0.5));
    stroke(context, hsl(22, 34, 24), 3.2, strap(0));
    stroke(context, hsl(26, 32, 40, 0.5), 0.6, strap(1.1));
    for (const [x, y] of [
      [-6, 5.9],
      [0, 2],
      [5.6, -3.4],
    ] as const)
      fill(
        context,
        glow(context, p(x - 0.3, y + 0.3), 0, 1.2, [hsl(40, 8, 74), hsl(30, 6, 34)]),
        () => {
          traceOval(context, p(x, y), 0.9, 0.9, 0, 0);
        },
      );
    paintDust(context, random, p(-7.6, 5), p(4.4, 4), 130);
    paintDust(context, random, p(7.8, 5), p(4.4, 4), 130);
  });
}

/** His long tube: rings in black and dull ochre, soft and round, with short hairs and sawdust in the folds. */
export function paintDrillTube(): HTMLCanvasElement {
  const { width, height } = DRILL_TUBE;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    const random = cosmeticRandom(9123);
    context.scale(1, -1);
    const shape = () => {
      // The end at the drill (up in the picture) is narrower.
      traceBlob(
        context,
        [
          p(-9.6, -15),
          p(-10.6, -4),
          p(-9.4, 8),
          p(-6, 17.6),
          p(6, 17.6),
          p(9.4, 8),
          p(10.6, -4),
          p(9.6, -15),
          p(4, -18),
          p(-4, -18),
        ],
        0,
      );
    };
    context.save();
    context.beginPath();
    shape();
    context.clip();
    fill(context, hsl(20, 14, 10), () => {
      context.rect(-11, -19, 22, 38);
    });
    // The ochre rings: each one has an uneven edge.
    for (const [from, to] of [
      [-13.4, -9],
      [-4, 1],
      [6.4, 10.6],
      [14.6, 16.6],
    ] as const) {
      const edge = (y: number, bow: number) => {
        for (let x = 11; x >= -11; x -= 1.4)
          context.lineTo(x, y - bow * (1 - (x / 11) ** 2) + between(random, -0.35, 0.35));
      };
      fill(context, hsl(38, 42, 37), () => {
        context.moveTo(-11, from);
        for (let x = -11; x <= 11; x += 1.4)
          context.lineTo(x, from - 1.6 * (1 - (x / 11) ** 2) + between(random, -0.35, 0.35));
        edge(to, 1.6);
        context.closePath();
      });
    }
    // Round: the light at the top left, the shade at the right.
    const round = context.createLinearGradient(-11, 0, 11, 0);
    round.addColorStop(0, hsl(20, 30, 4, 0.72));
    round.addColorStop(0.22, hsl(36, 40, 70, 0.12));
    round.addColorStop(0.36, hsl(40, 40, 84, 0.26));
    round.addColorStop(0.56, hsl(30, 30, 20, 0));
    round.addColorStop(1, hsl(18, 34, 3, 0.82));
    fill(context, round, () => {
      context.rect(-11, -19, 22, 38);
    });
    // The folds between the rings.
    for (const y of [-14.4, -8.6, -4.4, 1.4, 6, 11, 14.4]) {
      stroke(context, hsl(18, 34, 4, 0.7), 1, () => {
        context.moveTo(-11, y);
        context.quadraticCurveTo(0, y - 3.2, 11, y);
      });
      stroke(context, hsl(36, 30, 72, 0.22), 0.4, () => {
        context.moveTo(-9, y + 0.8);
        context.quadraticCurveTo(-2, y - 1.7, 7, y - 0.2);
      });
    }
    for (let hair = 0; hair < 190; hair++) {
      const at = p(between(random, -9, 9), between(random, -16, 16));
      stroke(context, hsl(32, 26, between(random, 18, 58), 0.4), 0.24, () => {
        context.moveTo(at.x, at.y);
        context.lineTo(at.x + between(random, -0.4, 0.4), at.y + between(random, 0.8, 1.9));
      });
    }
    paintDust(context, random, p(-2, -14), p(7, 2), 70);
    context.restore();
  });
}

/** His helmet: half a hazelnut shell with its stripes, dents, and a scratch. */
export function paintDrillHelmet(): HTMLCanvasElement {
  const { width, height } = DRILL_HELMET;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    const random = cosmeticRandom(9133);
    context.scale(1, -1);
    const shape = () => {
      traceBlob(
        context,
        [p(-9.6, -4.6), p(-9.4, 3), p(-5, 7.2), p(5, 7.2), p(9.4, 3), p(9.6, -4.6), p(0, -6.6)],
        0,
      );
    };
    fill(
      context,
      glow(context, p(-3.4, 3), 0, 12.6, [hsl(30, 40, 52), hsl(27, 42, 36), hsl(22, 44, 19)]),
      shape,
    );
    context.save();
    context.beginPath();
    shape();
    context.clip();
    for (let line = -6; line <= 6; line++) {
      const x = line * 1.5 + between(random, -0.3, 0.3);
      stroke(context, hsl(22, 44, 16, 0.34), between(random, 0.3, 0.8), () => {
        context.moveTo(x * 1.15, -6);
        context.quadraticCurveTo(x * 1.3, 1, x * 0.5, 7.4);
      });
    }
    // The pale brim where the shell broke.
    stroke(context, hsl(34, 36, 62, 0.8), 1, () => {
      context.moveTo(-9, -4.4);
      context.quadraticCurveTo(0, -7.4, 9, -4.4);
    });
    fill(context, hsl(22, 44, 12, 0.5), () => {
      traceOval(context, p(3.6, 2.4), 1.7, 1.1, 0.5, 0);
    });
    stroke(context, hsl(34, 36, 70, 0.6), 0.35, () => {
      context.moveTo(-5.4, 4.2);
      context.lineTo(-2.2, 0.2);
    });
    paintDust(context, random, p(0, 3), p(7, 3.4), 60);
    context.restore();
    context.globalCompositeOperation = "destination-out";
    stroke(context, "rgba(0, 0, 0, 0.3)", 0.7, shape);
  });
}

/**
 * The light and the shade on a log that rolls: they stay while the bark turns under them. Dark at both edges and at the
 * ends, with a soft light near the top.
 */
export function paintDrillLogShade(): HTMLCanvasElement {
  return canvasOf(1, 1, 160, (context) => {
    const round = context.createLinearGradient(0, -0.5, 0, 0.5);
    round.addColorStop(0, hsl(20, 34, 4, 0.86));
    round.addColorStop(0.14, hsl(20, 34, 5, 0.4));
    round.addColorStop(0.3, hsl(36, 30, 78, 0.2));
    round.addColorStop(0.44, hsl(36, 30, 70, 0.04));
    round.addColorStop(0.72, hsl(20, 34, 5, 0.36));
    round.addColorStop(1, hsl(20, 34, 3, 0.94));
    fill(context, round, () => {
      context.rect(-0.5, -0.5, 1, 1);
    });
    for (const side of [-1, 1]) {
      const end = context.createLinearGradient(side * 0.5, 0, side * 0.4, 0);
      end.addColorStop(0, hsl(20, 34, 4, 0.75));
      end.addColorStop(1, hsl(20, 34, 4, 0));
      fill(context, end, () => {
        context.rect(side > 0 ? 0.4 : -0.5, -0.5, 0.1, 1);
      });
    }
  });
}

// ---- The wood of the arena ----

/** The deck is wider than the field: its ends are out of the picture on both sides. */
export const DECK_WIDE = FIELD.width + 40;

/** The soft shade of the deck on the ground reaches this far over its top and its bottom edge. */
export const DECK_SHADE = 24;

/** One log of the deck, in field units, with its middle at (0, `y`) (`y` goes down here): bark in dull gray brown. */
function paintDeckLog(context: CanvasRenderingContext2D, y: number, seed: number): void {
  const random = cosmeticRandom(seed);
  const { thick } = DRILLMASTER.deck;
  const half = thick / 2;
  const hue = between(random, 24, 34);
  const wide = DECK_WIDE / 2;
  context.save();
  context.translate(0, y);
  // Each log ends at another place at the side edges of the picture: the ground of the scene shows there.
  const left = -between(random, 700, 835);
  const right = between(random, 700, 835);
  const outline = () => {
    context.moveTo(left + 16, -half);
    context.lineTo(right - 16, -half);
    context.quadraticCurveTo(right + 14, 0, right - 16, half);
    context.lineTo(left + 16, half);
    context.quadraticCurveTo(left - 14, 0, left + 16, -half);
  };
  for (const [grow, dark] of [
    [44, 0.1],
    [28, 0.16],
    [14, 0.24],
  ] as const)
    stroke(context, hsl(20, 30, 3, dark), grow, outline);
  context.beginPath();
  outline();
  context.clip();
  const ground = context.createLinearGradient(0, -half, 0, half);
  ground.addColorStop(0, hsl(hue, 16, 15));
  ground.addColorStop(0.16, hsl(hue, 15, 26));
  ground.addColorStop(0.36, hsl(hue, 14, 33));
  ground.addColorStop(0.7, hsl(hue, 16, 23));
  ground.addColorStop(1, hsl(hue, 20, 9));
  fill(context, ground, () => {
    context.rect(-wide, -half, wide * 2, thick);
  });
  /** How much light a place gets: the log is round, and the light comes from the top. */
  const lit = (at: number) => 1 - Math.min(Math.abs(at + half * 0.3) / half, 1);
  // The plates of the bark: long uneven scales with a dark gap under each one.
  for (let plate = 0; plate < 250; plate++) {
    const at = p(between(random, -wide, wide), between(random, -half, half));
    const long = between(random, 26, 92);
    const high = between(random, 4, 10) * (0.45 + 0.6 * lit(at.y));
    const tone = 15 + 19 * lit(at.y) + between(random, -4, 4);
    fill(context, hsl(hue, 18, tone * 0.4, 0.42), () => {
      traceOval(context, p(at.x + 1, at.y + high * 0.5), long / 2, high * 0.7, 0.01, 0);
    });
    fill(context, hsl(hue + between(random, -4, 6), 13, tone, 0.62), () => {
      traceBlob(
        context,
        Array.from({ length: 8 }, (_, corner) => {
          const angle = (corner / 8) * FULL;
          const uneven = between(random, 0.75, 1.15);
          return p(
            at.x + Math.cos(angle) * (long / 2) * uneven,
            at.y + Math.sin(angle) * (high / 2) * uneven,
          );
        }),
        0,
      );
    });
  }
  // Deep furrows along the bark.
  for (let furrow = 0; furrow < 70; furrow++) {
    const at = p(between(random, -wide, wide), between(random, -half * 0.9, half * 0.9));
    const long = between(random, 40, 150);
    stroke(context, hsl(hue, 22, 6, 0.4), between(random, 0.8, 2.4), () => {
      context.moveTo(at.x - long / 2, at.y);
      context.quadraticCurveTo(at.x, at.y + between(random, -5, 5), at.x + long / 2, at.y);
    });
  }
  // Moss and lichen in soft spots, dull.
  for (let spot = 0; spot < 9; spot++) {
    const at = p(between(random, -wide, wide), between(random, -half * 0.75, half * 0.2));
    const moss = random() < 0.55;
    for (let dab = 0; dab < 26; dab++) {
      const angle = between(random, 0, FULL);
      const far = Math.sqrt(random()) * 26;
      const tone = moss
        ? hsl(78, 22, between(random, 17, 29), 0.24)
        : hsl(70, 9, between(random, 36, 48), 0.2);
      fill(context, tone, () => {
        traceOval(
          context,
          p(at.x + Math.cos(angle) * far * 1.7, at.y + Math.sin(angle) * far * 0.7),
          between(random, 2, 7),
          between(random, 1.4, 4),
          0,
          0,
        );
      });
    }
  }
  // Two or three knots of old branches.
  for (let knot = 0; knot < 3; knot++) {
    const at = p(
      -wide * 0.72 + knot * wide * 0.66 + between(random, -110, 110),
      between(random, -26, 18),
    );
    paintKnot(context, random, at, between(random, 11, 17), hue);
  }
  // The sawn ends: pale and dusty.
  for (const [x, side] of [
    [left, 1],
    [right, -1],
  ] as const) {
    const cut = context.createLinearGradient(x, 0, x + side * 30, 0);
    cut.addColorStop(0, hsl(32, 26, 46, 0.95));
    cut.addColorStop(0.45, hsl(30, 26, 34, 0.7));
    cut.addColorStop(1, hsl(28, 20, 24, 0));
    fill(context, cut, () => {
      context.rect(Math.min(x, x + side * 30), -half, 30, thick);
    });
  }
  // The shade between two logs.
  for (const [from, to] of [
    [-half, -half + 20],
    [half, half - 34],
  ] as const) {
    const shade = context.createLinearGradient(0, from, 0, to);
    shade.addColorStop(0, hsl(20, 30, 3, 0.85));
    shade.addColorStop(1, hsl(20, 30, 3, 0));
    fill(context, shade, () => {
      context.rect(-wide, Math.min(from, to), wide * 2, Math.abs(to - from));
    });
  }
  context.restore();
}

/** A knot in the wood: rings around the place of an old branch. */
function paintKnot(
  context: CanvasRenderingContext2D,
  random: () => number,
  at: Point,
  size: number,
  hue: number,
): void {
  fill(
    context,
    glow(context, at, 0, size * 1.5, [
      hsl(hue, 24, 10, 0.9),
      hsl(hue, 18, 27, 0.8),
      hsl(hue, 16, 22, 0),
    ]),
    () => {
      traceOval(context, at, size * 1.5, size * 1.2, 0, 0);
    },
  );
  for (const ring of [0.45, 0.7, 0.95])
    stroke(context, hsl(hue, 18, ring > 0.8 ? 36 : 14, 0.5), 1.5, () => {
      traceOval(
        context,
        p(at.x + between(random, -1, 1), at.y),
        size * ring * 1.2,
        size * ring * 0.9,
        0.1,
        0,
      );
    });
}

/** The logs of the deck. "top" is its highest log alone (it rolls away in phase 3), "deck" are all others. */
export function paintDrillDeck(part: "top" | "deck"): HTMLCanvasElement {
  const { rows, thick } = DRILLMASTER.deck;
  const count = part === "top" ? 1 : rows.length - 1;
  const high = count * thick;
  return canvasOf(DECK_WIDE, high + 2 * DECK_SHADE, DECK_SCALE, (context) => {
    for (let row = 0; row < count; row++)
      paintDeckLog(
        context,
        -high / 2 + (row + 0.5) * thick,
        part === "top" ? 9201 : 9211 + row * 13,
      );
  });
}

/** An open hole: dark and deep, with a pale torn rim of fresh wood and splinters around it. */
export function paintDrillHole(): HTMLCanvasElement {
  return canvasOf(128, 128, MARK_SCALE, (context) => {
    const random = cosmeticRandom(9301);
    // The sawdust around it.
    for (let dab = 0; dab < 110; dab++) {
      const angle = between(random, 0, FULL);
      const far = 34 + 24 * random() ** 1.6;
      fill(context, hsl(32, 30, between(random, 48, 62), 0.3), () => {
        traceOval(context, p(Math.cos(angle) * far, Math.sin(angle) * far), 3.4, 2, angle, 0);
      });
    }
    // The splinters stand up around the hole.
    for (let splinter = 0; splinter < 26; splinter++) {
      const angle = (splinter / 26) * FULL + between(random, -0.08, 0.08);
      const long = between(random, 38, 50);
      const thin = 0.13;
      fill(context, hsl(31, 34, between(random, 42, 60)), () => {
        context.moveTo(Math.cos(angle - thin) * 29, Math.sin(angle - thin) * 29);
        context.lineTo(Math.cos(angle) * long, Math.sin(angle) * long);
        context.lineTo(Math.cos(angle + thin) * 29, Math.sin(angle + thin) * 29);
      });
    }
    fill(
      context,
      glow(context, p(4, 6), 0, 36, [
        hsl(16, 40, 2),
        hsl(18, 40, 4),
        hsl(22, 40, 12),
        hsl(28, 36, 34),
      ]),
      () => {
        traceOval(context, p(0, 0), 34, 33, 0, 0);
      },
    );
    // The thread that the drill left in the wall.
    for (const [far, tone] of [
      [29, 26],
      [24, 17],
      [18.6, 11],
    ] as const)
      stroke(context, hsl(27, 38, tone, 0.75), 2.2, () => {
        context.arc(1, 1.6, far, 0.35, 3.5);
      });
  });
}

/** Resin: it fills an old hole. Dull and dark, with a soft light. */
export function paintDrillResin(): HTMLCanvasElement {
  return canvasOf(80, 80, MARK_SCALE, (context) => {
    fill(
      context,
      glow(context, p(-8, -10), 0, 40, [hsl(24, 52, 40), hsl(20, 58, 25), hsl(16, 56, 13)]),
      () => {
        traceBlob(
          context,
          [
            p(-34, 4),
            p(-30, -22),
            p(-6, -35),
            p(22, -30),
            p(35, -6),
            p(28, 24),
            p(4, 35),
            p(-24, 28),
          ],
          0,
        );
      },
    );
    fill(context, hsl(32, 50, 72, 0.4), () => {
      traceOval(context, p(-11, -14), 9, 4.4, -0.6, 0);
    });
  });
}

/** A piece of the way of his drill: the bark is raised and cracked in the middle. It lies along x. */
export function paintDrillCrack(): HTMLCanvasElement {
  return canvasOf(76, 72, MARK_SCALE, (context) => {
    const random = cosmeticRandom(9321);
    fill(
      context,
      glow(context, p(0, 0), 0, 36, [
        hsl(28, 18, 34, 0.9),
        hsl(28, 18, 26, 0.5),
        hsl(28, 18, 20, 0),
      ]),
      () => {
        traceOval(context, p(0, 0), 37, 33, 0, 0);
      },
    );
    for (const side of [-1, 1])
      for (let plate = 0; plate < 5; plate++) {
        const x = -28 + plate * 14 + between(random, -3, 3);
        fill(context, hsl(28, 15, side < 0 ? 40 : 24, 0.85), () => {
          context.moveTo(x - 8, side * 5);
          context.lineTo(x + between(random, -4, 4), side * between(random, 19, 27));
          context.lineTo(x + 8, side * 6);
        });
      }
    fill(context, hsl(18, 40, 4, 0.92), () => {
      context.moveTo(-38, 0);
      for (let x = -30; x <= 38; x += 8) context.lineTo(x, -between(random, 2.4, 7));
      for (let x = 38; x >= -38; x -= 8) context.lineTo(x, between(random, 2.4, 7));
    });
    for (let chip = 0; chip < 12; chip++)
      fill(context, hsl(32, 36, between(random, 50, 64), 0.8), () => {
        traceOval(
          context,
          p(between(random, -34, 34), between(random, -14, 14)),
          between(random, 1.4, 3.6),
          between(random, 0.7, 1.5),
          between(random, 0, 3),
          0,
        );
      });
  });
}

/** The bark breaks open in a star: he comes out here. */
export function paintDrillStar(): HTMLCanvasElement {
  return canvasOf(190, 190, MARK_SCALE, (context) => {
    const random = cosmeticRandom(9331);
    fill(
      context,
      glow(context, p(-10, -12), 0, 82, [
        hsl(30, 18, 46, 0.95),
        hsl(28, 18, 33, 0.85),
        hsl(26, 20, 16, 0),
      ]),
      () => {
        traceOval(context, p(0, 0), 82, 78, 0, 0);
      },
    );
    for (let ray = 0; ray < 11; ray++) {
      const angle = (ray / 11) * FULL + between(random, -0.14, 0.14);
      const long = between(random, 56, 88);
      const wide = between(random, 0.09, 0.16);
      const bend = angle + between(random, -0.12, 0.12);
      fill(context, hsl(18, 40, 4, 0.9), () => {
        context.moveTo(Math.cos(angle - wide) * 12, Math.sin(angle - wide) * 12);
        context.quadraticCurveTo(
          Math.cos(bend) * long * 0.6,
          Math.sin(bend) * long * 0.6,
          Math.cos(angle) * long,
          Math.sin(angle) * long,
        );
        context.lineTo(Math.cos(angle + wide) * 12, Math.sin(angle + wide) * 12);
      });
    }
    fill(context, hsl(18, 40, 4), () => {
      traceOval(context, p(0, 0), 13, 13, 0, 0);
    });
  });
}

/** A burl in the way of a seam: hard wood with rings. No splinter flies there. */
export function paintDrillBurl(): HTMLCanvasElement {
  return canvasOf(96, 96, MARK_SCALE, (context) => {
    const random = cosmeticRandom(9341);
    fill(
      context,
      glow(context, p(-9, -11), 0, 45, [
        hsl(74, 16, 50),
        hsl(66, 16, 34),
        hsl(40, 24, 15),
        hsl(30, 26, 8, 0),
      ]),
      () => {
        traceOval(context, p(0, 0), 44, 40, 0.1, 0);
      },
    );
    for (const ring of [10, 18, 26, 33])
      stroke(context, hsl(44, 26, 14, 0.5), 2, () => {
        traceOval(
          context,
          p(between(random, -2, 2), between(random, -2, 2)),
          ring,
          ring * 0.88,
          0.2,
          0,
        );
      });
  });
}

/** The tip of his drill, seen from above: dark steel with the spiral of its blades. It turns around its middle. */
export function paintDrillTip(): HTMLCanvasElement {
  return canvasOf(80, 80, MARK_SCALE * 1.5, (context) => {
    // A ring of fresh sawdust that it throws up.
    const random = cosmeticRandom(9351);
    for (let dab = 0; dab < 90; dab++) {
      const angle = between(random, 0, FULL);
      const far = between(random, 26, 37);
      fill(context, hsl(32, 34, between(random, 54, 72), 0.6), () => {
        traceOval(context, p(Math.cos(angle) * far, Math.sin(angle) * far), 3, 1.5, angle + 1.2, 0);
      });
    }
    fill(
      context,
      glow(context, p(0, 0), 0, 29, [
        hsl(30, 5, 66),
        hsl(30, 5, 40),
        hsl(30, 8, 22),
        hsl(24, 10, 12, 0.1),
      ]),
      () => {
        traceOval(context, p(0, 0), 29, 29, 0, 0);
      },
    );
    for (const start of [0, FULL / 2]) {
      const arm = (shift: number) => () => {
        for (let step = 0; step <= 26; step++) {
          const part = step / 26;
          const angle = start + part * 5 + shift;
          const far = 3 + 25 * part;
          if (step === 0) context.moveTo(Math.cos(angle) * far, Math.sin(angle) * far);
          else context.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
        }
      };
      stroke(context, hsl(24, 16, 7, 0.9), 6, arm(0));
      stroke(context, hsl(36, 12, 78, 0.85), 2.2, arm(0.24));
    }
    fill(context, hsl(36, 14, 84), () => {
      traceOval(context, p(0, 0), 4.4, 4.4, 0, 0);
    });
  });
}

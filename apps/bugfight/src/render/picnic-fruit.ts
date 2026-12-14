import { strokeRoot } from "./tree-painter.ts";
import {
  fill,
  FULL,
  glow,
  stroke,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  leaf,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import {
  at,
  outlineShade,
  paintBall,
  roundShade,
  within,
  type Context,
} from "./picnic-form-kit.ts";
import { ringPiece } from "./picnic-form-shapes.ts";

/**
 * The painters of the giant fruit of the picnic, from above: a water melon, its slices and its rinds, a cut orange, an
 * apple, grapes, and cherries with their stones (the shots of Seven). Each painter draws in the units of its fruit: its
 * middle is at (0, 0).
 * The flesh of the melon is a dull dark red: pink means danger, and the red enemies must show on it.
 */

type Random = () => number;

const ORIGIN: Point = { x: 0, y: 0 };
const RIND: Tone = { hue: 100, saturation: 26, lightness: 33 };
const STRIPE: Tone = { hue: 138, saturation: 36, lightness: 12 };
const PITH: Tone = { hue: 84, saturation: 22, lightness: 54 };
const FLESH: Tone = { hue: 4, saturation: 34, lightness: 25 };
const SEED: Tone = { hue: 20, saturation: 26, lightness: 8 };
const ORANGE: Tone = { hue: 23, saturation: 56, lightness: 33 };
const PEEL: Tone = { hue: 25, saturation: 60, lightness: 37 };
const APPLE: Tone = { hue: 84, saturation: 34, lightness: 34 };
const CHEEK: Tone = { hue: 8, saturation: 44, lightness: 26 };
const CHERRY: Tone = { hue: 350, saturation: 44, lightness: 16 };
const STONE: Tone = { hue: 30, saturation: 24, lightness: 45 };
const STEM: Tone = { hue: 82, saturation: 26, lightness: 30 };
const LEAF: Tone = { hue: 116, saturation: 34, lightness: 24 };

/** Paints a whole water melon from above: a huge dome with dark ragged stripes that run from its stem to its edge. */
export function paintMelon(context: Context, random: Random, radius: number): void {
  roundShade(context, radius, radius * 0.2, 0.95);
  const disc = () => {
    traceOval(context, ORIGIN, radius, radius, 0, 0);
  };
  const pole = { x: -radius * 0.24, y: radius * 0.1 };
  fill(context, toneColor(RIND, 0), disc);
  within(context, disc, () => {
    // Fine pale veins between the stripes.
    for (let vein = 0; vein < 90; vein++) {
      const turn = random() * FULL;
      const from = away(pole, turn, radius * between(random, 0.1, 0.9));
      const to = away(
        from,
        turn + between(random, -0.6, 0.6),
        radius * between(random, 0.05, 0.16),
      );
      stroke(
        context,
        toneColor(RIND, random() < 0.5 ? -9 : 7, 0.45),
        between(random, 1.5, 4),
        () => {
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        },
      );
    }
    const stripes = 13;
    for (let index = 0; index < stripes; index++) {
      const turn = ((index + between(random, -0.16, 0.16)) / stripes) * FULL;
      const steps = 26;
      const points = Array.from({ length: steps }, (_, step) => {
        const part = step / (steps - 1);
        const sway = 0.05 * Math.sin(part * 9 + index * 2) + between(random, -0.022, 0.022);
        return away(pole, turn + sway, radius * (0.07 + 1.35 * part));
      });
      for (const [lift, alpha, grow] of [
        [5, 0.4, 1.4],
        [0, 0.95, 1],
        [-5, 0.5, 0.45],
      ] as const) {
        const one = {
          points,
          widths: points.map((_, step) => {
            const part = step / (steps - 1);
            const ragged = 0.72 + 0.5 * Math.abs(Math.sin(step * 2.3 + index));
            return radius * 0.2 * Math.sin(Math.PI * Math.min(part * 1.1 + 0.06, 0.82)) * ragged;
          }),
        };
        strokeRoot(
          context,
          one,
          toneColor(STRIPE, lift, alpha),
          (width) => width * grow,
          () => ORIGIN,
        );
      }
    }
    fill(
      context,
      glow(context, { x: -radius * 0.38, y: -radius * 0.44 }, 0, radius * 1.65, [
        hsl(70, 30, 84, 0.3),
        hsl(70, 30, 84, 0.04),
        hsl(190, 40, 4, 0.3),
        hsl(190, 40, 3, 0.78),
      ]),
      disc,
    );
    stroke(context, hsl(40, 40, 54, 0.2), radius * 0.035, () => {
      context.arc(0, 0, radius * 0.965, 0.1, 1.5);
    });
  });
  // The dry stem in its dent.
  fill(
    context,
    glow(context, pole, 0, radius * 0.17, [hsl(90, 30, 6, 0.8), hsl(90, 30, 6, 0)]),
    () => {
      traceOval(context, pole, radius * 0.17, radius * 0.17, 0, 0);
    },
  );
  for (const [wide, lift, by] of [
    [0.062, -12, 4],
    [0.05, 2, 0],
    [0.016, 16, -3],
  ] as const) {
    stroke(context, toneColor({ ...STEM, hue: 46 }, lift), radius * wide, () => {
      context.moveTo(pole.x + by, pole.y + by);
      context.quadraticCurveTo(
        pole.x + radius * 0.14 + by,
        pole.y - radius * 0.06 + by,
        pole.x + radius * 0.16 + by,
        pole.y - radius * 0.2 + by,
      );
    });
  }
  fill(context, hsl(60, 24, 92, 0.34), () => {
    const spot = { x: -radius * 0.42, y: -radius * 0.5 };
    traceOval(context, spot, radius * 0.17, radius * 0.07, -0.72, 0);
  });
}

/** Paints the seeds of a melon in the flesh: dark drops in rows that point to the tip of the slice. */
function paintSeeds(context: Context, random: Random, radius: number, wide: number): void {
  for (const far of [0.44, 0.58, 0.71]) {
    const count = Math.max(Math.round((far * radius * wide) / 46), 1);
    for (let index = 0; index < count; index++) {
      const turn = -wide / 2 + (wide * (index + 0.5 + between(random, -0.2, 0.2))) / count;
      const place = away(ORIGIN, turn, radius * (far + between(random, -0.04, 0.04)));
      at(context, place, turn, () => {
        paintMelonSeed(context, radius * 0.033);
      });
    }
  }
}

/** Paints one seed of a melon: a flat dark drop with a light. Its tip points to -x. */
export function paintMelonSeed(context: Context, size: number): void {
  const drop = (by: number) => () => {
    context.moveTo(-size * 1.3 + by, by);
    context.quadraticCurveTo(
      -size * 0.2 + by,
      -size * 0.95 + by,
      size * 0.7 + by,
      -size * 0.4 + by,
    );
    context.quadraticCurveTo(size * 1.3 + by, by, size * 0.7 + by, size * 0.4 + by);
    context.quadraticCurveTo(-size * 0.2 + by, size * 0.95 + by, -size * 1.3 + by, by);
  };
  fill(context, hsl(10, 40, 4, 0.5), drop(size * 0.3));
  fill(context, toneColor(SEED, 0), drop(0));
  fill(context, hsl(210, 16, 78, 0.5), () => {
    traceOval(context, { x: size * 0.2, y: -size * 0.26 }, size * 0.3, size * 0.1, 0.2, 0);
  });
}

/**
 * Paints a slice of a water melon that lies flat: its tip at the middle of the melon, its flesh with seeds, the pale
 * pith and the green rind. `wide` is its angle. `bites` are gone from its tip.
 */
export function paintMelonSlice(
  context: Context,
  random: Random,
  radius: number,
  wide: number,
  bites: number,
): void {
  context.translate(-radius * 0.6, 0);
  const piece = (inner: number, outer: number) => ringPiece(inner, outer, -wide / 2, wide / 2, 18);
  // The teeth left round marks at the tip.
  const tip = bites > 0 ? radius * 0.32 : 0;
  const teeth = Array.from({ length: 13 }, (_, step) => {
    const part = step / 12;
    const deep = Math.abs(Math.sin(part * Math.PI * (bites + 1)));
    return away(ORIGIN, wide / 2 - wide * part, tip + radius * 0.08 * deep);
  });
  const front = bites > 0 ? teeth : [ORIGIN];
  const outline = [...front, ...piece(0, radius).slice(1)];
  outlineShade(context, outline, radius * 0.06, 0.9);
  const trace = (points: Point[]) => () => {
    traceLine(context, points, 0, true);
  };
  within(context, trace(outline), () => {
    fill(
      context,
      glow(context, ORIGIN, 0, radius, [
        toneColor(FLESH, 1),
        toneColor(FLESH, 2),
        toneColor(FLESH, 0),
        toneColor(FLESH, 5),
        toneColor({ hue: 18, saturation: 26, lightness: 40 }, 0),
      ]),
      trace(outline),
    );
    // Fine grain in the flesh, from the tip out.
    for (const lift of [-7, 8]) {
      fill(context, toneColor(FLESH, lift, 0.4), () => {
        for (let grain = 0; grain < 170; grain++) {
          const turn = between(random, -wide / 2, wide / 2);
          const place = away(ORIGIN, turn, radius * 0.86 * Math.sqrt(random()));
          traceOval(context, place, between(random, 3, 9), between(random, 1, 2.4), turn, 0);
        }
      });
    }
    fill(context, toneColor(PITH, 0), trace(piece(radius * 0.87, radius)));
    fill(context, toneColor(PITH, -9, 0.7), trace(piece(radius * 0.915, radius)));
    fill(context, toneColor(STRIPE, 5), trace(piece(radius * 0.95, radius)));
    stroke(context, toneColor(RIND, 4, 0.8), radius * 0.012, () => {
      context.arc(0, 0, radius * 0.962, -wide / 2, wide / 2);
    });
    paintSeeds(context, random, radius, wide);
    fill(
      context,
      glow(context, { x: radius * 0.3, y: -radius * 0.3 }, 0, radius * 1.1, [
        hsl(30, 30, 88, 0.12),
        hsl(30, 30, 88, 0),
        hsl(230, 40, 4, 0.36),
      ]),
      trace(outline),
    );
  });
  // Wet light along the edge of the cut.
  stroke(context, hsl(30, 26, 80, 0.3), 3, () => {
    const from = away(ORIGIN, -wide / 2, radius * 0.4);
    const to = away(ORIGIN, -wide / 2, radius * 0.84);
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
  });
}

/** Paints a rind that somebody ate empty: a bow of green and pith with the marks of the teeth, and a little red. */
export function paintEatenRind(
  context: Context,
  random: Random,
  radius: number,
  wide: number,
): void {
  context.translate(-radius * 0.82, 0);
  const steps = 60;
  const bites = Math.round(wide * 4.2);
  const inner = Array.from({ length: steps + 1 }, (_, step) => {
    const part = step / steps;
    const tooth = Math.abs(Math.sin(part * Math.PI * bites));
    return away(ORIGIN, wide / 2 - wide * part, radius * (0.75 + 0.07 * tooth));
  });
  const outer = ringPiece(0, radius, -wide / 2, wide / 2, 20).slice(1);
  const outline = [...outer, ...inner];
  outlineShade(context, outline, radius * 0.05, 0.85);
  const trace = () => {
    traceLine(context, outline, 0, true);
  };
  within(context, trace, () => {
    fill(context, toneColor(FLESH, 4), trace);
    const bow = (from: number, color: string) => {
      fill(context, color, () => {
        traceLine(context, ringPiece(radius * from, radius, -wide / 2, wide / 2, 20), 0, true);
      });
    };
    bow(0.81, toneColor({ hue: 30, saturation: 22, lightness: 46 }, 0));
    bow(0.84, toneColor(PITH, 2));
    bow(0.9, toneColor(PITH, -8));
    bow(0.935, toneColor(STRIPE, 5));
    stroke(context, toneColor(RIND, 4, 0.85), radius * 0.014, () => {
      context.arc(0, 0, radius * 0.955, -wide / 2, wide / 2);
    });
    fill(context, hsl(84, 14, 72, 0.25), () => {
      for (let vein = 0; vein < 40; vein++) {
        const turn = between(random, -wide / 2, wide / 2);
        traceOval(
          context,
          away(ORIGIN, turn, radius * between(random, 0.84, 0.92)),
          6,
          1.6,
          turn,
          0,
        );
      }
    });
  });
}

/** Paints half an orange with its cut face up: the peel, the pale pith, and ten wet segments. */
export function paintOrange(context: Context, random: Random, radius: number): void {
  roundShade(context, radius, radius * 0.16, 0.9);
  const disc = (size: number) => () => {
    traceOval(context, ORIGIN, size, size, 0, 0);
  };
  fill(context, toneColor(PEEL, -10), disc(radius));
  fill(context, toneColor(PEEL, 2), disc(radius * 0.965));
  fill(context, toneColor({ hue: 32, saturation: 28, lightness: 52 }, 0), disc(radius * 0.925));
  const count = 10;
  const start = random() * FULL;
  for (let index = 0; index < count; index++) {
    const turn = start + (index / count) * FULL;
    const half = (Math.PI / count) * 0.87;
    const piece = [
      away(ORIGIN, turn, radius * 0.1),
      away(ORIGIN, turn - half, radius * 0.68),
      away(ORIGIN, turn - half * 0.72, radius * 0.87),
      away(ORIGIN, turn + half * 0.72, radius * 0.87),
      away(ORIGIN, turn + half, radius * 0.68),
    ];
    const light = -Math.cos(turn) * 2.5 - Math.sin(turn) * 3;
    const trace = () => {
      traceLine(context, piece, 0, true);
      context.closePath();
    };
    stroke(context, toneColor(ORANGE, light), radius * 0.035, trace);
    fill(context, toneColor(ORANGE, light), trace);
    within(context, trace, () => {
      for (const lift of [-7, 9]) {
        fill(context, toneColor(ORANGE, light + lift, 0.5), () => {
          for (let drop = 0; drop < 22; drop++) {
            const own = turn + between(random, -half, half);
            const place = away(ORIGIN, own, radius * between(random, 0.2, 0.86));
            traceOval(context, place, radius * 0.055, radius * 0.016, own, 0);
          }
        });
      }
    });
  }
  fill(context, toneColor({ hue: 32, saturation: 26, lightness: 54 }, 0), disc(radius * 0.07));
  fill(
    context,
    glow(context, { x: -radius * 0.3, y: -radius * 0.4 }, 0, radius * 1.5, [
      hsl(30, 30, 88, 0.22),
      hsl(30, 30, 88, 0),
      hsl(230, 40, 4, 0.36),
    ]),
    disc(radius),
  );
}

/** Paints an apple from above: round shoulders around a deep dent with the stem, a green skin and a dull red cheek. */
export function paintBigApple(context: Context, random: Random, radius: number): void {
  roundShade(context, radius, radius * 0.22, 0.95);
  const outline = Array.from({ length: 40 }, (_, step) => {
    const turn = (step / 40) * FULL;
    return away(ORIGIN, turn, radius * (1 + 0.035 * Math.cos(5 * turn + 0.6)));
  });
  const trace = () => {
    traceBlob(context, outline, 0);
  };
  fill(context, toneColor(APPLE, 0), trace);
  within(context, trace, () => {
    const cheek = { x: radius * 0.5, y: -radius * 0.2 };
    fill(
      context,
      glow(context, cheek, 0, radius * 1.1, [
        toneColor(CHEEK, 2, 0.95),
        toneColor(CHEEK, 2, 0.7),
        toneColor(CHEEK, 2, 0),
      ]),
      trace,
    );
    // Fine stripes and pale dots in the skin, from the stem out.
    for (let line = 0; line < 130; line++) {
      const turn = random() * FULL;
      const from = radius * between(random, 0.22, 0.75);
      const red = Math.cos(turn + 0.4) > 0;
      const tone = red ? CHEEK : APPLE;
      stroke(
        context,
        toneColor(tone, random() < 0.5 ? -6 : 7, 0.4),
        between(random, 1.5, 4),
        () => {
          const one = away(ORIGIN, turn, from);
          const two = away(ORIGIN, turn + 0.03, from + radius * between(random, 0.1, 0.3));
          context.moveTo(one.x, one.y);
          context.lineTo(two.x, two.y);
        },
      );
    }
    fill(context, hsl(70, 22, 66, 0.4), () => {
      for (let dot = 0; dot < 70; dot++) {
        const place = away(ORIGIN, random() * FULL, radius * between(random, 0.3, 0.98));
        traceOval(context, place, 1.7, 1.7, 0, 0);
      }
    });
    fill(
      context,
      glow(context, { x: -radius * 0.42, y: -radius * 0.46 }, 0, radius * 1.65, [
        hsl(60, 30, 88, 0.26),
        hsl(60, 30, 88, 0.03),
        hsl(230, 40, 4, 0.24),
        hsl(230, 40, 4, 0.7),
      ]),
      trace,
    );
  });
  const dent = radius * 0.36;
  fill(
    context,
    glow(context, { x: -dent * 0.1, y: -dent * 0.1 }, 0, dent, [
      hsl(60, 40, 7, 0.9),
      hsl(70, 40, 9, 0.55),
      hsl(70, 40, 9, 0),
    ]),
    () => {
      traceOval(context, ORIGIN, dent, dent, 0, 0);
    },
  );
  for (const [wide, lift, by] of [
    [0.085, -16, 3],
    [0.07, -6, 0],
    [0.02, 10, -2],
  ] as const) {
    stroke(
      context,
      toneColor({ hue: 28, saturation: 28, lightness: 24 }, lift),
      radius * wide,
      () => {
        context.moveTo(by, by);
        context.quadraticCurveTo(
          radius * 0.1 + by,
          -radius * 0.2 + by,
          radius * 0.3 + by,
          -radius * 0.3 + by,
        );
      },
    );
  }
  fill(context, hsl(60, 20, 92, 0.42), () => {
    const spot = { x: -radius * 0.46, y: -radius * 0.5 };
    traceOval(context, spot, radius * 0.16, radius * 0.075, -0.75, 0);
  });
}

/** Paints a leaf of a cherry tree with its veins, from its stalk at (0, 0) along x. */
export function paintCherryLeaf(context: Context, long: number): void {
  const shape = leaf(ORIGIN, 0, long, long * 0.46, long * 0.06);
  context.save();
  context.translate(4, 7);
  fill(context, hsl(230, 40, 4, 0.4), () => {
    traceLeaf(context, shape, 0);
  });
  context.restore();
  fill(
    context,
    glow(context, { x: long * 0.4, y: -long * 0.16 }, 0, long * 0.75, [
      toneColor(LEAF, 9),
      toneColor(LEAF, 0),
      toneColor(LEAF, -8),
    ]),
    () => {
      traceLeaf(context, shape, 0);
    },
  );
  stroke(context, toneColor(LEAF, 16, 0.6), long * 0.014, () => {
    context.moveTo(0, 0);
    context.quadraticCurveTo(long * 0.5, long * 0.06, long * 0.95, 0);
    for (let vein = 0; vein < 6; vein++) {
      const x = long * (0.16 + vein * 0.125);
      for (const side of [-1, 1]) {
        context.moveTo(x, long * 0.03);
        context.lineTo(x + long * 0.15, long * 0.03 + side * long * 0.2 * (1 - vein * 0.1));
      }
    }
  });
}

/** Paints two or three cherries whose stems grow from one twig, with a leaf at it. */
export function paintCherries(context: Context, random: Random, size: number, count: number): void {
  const knot = { x: 0, y: -size * 2.4 };
  at(context, knot, between(random, -0.5, 0.4), () => {
    paintCherryLeaf(context, size * 2.9);
  });
  const places = Array.from({ length: count }, (_, index) => ({
    x: (index - (count - 1) / 2) * size * 2.15 + between(random, -4, 4),
    y: size * (0.35 + 0.5 * (index % 2)),
  }));
  for (const place of places) paintBall(context, place, size, CHERRY, { gloss: 0.7 });
  for (const place of places) {
    const dent = { x: place.x, y: place.y - size * 0.3 };
    fill(context, toneColor(CHERRY, -12, 0.85), () => {
      traceOval(context, dent, size * 0.27, size * 0.16, 0, 0);
    });
    for (const [wide, lift, by] of [
      [0.15, -16, 3],
      [0.12, 0, 0],
      [0.04, 14, -1.4],
    ] as const) {
      stroke(context, toneColor(STEM, lift), size * wide, () => {
        context.moveTo(dent.x + by, dent.y + by);
        context.quadraticCurveTo(dent.x * 0.9 + by, knot.y * 0.45 + by, knot.x + by, knot.y + by);
      });
    }
  }
}

/** Paints a cherry stone: the shot of Seven. It is round, with a ridge around it and a little red left on it. */
export function paintCherryStone(context: Context, random: Random, size: number): void {
  paintBall(context, ORIGIN, size, STONE, { gloss: 0.35 });
  const turn = random() * FULL;
  stroke(context, toneColor(STONE, -15, 0.7), size * 0.12, () => {
    traceOval(context, ORIGIN, size * 0.9, size * 0.22, turn, 0);
  });
  fill(context, toneColor(CHERRY, 0, 0.5), () => {
    traceBlob(context, blob(random, away(ORIGIN, turn + 1, size * 0.5), size * 0.34, 0.4, 7), 0);
  });
}

/** Paints half a cherry with its stone in it. */
export function paintHalfCherry(context: Context, random: Random, size: number): void {
  roundShade(context, size, size * 0.2, 0.8);
  const disc = (part: number) => () => {
    traceOval(context, ORIGIN, size * part, size * part, 0, 0);
  };
  fill(context, toneColor(CHERRY, -6), disc(1));
  fill(
    context,
    glow(context, { x: size * 0.3, y: size * 0.3 }, 0, size * 1.4, [
      toneColor(CHERRY, 10),
      toneColor(CHERRY, 4),
      toneColor(CHERRY, -5),
    ]),
    disc(0.88),
  );
  fill(context, toneColor(CHERRY, -11), disc(0.52));
  paintCherryStone(context, random, size * 0.44);
}

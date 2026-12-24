import { autumnShade } from "./autumn-form-kit.ts";
import { biteOutline, pearOutline } from "./autumn-form-shapes.ts";
import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";

/**
 * The fallen fruit of the orchard, seen from above: apples, pears and plums, whole, bitten or rotten, with the foam of the
 * juice that ferments. Also the ladder and the basket of the people who pick them. Each painter works around (0, 0), and it
 * must not be turned: the light comes from the top left.
 * The reds are dull and dark (never pink), the greens are not golden, and the flesh of a bite is a brown tan.
 */

export type FruitState = "whole" | "bitten" | "rotten";
export type FruitKind = "apple" | "pear" | "plum";

/** The skins of the fruit: the color in the light, and the color of the cheek that saw the sun. */
type Skin = { base: Tone; cheek: Tone };
const SKINS: Record<FruitKind, Skin[]> = {
  apple: [
    {
      base: { hue: 58, saturation: 36, lightness: 32 },
      cheek: { hue: 6, saturation: 54, lightness: 27 },
    },
    {
      base: { hue: 14, saturation: 50, lightness: 32 },
      cheek: { hue: 2, saturation: 54, lightness: 23 },
    },
    {
      base: { hue: 68, saturation: 32, lightness: 30 },
      cheek: { hue: 50, saturation: 36, lightness: 31 },
    },
  ],
  pear: [
    {
      base: { hue: 62, saturation: 36, lightness: 36 },
      cheek: { hue: 26, saturation: 46, lightness: 30 },
    },
    {
      base: { hue: 70, saturation: 32, lightness: 33 },
      cheek: { hue: 50, saturation: 38, lightness: 34 },
    },
  ],
  plum: [
    {
      base: { hue: 262, saturation: 20, lightness: 23 },
      cheek: { hue: 276, saturation: 18, lightness: 15 },
    },
    {
      base: { hue: 252, saturation: 18, lightness: 26 },
      cheek: { hue: 350, saturation: 24, lightness: 17 },
    },
  ],
};
const APPLE_SKIN: Skin = {
  base: { hue: 66, saturation: 38, lightness: 36 },
  cheek: { hue: 6, saturation: 54, lightness: 28 },
};
const ROT: Tone = { hue: 22, saturation: 42, lightness: 19 };
const FLESH: Tone = { hue: 34, saturation: 34, lightness: 42 };
const FOAM: Tone = { hue: 40, saturation: 14, lightness: 56 };

/** The outline of a fruit around (0, 0), turned by `turn`. */
function fruitOutline(random: Random, kind: FruitKind, radius: number, turn: number): Point[] {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  switch (kind) {
    case "apple":
      return Array.from({ length: 40 }, (_, step) => {
        const angle = (step / 40) * FULL;
        return away(
          ORIGIN,
          angle,
          radius * (1 + 0.03 * Math.cos(5 * angle + turn) + between(random, -0.006, 0.006)),
        );
      });
    case "pear":
      return pearOutline(radius).map(({ x, y }) => ({
        x: x * cos - y * sin,
        y: x * sin + y * cos,
      }));
    case "plum":
      return blob(random, ORIGIN, radius, 0.02, 16, 0.8, turn);
  }
}

/** Paints a fruit on the ground around (0, 0). `turn` is its direction: where its stem points to. */
export function paintFallenFruit(
  context: Context,
  random: Random,
  kind: FruitKind,
  radius: number,
  state: FruitState,
): void {
  const turn = random() * FULL;
  const { base, cheek } = pick(random, SKINS[kind], APPLE_SKIN);
  const outline = fruitOutline(random, kind, radius, turn);
  const trace = () => {
    traceBlob(context, outline, 0);
  };
  for (const [by, alpha] of [
    [0.3, 0.26],
    [0.2, 0.34],
    [0.09, 0.4],
  ] as const) {
    fill(context, autumnShade(alpha), () => {
      traceBlob(
        context,
        outline.map(({ x, y }) => ({
          x: x * 1.05 + radius * by * 0.75,
          y: y * 1.05 + radius * by,
        })),
        0,
      );
    });
  }
  fill(context, toneColor(base, -2), trace);
  context.save();
  context.beginPath();
  trace();
  context.clip();
  const sun = away(ORIGIN, turn + 1.9, radius * 0.75);
  fill(
    context,
    glow(context, sun, 0, radius * 1.5, [
      toneColor(cheek, 1),
      toneColor(cheek, 0, 0.9),
      toneColor(cheek, 0, 0.5),
      toneColor(cheek, 0, 0),
    ]),
    trace,
  );
  // Fine stripes from the stem, and pale dots in the skin.
  const crown = away(ORIGIN, turn, kind === "apple" ? radius * 0.34 : radius * 0.7);
  if (kind === "apple") {
    for (const lift of [-6, 7]) {
      stroke(context, toneColor(cheek, lift, 0.32), radius * 0.028, () => {
        for (let line = 0; line < 34; line++) {
          const angle = random() * FULL;
          const from = away(crown, angle, radius * between(random, 0.25, 0.9));
          const to = away(from, angle + 0.05, radius * between(random, 0.12, 0.34));
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        }
      });
    }
  }
  fill(context, toneColor(base, kind === "plum" ? 10 : 14, 0.4), () => {
    for (let dot = 0; dot < 34; dot++) {
      const at = away(ORIGIN, random() * FULL, radius * 1.1 * Math.sqrt(random()));
      traceOval(context, at, radius * 0.018, radius * 0.018, 0, 0);
    }
  });
  if (kind === "plum") {
    // The groove of a plum, and the pale bloom on its skin.
    stroke(context, toneColor(cheek, -7, 0.8), radius * 0.07, () => {
      const [one, two] = [away(ORIGIN, turn, radius), away(ORIGIN, turn + Math.PI, radius)];
      const bow = away(ORIGIN, turn + Math.PI / 2, radius * 0.3);
      context.moveTo(one.x, one.y);
      context.quadraticCurveTo(bow.x, bow.y, two.x, two.y);
    });
    const bloom = { x: -radius * 0.3, y: -radius * 0.2 };
    fill(
      context,
      glow(context, bloom, 0, radius * 0.9, [
        hsl(240, 10, 58, 0.3),
        hsl(240, 10, 50, 0.14),
        hsl(240, 10, 50, 0),
      ]),
      trace,
    );
  }
  if (state === "rotten") paintRot(context, random, radius);
  // The round volume: light at the top left, deep shade at the bottom right.
  fill(
    context,
    glow(context, { x: -radius * 0.42, y: -radius * 0.48 }, 0, radius * 1.75, [
      hsl(44, 34, 74, 0.26),
      hsl(40, 30, 60, 0.06),
      hsl(16, 50, 5, 0.18),
      hsl(14, 50, 4, 0.66),
    ]),
    trace,
  );
  context.restore();
  if (kind !== "plum") {
    const dent = radius * (kind === "apple" ? 0.34 : 0.12);
    const foot = kind === "apple" ? crown : away(ORIGIN, turn, radius * 1.14);
    fill(
      context,
      glow(context, foot, 0, dent, [
        hsl(40, 40, 8, 0.8),
        hsl(50, 40, 10, 0.45),
        hsl(50, 40, 12, 0),
      ]),
      () => {
        traceOval(context, foot, dent, dent, 0, 0);
      },
    );
    const end = away(foot, turn + 0.3, radius * 0.42);
    for (const [wide, lift, by] of [
      [0.1, -15, 2],
      [0.075, -2, 0],
      [0.025, 12, -1],
    ] as const) {
      stroke(context, hsl(26, 28, 23 + lift), radius * wide, () => {
        context.moveTo(foot.x + by, foot.y + by);
        context.quadraticCurveTo(
          (foot.x + end.x) / 2 + by + 3,
          (foot.y + end.y) / 2 + by - 3,
          end.x + by,
          end.y + by,
        );
      });
    }
  }
  if (state !== "rotten") {
    fill(context, hsl(44, 24, 82, 0.3), () => {
      traceOval(
        context,
        { x: -radius * 0.44, y: -radius * 0.48 },
        radius * 0.17,
        radius * 0.07,
        -0.8,
        0,
      );
    });
  }
  if (state === "bitten") {
    const angle = turn + between(random, 2, 3.4);
    paintBite(context, random, outline, radius, kind === "plum" ? 0.8 : 0.92, angle);
  }
}

/** The bite in a fruit: brown flesh with a dark rim, its marks of teeth, and foam where the juice ferments. */
function paintBite(
  context: Context,
  random: Random,
  body: Point[],
  radius: number,
  reach: number,
  angle: number,
): void {
  const size = radius * between(random, 0.42, 0.56);
  const bite = biteOutline(random, radius * reach, angle, size);
  const middle = away(ORIGIN, angle, radius * reach);
  context.save();
  context.beginPath();
  traceBlob(context, body, 0);
  context.clip();
  fill(context, toneColor(FLESH, -20), () => {
    traceLine(
      context,
      bite.map(({ x, y }) => ({
        x: middle.x + (x - middle.x) * 1.1,
        y: middle.y + (y - middle.y) * 1.1,
      })),
      0,
      true,
    );
  });
  const deep = { x: middle.x + size * 0.3, y: middle.y + size * 0.4 };
  fill(
    context,
    glow(context, deep, 0, size * 1.5, [
      toneColor(FLESH, 4),
      toneColor(FLESH, -3),
      toneColor(FLESH, -17),
    ]),
    () => {
      traceLine(context, bite, 0, true);
    },
  );
  stroke(context, toneColor(FLESH, -16, 0.5), size * 0.05, () => {
    for (let line = 0; line < 9; line++) {
      const from = away(
        middle,
        angle + Math.PI + between(random, -1.2, 1.2),
        size * between(random, 0.55, 0.9),
      );
      const to = away(middle, angle + Math.PI, size * between(random, 0, 0.4));
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  context.restore();
  paintFoam(context, random, away(ORIGIN, angle + 0.42, radius * reach * 0.9), size * 0.4);
}

/** The foam of fermenting juice: small matte bubbles in a heap. */
export function paintFoam(context: Context, random: Random, center: Point, size: number): void {
  const bubbles = Array.from({ length: 18 }, () => ({
    at: away(center, random() * FULL, size * Math.sqrt(random())),
    size: size * between(random, 0.07, 0.24),
  }));
  for (const [grow, by, color] of [
    [1.15, 0.3, autumnShade(0.4)],
    [1, 0, toneColor(FOAM, -17, 0.95)],
    [0.74, -0.16, toneColor(FOAM, -6, 0.95)],
    [0.26, -0.36, toneColor(FOAM, 6, 0.9)],
  ] as const) {
    fill(context, color, () => {
      for (const { at, size: own } of bubbles)
        traceOval(
          context,
          { x: at.x + by * own, y: at.y + by * own },
          own * grow,
          own * grow,
          0,
          0,
        );
    });
  }
}

/** The rot of a fruit: brown and soft, with the rings of gray mold. */
function paintRot(context: Context, random: Random, radius: number): void {
  const center = away(ORIGIN, random() * FULL, radius * 0.3);
  fill(
    context,
    glow(context, center, 0, radius * 1.25, [
      toneColor(ROT, -2),
      toneColor(ROT, 0),
      toneColor(ROT, 2, 0.95),
      toneColor(ROT, 4, 0.1),
    ]),
    () => {
      traceOval(context, center, radius * 1.25, radius * 1.25, 0, 0);
    },
  );
  // The mold grows in broken rings from one place at the side: old and gray in its middle, small young spots outside.
  const seat = away(center, random() * FULL, radius * 0.42);
  const spots = Array.from({ length: 46 }, (_, index) => {
    const ring = 1 + (index % 4);
    const far = radius * 0.15 * ring * between(random, 0.86, 1.14);
    return {
      at: away(seat, random() * FULL, far),
      size: radius * between(random, 0.025, 0.075) * (1.25 - ring * 0.17),
    };
  });
  fill(
    context,
    glow(context, seat, 0, radius * 0.5, [
      hsl(64, 10, 40, 0.6),
      hsl(64, 10, 36, 0.3),
      hsl(64, 10, 34, 0),
    ]),
    () => {
      traceOval(context, seat, radius * 0.5, radius * 0.5, 0, 0);
    },
  );
  for (const [color, by] of [
    [autumnShade(0.4), 0.4],
    [hsl(62, 9, 40, 0.8), 0],
    [hsl(62, 9, 50, 0.6), -0.35],
  ] as const) {
    fill(context, color, () => {
      for (const { at, size } of spots) {
        const own = by < 0 ? size * 0.5 : size;
        traceOval(context, { x: at.x + by * size, y: at.y + by * size }, own, own * 0.85, 0, 0);
      }
    });
  }
  // The skin gets wrinkles.
  stroke(context, toneColor(ROT, -8, 0.5), radius * 0.022, () => {
    for (let line = 0; line < 8; line++) {
      const from = away(ORIGIN, random() * FULL, radius * 0.95);
      const to = away(
        from,
        Math.atan2(-from.y, -from.x) + between(random, -0.8, 0.8),
        radius * 0.35,
      );
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo((from.x + to.x) / 2 + 4, (from.y + to.y) / 2 - 4, to.x, to.y);
    }
  });
}

/** Paints a ladder of old wood that fell into the grass, along x around (0, 0) before the turn by `angle`. */
export function paintLadder(context: Context, random: Random, length: number, angle: number): void {
  const wood: Tone = { hue: 30, saturation: 18, lightness: 33 };
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const on = (x: number, y: number): Point => ({ x: x * cos - y * sin, y: x * sin + y * cos });
  const half = (x: number) => 74 + (x / length) * 26;
  const bar = (from: Point, to: Point, wide: number, lift: number) => {
    for (const [color, part, by] of [
      [autumnShade(0.3), 1.35, wide * 0.55],
      [autumnShade(0.4), 1.1, wide * 0.28],
      [toneColor(wood, lift - 9), 1, 0],
      [toneColor(wood, lift), 0.66, -wide * 0.1],
      [toneColor(wood, lift + 9, 0.8), 0.26, -wide * 0.22],
    ] as const) {
      stroke(context, color, wide * part, () => {
        context.moveTo(from.x + by * 0.75, from.y + by);
        context.lineTo(to.x + by * 0.75, to.y + by);
      });
    }
    stroke(context, toneColor(wood, lift - 14, 0.45), 1.2, () => {
      for (let line = 0; line < Math.hypot(to.x - from.x, to.y - from.y) / 26; line++) {
        const part = random();
        const at = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
        const way = Math.atan2(to.y - from.y, to.x - from.x);
        const side = away(at, way + Math.PI / 2, wide * between(random, -0.34, 0.34));
        const end = away(side, way, between(random, 14, 44));
        context.moveTo(side.x, side.y);
        context.lineTo(end.x, end.y);
      }
    });
  };
  const rungs = Math.round(length / 92);
  for (let rung = 0; rung < rungs; rung++) {
    // One rung is broken: only its two ends are left.
    const x = -length / 2 + ((rung + 0.6) / rungs) * length;
    if (rung === 3) {
      bar(on(x, -half(x)), on(x + 5, -half(x) * 0.3), 15, -4);
      bar(on(x, half(x)), on(x - 6, half(x) * 0.42), 15, -4);
    } else
      bar(on(x, -half(x)), on(x + between(random, -5, 5), half(x)), 16, between(random, -4, 3));
  }
  for (const side of [-1, 1]) {
    bar(on(-length / 2, side * half(-length / 2)), on(length / 2, side * half(length / 2)), 25, 1);
    fill(context, hsl(20, 12, 12, 0.8), () => {
      for (let rung = 0; rung < rungs; rung++) {
        const x = -length / 2 + ((rung + 0.6) / rungs) * length;
        const at = on(x, side * half(x));
        traceOval(context, at, 2.6, 2.6, 0, 0);
      }
    });
  }
}

/** Paints a basket of woven willow around (0, 0), with what `inside` paints in it, and its bow of a handle over it. */
export function paintBasket(
  context: Context,
  random: Random,
  radius: number,
  inside: () => void,
): void {
  const willow: Tone = { hue: 28, saturation: 30, lightness: 30 };
  for (const [by, alpha] of [
    [0.3, 0.3],
    [0.2, 0.36],
    [0.1, 0.4],
  ] as const) {
    fill(context, autumnShade(alpha), () => {
      traceOval(
        context,
        { x: radius * by * 0.75, y: radius * by },
        radius * 1.05,
        radius * 1.05,
        0,
        0,
      );
    });
  }
  // The wall from above: rings of willow, each woven over and under the ribs.
  fill(context, toneColor(willow, -13), () => {
    traceOval(context, ORIGIN, radius, radius, 0, 0);
  });
  const ribs = 34;
  for (let ring = 0; ring < 5; ring++) {
    const far = radius * (0.98 - ring * 0.052);
    for (const [lift, wide] of [
      [-8, 9],
      [3, 6.4],
      [13, 2.2],
    ] as const) {
      stroke(context, toneColor(willow, lift, lift > 5 ? 0.7 : 1), (wide * radius) / 170, () => {
        for (let rib = 0; rib < ribs; rib++) {
          if ((rib + ring) % 2 === 0) continue;
          const from = (rib / ribs) * FULL;
          const to = ((rib + 1.24) / ribs) * FULL;
          const start = away(ORIGIN, from, far - 2);
          const by = lift > 5 ? -1.5 : 0;
          context.moveTo(start.x + by, start.y + by);
          context.arc(by, by, far, from, to);
        }
      });
    }
  }
  fill(
    context,
    glow(context, ORIGIN, 0, radius * 0.76, [
      autumnShade(0.6),
      autumnShade(0.75),
      autumnShade(0.92),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 0.74, radius * 0.74, 0, 0);
    },
  );
  context.save();
  context.beginPath();
  traceOval(context, ORIGIN, radius * 0.75, radius * 0.75, 0, 0);
  context.clip();
  inside();
  fill(
    context,
    glow(context, { x: radius * 0.14, y: radius * 0.2 }, 0, radius * 0.86, [
      autumnShade(0),
      autumnShade(0),
      autumnShade(0.2),
      autumnShade(0.8),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 0.75, radius * 0.75, 0, 0);
    },
  );
  context.restore();
  // The handle bows high over the basket.
  const turn = between(random, 0.4, 0.8);
  const [one, two] = [
    away(ORIGIN, turn, radius * 0.96),
    away(ORIGIN, turn + Math.PI, radius * 0.96),
  ];
  for (const [color, wide, by] of [
    [autumnShade(0.42), 17, 15],
    [toneColor(willow, -8), 17, 0],
    [toneColor(willow, 4), 10, -2],
    [toneColor(willow, 14, 0.7), 3.5, -4.5],
  ] as const) {
    stroke(context, color, (wide * radius) / 170, () => {
      context.moveTo(one.x + by * 0.4, one.y + by * 0.4);
      context.quadraticCurveTo(-12 + by, -8 + by, two.x + by * 0.4, two.y + by * 0.4);
    });
  }
}

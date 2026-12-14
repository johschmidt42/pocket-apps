import type { Context } from "./forest-kit.ts";
import { fill, FULL, glow, stroke, traceBlade, traceLine, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  fan,
  hsl,
  litRim,
  toneColor,
  type Blade,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { lilyPad } from "./pond-shapes.ts";

/**
 * The plants of the forms of the pond (`pond-forms.ts`), seen straight from above: the large pads and flowers of the water
 * lilies, the leaves of the lotus with a drop of water, reeds and cattails. The insects are small: a pad is as large as
 * an island. Each brush paints around the origin, with the light from the top left: do not turn its picture.
 */

type Random = () => number;
const ORIGIN: Point = { x: 0, y: 0 };

/** How a lily pad looks: its green, the color of its rim (its lower side shows there), and how strong it shines. */
export type PadLook = { tone: Tone; rim: Tone; gloss: number };

/** The veins of a round leaf: from its middle to its edge, each forks one time. `spread` is the angle of a fork. */
export function forkedVeins(
  random: Random,
  radius: number,
  angles: number[],
  spread: number,
): Point[][] {
  return angles.flatMap((angle) => {
    const fork = away(ORIGIN, angle, radius * between(random, 0.5, 0.62));
    const side = spread * between(random, 0.8, 1.2);
    return [
      [away(ORIGIN, angle, radius * 0.07), fork],
      ...[-side, side].map((turn) => [fork, away(ORIGIN, angle + turn, radius * 0.95)]),
    ];
  });
}

/**
 * A large lily pad: a round leaf with a cut, dark at its heart, with forked veins, soft bulges between them, the wet
 * shine of the sky, and a rim that bends up and shows its red lower side at some places.
 */
export function paintLilyPad(
  context: Context,
  random: Random,
  radius: number,
  notch: number,
  look: PadLook,
): void {
  const { tone, rim, gloss } = look;
  const outline = lilyPad(random, ORIGIN, radius, notch, 64, 0.016);
  const shape = () => {
    traceLine(context, outline, 0, true);
  };
  fill(
    context,
    glow(context, ORIGIN, 0, radius, [
      toneColor(tone, -9),
      toneColor(tone, -2),
      toneColor(tone, 1),
      toneColor(tone, 5),
    ]),
    shape,
  );
  context.save();
  context.beginPath();
  shape();
  context.clip();
  const count = Math.round(between(random, 13, 17));
  const angles = Array.from(
    { length: count },
    (_, index) => notch + (FULL * (index + 0.5)) / count,
  );
  // The leaf bulges a little between two veins: a light stripe in the middle of each part.
  for (const [offset, lift, alpha] of [
    [0.5, 7, 0.3],
    [0.12, -9, 0.3],
  ] as const) {
    fill(context, toneColor(tone, lift, alpha), () => {
      for (const angle of angles) {
        const middle = angle + (FULL / count) * offset;
        traceBlade(
          context,
          blade(away(ORIGIN, middle, radius * 0.12), middle, radius * 0.9, 1, radius * 0.07, 0),
          0,
        );
      }
    });
  }
  const veins = forkedVeins(random, radius, angles, 0.12);
  stroke(context, toneColor(tone, -11, 0.55), radius * 0.014, () => {
    for (const vein of veins) traceLine(context, vein, radius * 0.008);
  });
  stroke(context, toneColor(tone, 13, 0.6), radius * 0.011, () => {
    for (const vein of veins) traceLine(context, vein, 0);
  });
  // The wet shine of the sky, and the shade at the side away from the light.
  fill(
    context,
    glow(context, { x: -radius * 0.42, y: -radius * 0.46 }, 0, radius * 0.75, [
      hsl(tone.hue + 40, 24, 78, 0.3 * gloss),
      hsl(tone.hue + 40, 24, 70, 0.1 * gloss),
      hsl(tone.hue + 40, 24, 70, 0),
    ]),
    shape,
  );
  fill(
    context,
    glow(context, { x: -radius * 0.3, y: -radius * 0.35 }, 0, radius * 1.5, [
      toneColor(tone, -20, 0),
      toneColor(tone, -20, 0),
      toneColor(tone, -20, 0.5),
    ]),
    shape,
  );
  context.restore();
  stroke(context, toneColor(rim, 0), radius * 0.034, shape);
  stroke(context, toneColor(tone, 18, 0.75), radius * 0.018, () => {
    for (const line of litRim(outline, ORIGIN, 0.975)) traceLine(context, line, 0);
  });
}

/** The colors of a flower of a water lily: its outer petals, and its inner ones. */
export type LilyLook = { outer: Tone; inner: Tone; heart: Tone };

/** An open water lily: four rings of pointed petals, each ring smaller and lighter, and a cup of dull stamens. */
export function paintWaterLily(
  context: Context,
  random: Random,
  radius: number,
  look: LilyLook,
): void {
  const rings = [
    { count: 9, long: 1, wide: 0.25, tone: look.outer, lift: -12 },
    { count: 9, long: 0.88, wide: 0.24, tone: look.outer, lift: -4 },
    { count: 8, long: 0.7, wide: 0.21, tone: look.inner, lift: -2 },
    { count: 7, long: 0.5, wide: 0.13, tone: look.inner, lift: 5 },
  ];
  const start = random() * FULL;
  rings.forEach(({ count, long, wide, tone, lift }, ring) => {
    const petals = Array.from({ length: count }, (_, index) => {
      const angle = start + ring * 0.36 + (FULL * (index + between(random, -0.1, 0.1))) / count;
      const size = radius * long * between(random, 0.93, 1.05);
      const base = away(ORIGIN, angle, radius * 0.06);
      const petal = (width: number, part: number) =>
        blade(base, angle, size * part, radius * 0.08, radius * width, 0);
      return { angle, whole: petal(wide, 1), shine: petal(wide * 0.34, 0.86) };
    });
    // Each ring throws a little shade on the ring under it.
    fill(context, hsl(look.outer.hue, 30, 12, 0.3), () => {
      for (const { angle, whole } of petals) {
        angle;
        traceBlade(context, whole, radius * 0.045);
      }
    });
    for (const { whole, shine } of petals) {
      const colors = [
        toneColor(tone, lift - 20),
        toneColor(tone, lift - 4),
        toneColor(tone, lift + 2),
      ];
      fill(context, glow(context, ORIGIN, 0, radius * long, colors), () => {
        traceBlade(context, whole, 0);
      });
      stroke(context, toneColor(tone, lift - 24, 0.5), radius * 0.012, () => {
        traceBlade(context, whole, 0);
      });
      fill(context, toneColor(tone, lift + 8, 0.45), () => {
        traceBlade(context, shine, 0);
      });
    }
  });
  fill(context, toneColor(look.heart, -12), () => {
    traceOval(context, ORIGIN, radius * 0.2, radius * 0.2, 0, 0);
  });
  for (const [far, size, lift] of [
    [0.17, 0.034, -2],
    [0.1, 0.03, 4],
    [0.03, 0.03, 9],
  ] as const) {
    fill(context, toneColor(look.heart, lift), () => {
      for (const angle of fan(random, 14, 0.4)) {
        traceOval(
          context,
          away(ORIGIN, angle, radius * far),
          radius * size * 1.7,
          radius * size,
          angle,
          0,
        );
      }
    });
  }
}

/** A closed bud of a water lily: pointed petals that lie on each other. */
export function paintLilyBud(
  context: Context,
  size: number,
  angle: number,
  look: LilyLook,
  green: Tone,
): void {
  const base = away(ORIGIN, angle, -size * 0.5);
  for (const [bend, wide, tone] of [
    [-0.16, 0.2, toneColor(green, -4)],
    [0.16, 0.2, toneColor(green, 2)],
    [-0.05, 0.16, toneColor(look.outer, -10)],
    [0.05, 0.11, toneColor(look.inner, -2)],
  ] as const) {
    fill(context, tone, () => {
      traceBlade(context, blade(base, angle, size, size * 0.2, size * wide, size * bend), 0);
    });
  }
}

/**
 * A leaf of a lotus: a wide round leaf with a wavy rim and no cut. Its stalk ends under its middle: the veins run from a
 * pale spot there to the edge, and the leaf is a shallow bowl.
 */
export function paintLotusLeaf(
  context: Context,
  random: Random,
  radius: number,
  tone: Tone,
  shine: Tone,
): void {
  const phase = random() * FULL;
  const outline = Array.from({ length: 72 }, (_, corner) => {
    const angle = (FULL * corner) / 72;
    const wave = 0.035 * Math.sin(5 * angle + phase) + 0.018 * Math.sin(9 * angle + 2 * phase);
    return away(ORIGIN, angle, radius * (1 + wave));
  });
  const shape = () => {
    traceLine(context, outline, 0, true);
  };
  fill(
    context,
    glow(context, ORIGIN, 0, radius, [
      toneColor(tone, 4),
      toneColor(tone, -5),
      toneColor(tone, 0),
      toneColor(tone, 5),
    ]),
    shape,
  );
  context.save();
  context.beginPath();
  shape();
  context.clip();
  const angles = fan(random, 19, 0.2);
  // The folds at the rim: the leaf waves up and down.
  fill(context, toneColor(tone, -12, 0.35), () => {
    for (let fold = 0; fold < 5; fold++) {
      const angle = (FULL * (fold + 0.15)) / 5 - phase / 5 - Math.PI / 10;
      traceBlade(
        context,
        blade(
          away(ORIGIN, angle, radius * 1.04),
          angle + Math.PI,
          radius * 0.8,
          radius * 0.5,
          radius * 0.12,
          0,
        ),
        0,
      );
    }
  });
  const veins = forkedVeins(random, radius, angles, 0.11);
  stroke(context, toneColor(tone, 12, 0.55), radius * 0.012, () => {
    for (const vein of veins) traceLine(context, vein, 0);
  });
  // The bowl: the far wall gets the light, the near wall is in shade.
  fill(
    context,
    glow(context, { x: radius * 0.5, y: radius * 0.55 }, 0, radius * 1.1, [
      toneColor(shine, 0, 0.4),
      toneColor(shine, 0, 0.14),
      toneColor(shine, 0, 0),
    ]),
    shape,
  );
  fill(
    context,
    glow(context, { x: -radius * 0.55, y: -radius * 0.6 }, 0, radius * 0.95, [
      toneColor(tone, -20, 0.55),
      toneColor(tone, -20, 0.25),
      toneColor(tone, -20, 0),
    ]),
    shape,
  );
  context.restore();
  stroke(context, toneColor(tone, -12), radius * 0.02, shape);
  stroke(context, toneColor(shine, 6, 0.7), radius * 0.014, () => {
    traceLine(
      context,
      outline
        .slice(-4, 72)
        .concat(outline.slice(0, 28))
        .map(({ x, y }) => ({ x: x * 0.985, y: y * 0.985 })),
      0,
    );
  });
  fill(context, toneColor(tone, 18, 0.8), () => {
    traceOval(context, ORIGIN, radius * 0.07, radius * 0.06, 0, 0);
  });
}

/** A large drop of water on a leaf: clear, with the sky at its top left and the light that it collects below. */
export function paintWaterPearl(context: Context, center: Point, size: number, tone: Tone): void {
  fill(context, hsl(tone.hue, 40, 4, 0.4), () => {
    traceOval(
      context,
      { x: center.x + size * 0.18, y: center.y + size * 0.26 },
      size * 1.02,
      size * 0.92,
      0,
      0,
    );
  });
  fill(
    context,
    glow(context, { x: center.x + size * 0.35, y: center.y + size * 0.4 }, 0, size * 1.5, [
      toneColor(tone, 18, 0.9),
      toneColor(tone, 0, 0.75),
      toneColor(tone, -16, 0.75),
    ]),
    () => {
      traceOval(context, center, size, size * 0.93, 0, 0);
    },
  );
  fill(context, hsl(tone.hue, 24, 86, 0.85), () => {
    traceOval(
      context,
      { x: center.x - size * 0.36, y: center.y - size * 0.4 },
      size * 0.24,
      size * 0.15,
      -0.7,
      0,
    );
  });
}

/** How a clump of reeds looks: its green, the color at the tips, how many blades and cattails, and how long. */
export type ReedLook = {
  tone: Tone;
  tip: Tone;
  blades: number;
  cattails: number;
  length: [number, number];
  /** The width of a blade in its middle. */
  width: number;
  /** The color of the heads of the cattails: without it, brown velvet. At night, they are as dark as the reeds. */
  head?: Tone;
};

/** The brown head of a cattail. */
export const CATTAIL: Tone = { hue: 22, saturation: 36, lightness: 24 };

/**
 * A clump of reeds that grows up to the camera: from above, its blades and stalks point away from the clump, mostly in
 * the direction `lean`, within `spread` (radians) to each side. They are dark at their foot and lighter at their tips,
 * which are nearer. A cattail has a brown velvet head with a thin spike. It paints in the units of the tile, at `foot`.
 */
export function paintReeds(
  context: Context,
  random: Random,
  foot: Point,
  lean: number,
  spread: number,
  look: ReedLook,
  shift = 0,
): void {
  const [least, most] = look.length;
  const middle = (one: Blade): Point => ({
    x: (one.left.x + one.right.x) / 2,
    y: (one.left.y + one.right.y) / 2,
  });
  const colors = (lift: number) => [
    toneColor(look.tone, lift - 9),
    toneColor(look.tone, lift),
    toneColor(look.tip, lift),
  ];
  // Three rows of blades: the ones behind are darker.
  for (const [row, lift] of [-6, 0, 5].entries()) {
    const blades = Array.from({ length: Math.ceil(look.blades / 3) }, () => {
      const base = away(foot, random() * FULL, 34 * random());
      const long = between(random, least, most) * (0.78 + 0.11 * row);
      const angle = lean + (random() + random() - 1) * spread;
      const bend = long * between(random, -0.13, 0.13);
      return blade(
        base,
        angle,
        long,
        look.width * 1.1,
        look.width * between(random, 0.7, 1.1),
        bend,
      );
    });
    fill(context, glow(context, foot, shift, most, colors(lift)), () => {
      for (const one of blades) traceBlade(context, one, shift);
    });
    // The rib of each blade catches the light.
    stroke(context, toneColor(look.tip, lift + 12, 0.45), Math.max(look.width * 0.12, 1), () => {
      for (const one of blades) {
        const from = middle(one);
        context.moveTo(from.x, from.y + shift);
        context.quadraticCurveTo(
          (one.outer.x + one.inner.x) / 2,
          (one.outer.y + one.inner.y) / 2 + shift,
          one.tip.x,
          one.tip.y + shift,
        );
      }
    });
  }
  for (let index = 0; index < look.cattails; index++) {
    const angle = lean + between(random, -0.6, 0.6) * spread;
    const long = between(random, least * 0.9, most * 0.95);
    paintCattail(context, away(foot, angle, 12), angle, long, look.width * 1.25, look, shift);
  }
}

/** A cattail from its foot in the direction `angle`: a round stalk, its head of brown velvet and the spike at its tip. */
export function paintCattail(
  context: Context,
  foot: Point,
  angle: number,
  long: number,
  thick: number,
  { tone: green, head = CATTAIL }: Pick<ReedLook, "tone" | "head">,
  shift = 0,
): void {
  const at = (part: number, aside = 0): Point => {
    const place = away(foot, angle, long * part);
    return { x: place.x - Math.sin(angle) * aside, y: place.y + Math.cos(angle) * aside + shift };
  };
  const line =
    (from: number, to: number, aside = 0) =>
    () => {
      const start = at(from, aside);
      const end = at(to, aside);
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
    };
  stroke(context, toneColor(green, -6), thick * 0.5, line(0, 0.98));
  stroke(context, toneColor(green, 12, 0.7), thick * 0.14, line(0.05, 0.72, -thick * 0.1));
  // The side of the head that looks to the light: up and to the left.
  const lit = Math.sin(angle) - Math.cos(angle) > 0 ? 1 : -1;
  stroke(context, hsl(20, 40, 6, 0.5), thick * 1.9, line(0.73, 0.9, 0));
  stroke(context, toneColor(head, -7), thick * 1.7, line(0.73, 0.9));
  stroke(context, toneColor(head, 1), thick * 1.2, line(0.73, 0.9, lit * thick * 0.18));
  stroke(context, toneColor(head, 13, 0.6), thick * 0.4, line(0.74, 0.89, lit * thick * 0.4));
}

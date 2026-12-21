import { ORIGIN, shade, softShade, type Context, type Random } from "./greenhouse-form-kit.ts";
import { paintPot } from "./greenhouse-painter.ts";
import { leaflet } from "./greenhouse-shapes.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The things of the orchid house, each painted from above around its own middle: orchids with broad leaves and arching
 * spikes of flowers, in clay pots, in baskets of slats and on slabs of cork bark, and cushions of moss. The flowers are
 * dull: a dusty rose, a cream and a gray violet, never a bright pink (the enemy shots are pink).
 */

/** How a flower of an orchid looks: its petals and its darker lip. */
export type Bloom = { petal: Tone; lip: Tone };

/** The flowers of the orchid house: dull and pale. */
export const BLOOMS: Bloom[] = [
  {
    petal: { hue: 352, saturation: 26, lightness: 58 },
    lip: { hue: 350, saturation: 30, lightness: 40 },
  },
  {
    petal: { hue: 44, saturation: 24, lightness: 72 },
    lip: { hue: 28, saturation: 34, lightness: 46 },
  },
  {
    petal: { hue: 278, saturation: 16, lightness: 56 },
    lip: { hue: 282, saturation: 18, lightness: 36 },
  },
  {
    petal: { hue: 36, saturation: 14, lightness: 78 },
    lip: { hue: 352, saturation: 28, lightness: 44 },
  },
];

/** The leaves of the orchids: a deep green, a little glossy. */
const LEAF: Tone = { hue: 132, saturation: 26, lightness: 22 };

/** Paints one flower of an orchid at `center`, facing up the picture by `turn`: three sepals, two broad petals, the lip. */
export function paintBloom(
  context: Context,
  center: Point,
  size: number,
  turn: number,
  bloom: Bloom,
): void {
  const { petal, lip } = bloom;
  const sepals = [-Math.PI / 2, Math.PI / 6 + 0.25, (5 * Math.PI) / 6 - 0.25].map(
    (angle) => angle + turn,
  );
  const petals = [-0.18, Math.PI + 0.18].map((angle) => angle + turn);
  fill(context, shade(0.3), () => {
    traceOval(
      context,
      { x: center.x + size * 0.2, y: center.y + size * 0.28 },
      size * 1.05,
      size * 0.95,
      0,
      0,
    );
  });
  fill(context, toneColor(petal, -6), () => {
    for (const angle of sepals)
      traceOval(context, away(center, angle, size * 0.55), size * 0.55, size * 0.22, angle, 0);
  });
  fill(context, toneColor(petal, 0), () => {
    for (const angle of petals)
      traceOval(context, away(center, angle, size * 0.5), size * 0.5, size * 0.42, angle, 0);
  });
  // A soft light on the petals at the top left.
  fill(context, toneColor(petal, 9, 0.5), () => {
    for (const angle of petals) {
      traceOval(
        context,
        away(away(center, angle, size * 0.45), -2.4, size * 0.12),
        size * 0.26,
        size * 0.2,
        angle,
        0,
      );
    }
  });
  const down = turn + Math.PI / 2;
  fill(context, toneColor(lip, 0), () => {
    traceOval(context, away(center, down, size * 0.28), size * 0.3, size * 0.24, down, 0);
    traceOval(context, away(center, down, size * 0.08), size * 0.16, size * 0.22, down, 0);
  });
  fill(context, hsl(44, 26, 70, 0.9), () => {
    traceOval(
      context,
      away(center, -Math.PI / 2 + turn, size * 0.04),
      size * 0.08,
      size * 0.07,
      0,
      0,
    );
  });
}

/**
 * Paints the broad leaves of an orchid around (0, 0): `count` thick oval leaves in two rows that look away from each
 * other, each with a groove along its middle and a dull sheen.
 */
export function paintOrchidLeaves(
  context: Context,
  random: Random,
  length: number,
  count: number,
  turn: number,
): void {
  const leaves = Array.from({ length: count }, (_, index) => {
    const side = index % 2 === 0 ? 0 : Math.PI;
    const angle = turn + side + between(random, -0.35, 0.35) + (index - count / 2) * 0.08;
    return { angle, long: length * between(random, 0.7, 1) * (1 - index * 0.06) };
  });
  for (const { angle, long } of leaves) {
    const outline = leaflet(random, away(ORIGIN, angle, 4), angle, long, long * 0.46, 3, 0);
    fill(context, shade(0.3), () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x + 5, y: y + 7 })),
        0,
        true,
      );
    });
    const sun = Math.cos(angle + 2.36);
    fill(
      context,
      glow(context, away(ORIGIN, angle, long * 0.35), 0, long * 0.8, [
        toneColor(LEAF, 4 + 3 * sun),
        toneColor(LEAF, -2 + 3 * sun),
      ]),
      () => {
        traceLine(context, outline, 0, true);
      },
    );
    stroke(context, toneColor(LEAF, -10, 0.6), 2, () => {
      context.moveTo(Math.cos(angle) * 6, Math.sin(angle) * 6);
      context.lineTo(Math.cos(angle) * long * 0.9, Math.sin(angle) * long * 0.9);
    });
    fill(context, toneColor(LEAF, 14, 0.35), () => {
      traceOval(context, away(ORIGIN, angle, long * 0.45), long * 0.22, long * 0.06, angle, 0);
    });
  }
}

/**
 * Paints a spike of flowers that arches from (0, 0) in the direction `angle`: a thin green stem, `count` open flowers
 * along its curve, and two buds at its end.
 */
export function paintSpike(
  context: Context,
  random: Random,
  angle: number,
  length: number,
  count: number,
  bloom: Bloom,
): void {
  const bend = between(random, -0.7, 0.7);
  const along = (part: number) =>
    away(
      away(ORIGIN, angle, length * part),
      angle + Math.PI / 2,
      bend * length * part * part * 0.4,
    );
  stroke(context, hsl(110, 20, 24), 3, () => {
    traceLine(
      context,
      Array.from({ length: 9 }, (_, step) => along(step / 8)),
      0,
    );
  });
  const size = between(random, 30, 38);
  for (let flower = 0; flower < count; flower++) {
    const part = 1 - (flower * size * 1.75) / length;
    if (part < 0.35) break;
    paintBloom(
      context,
      along(part),
      size * (1 - 0.1 * flower),
      angle + between(random, -0.4, 0.4),
      bloom,
    );
  }
  fill(context, toneColor(bloom.petal, -14), () => {
    traceOval(context, along(1.08), 8, 6, angle, 0);
  });
}

/** A whole orchid around (0, 0): its leaves, and one or two spikes of flowers. */
export function paintOrchid(context: Context, random: Random, size: number, bloom: Bloom): void {
  const turn = random() * FULL;
  paintOrchidLeaves(context, random, size, Math.floor(between(random, 4, 7)), turn);
  const spikes = random() < 0.5 ? 1 : 2;
  for (let spike = 0; spike < spikes; spike++) {
    paintSpike(
      context,
      random,
      turn + Math.PI / 2 + spike * Math.PI + between(random, -0.4, 0.4),
      size * 1.5,
      Math.floor(between(random, 2, 4)),
      bloom,
    );
  }
}

/** An orchid in a clay pot full of bark. */
export function paintPottedOrchid(
  context: Context,
  random: Random,
  radius: number,
  bloom: Bloom,
): void {
  softShade(context, radius, radius, radius * 0.2, 0.5);
  paintPot(context, random, radius);
  // Bark chips in the pot.
  fill(context, hsl(22, 26, 22), () => {
    for (let chip = 0; chip < 14; chip++) {
      const at = away(ORIGIN, random() * FULL, radius * 0.6 * Math.sqrt(random()));
      traceOval(context, at, between(random, 6, 11), between(random, 4, 6), random() * 3, 0);
    }
  });
  paintOrchid(context, random, radius * 1.5, bloom);
}

/** The old teak of the baskets. */
const TEAK: Tone = { hue: 28, saturation: 20, lightness: 30 };

/** A basket of crossed slats around (0, 0), from above: square, with bark in it and an orchid with silver roots. */
export function paintBasket(context: Context, random: Random, size: number, bloom: Bloom): void {
  softShade(context, size * 0.55, size * 0.55, size * 0.1, 0.55);
  const half = size / 2;
  fill(context, hsl(24, 26, 9), () => {
    context.rect(-half, -half, size, size);
  });
  fill(context, hsl(22, 26, 20), () => {
    for (let chip = 0; chip < 30; chip++) {
      traceOval(
        context,
        { x: between(random, -half, half) * 0.8, y: between(random, -half, half) * 0.8 },
        between(random, 7, 13),
        between(random, 4, 7),
        random() * 3,
        0,
      );
    }
  });
  // The slats: two layers, crossed, the upper ones lit at their top.
  for (const [vertical, lift] of [
    [false, -4],
    [true, 3],
  ] as const) {
    for (const at of [-half + 9, half - 9]) {
      const box = vertical
        ? { x: at - 9, y: -half - 6, w: 18, h: size + 12 }
        : { x: -half - 6, y: at - 9, w: size + 12, h: 18 };
      fill(context, shade(0.35), () => {
        context.rect(box.x + 3, box.y + 4, box.w, box.h);
      });
      fill(context, toneColor(TEAK, lift), () => {
        context.rect(box.x, box.y, box.w, box.h);
      });
      fill(context, toneColor(TEAK, lift + 8, 0.5), () => {
        context.rect(box.x + 2, box.y + 2, vertical ? 4 : box.w - 4, vertical ? box.h - 4 : 4);
      });
    }
  }
  paintOrchid(context, random, size * 0.75, bloom);
}

/** The thick aerial roots of an orchid: pale silver green, with green tips, that wander over the bark. */
export function paintRoots(context: Context, random: Random, reach: number): void {
  const roots = Array.from({ length: 3 }, () => {
    const angle = random() * FULL;
    return Array.from({ length: 6 }, (_, step) =>
      away(
        away(ORIGIN, angle + Math.sin(step * 1.3) * 0.4, (reach * step) / 5),
        angle + 1.2,
        between(random, -6, 6),
      ),
    );
  });
  stroke(context, shade(0.3), 9, () => {
    for (const root of roots)
      traceLine(
        context,
        root.map(({ x, y }) => ({ x: x + 3, y: y + 4 })),
        0,
      );
  });
  stroke(context, hsl(120, 6, 42), 7, () => {
    for (const root of roots) traceLine(context, root, 0);
  });
  stroke(context, hsl(120, 8, 54, 0.5), 2.4, () => {
    for (const root of roots)
      traceLine(
        context,
        root.map(({ x, y }) => ({ x: x - 1.5, y: y - 1.5 })),
        0,
      );
  });
  fill(context, hsl(110, 26, 36), () => {
    for (const root of roots) {
      const tip = root[root.length - 1] ?? ORIGIN;
      traceOval(context, tip, 4.5, 4.5, 0, 0);
    }
  });
}

/** The cork bark of the slabs: a warm gray brown, deeply cracked. */
const CORK: Tone = { hue: 26, saturation: 16, lightness: 30 };

/** A slab of cork bark around (0, 0), long along x, with an orchid tied on it and its roots on the bark. */
export function paintCorkSlab(
  context: Context,
  random: Random,
  length: number,
  bloom: Bloom,
): void {
  const outline = blob(random, ORIGIN, length / 2, 0.14, 14, 0.42, 0);
  softShade(context, length * 0.5, length * 0.22, 12, 0.5);
  fill(
    context,
    glow(context, { x: -length * 0.2, y: -length * 0.12 }, 0, length * 0.7, [
      toneColor(CORK, 6),
      toneColor(CORK, -8),
    ]),
    () => {
      traceBlob(context, outline, 0);
    },
  );
  context.save();
  context.beginPath();
  traceBlob(context, outline, 0);
  context.clip();
  stroke(context, toneColor(CORK, -16, 0.7), 4, () => {
    for (let crack = 0; crack < 9; crack++) {
      const y = between(random, -0.2, 0.2) * length;
      let x = -length / 2;
      context.moveTo(x, y);
      while (x < length / 2) {
        x += between(random, 20, 40);
        context.lineTo(x, y + between(random, -7, 7));
      }
    }
  });
  fill(context, toneColor(CORK, 12, 0.5), () => {
    for (let ridge = 0; ridge < 22; ridge++) {
      traceOval(
        context,
        { x: between(random, -0.45, 0.45) * length, y: between(random, -0.2, 0.2) * length },
        between(random, 14, 28),
        between(random, 3, 6),
        between(random, -0.2, 0.2),
        0,
      );
    }
  });
  context.restore();
  // The wire that hangs the slab.
  stroke(context, hsl(200, 6, 40, 0.8), 2, () => {
    context.moveTo(-length * 0.48, 0);
    context.lineTo(-length * 0.6, -8);
  });
  paintRoots(context, random, length * 0.35);
  context.save();
  context.translate(length * 0.05, 0);
  paintOrchid(context, random, length * 0.36, bloom);
  context.restore();
}

/** A soft cushion of moss around (0, 0): many small green strokes, lighter at the top left. */
export function paintMoss(context: Context, random: Random, size: number): void {
  const shape = blob(random, ORIGIN, size, 0.3, 10, between(random, 0.6, 0.9), random() * FULL);
  fill(context, shade(0.35), () => {
    traceBlob(
      context,
      shape.map(({ x, y }) => ({ x: x + size * 0.1, y: y + size * 0.14 })),
      0,
    );
  });
  const moss: Tone = { hue: between(random, 96, 112), saturation: 30, lightness: 22 };
  fill(context, toneColor(moss, -4), () => {
    traceBlob(context, shape, 0);
  });
  for (const [lift, count] of [
    [2, 40],
    [8, 26],
  ] as const) {
    fill(context, toneColor(moss, lift, 0.8), () => {
      for (let tuft = 0; tuft < count; tuft++) {
        const at = away(ORIGIN, random() * FULL, size * 0.85 * Math.sqrt(random()));
        const lit = lift > 4 ? { x: at.x - size * 0.12, y: at.y - size * 0.12 } : at;
        traceOval(context, lit, between(random, 4, 8), between(random, 4, 7), 0, 0);
      }
    });
  }
}

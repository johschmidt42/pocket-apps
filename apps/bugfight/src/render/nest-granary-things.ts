import { grain, heap } from "./antnest-shapes.ts";
import { moundLift } from "./antnest-painter.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  leaf,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import type { Context } from "./nest-form-kit.ts";
import { smoothPath } from "./workers.ts";

/**
 * The things of the form "granary" of the ant nest (`nest-granary-painter.ts`): what the harvester ants bring to their
 * threshing floor. Heaps of seeds of three kinds, middens of empty husks and chaff, seed heads of grass on their bent
 * stalks, and cracked shells. Each painter draws in the units of its thing: its middle is at (0, 0), and the light comes
 * from the top left. The seeds are dull browns and beiges (at most 32 % saturation): a golden seed looks like pollen.
 */

type Random = () => number;

const ORIGIN: Point = { x: 0, y: 0 };

/** A kind of seed in a heap. */
export type SeedKind = "round" | "long" | "flat";

/** The colors of each kind: round millet, long seeds of grass, flat dark seeds. */
const SEED_KINDS: Record<SeedKind, Tone[]> = {
  round: [
    { hue: 32, saturation: 30, lightness: 34 },
    { hue: 28, saturation: 28, lightness: 30 },
    { hue: 36, saturation: 26, lightness: 38 },
  ],
  long: [
    { hue: 38, saturation: 28, lightness: 40 },
    { hue: 34, saturation: 26, lightness: 35 },
    { hue: 40, saturation: 22, lightness: 44 },
  ],
  flat: [
    { hue: 22, saturation: 28, lightness: 22 },
    { hue: 26, saturation: 24, lightness: 27 },
    { hue: 18, saturation: 22, lightness: 18 },
  ],
};

/** The empty husks and the chaff: a pale gray beige, much duller and darker than the seeds of Seven. */
const CHAFF: Tone[] = [
  { hue: 40, saturation: 14, lightness: 48 },
  { hue: 36, saturation: 12, lightness: 43 },
  { hue: 44, saturation: 10, lightness: 52 },
];

/** Dry straw: the stalks of the seed heads. */
export const STRAW: Tone = { hue: 42, saturation: 26, lightness: 42 };
/** The husks of the spikelets on a seed head: straw with a little green. */
const SPIKELET: Tone[] = [
  { hue: 50, saturation: 22, lightness: 40 },
  { hue: 44, saturation: 26, lightness: 37 },
  { hue: 60, saturation: 18, lightness: 34 },
];

/** Paints one seed at `center` in its kind, `lift` lighter in percent. */
function paintSeed(context: Context, random: Random, center: Point, kind: SeedKind, lift: number) {
  const base = pick(random, SEED_KINDS[kind], SEED_KINDS.round[0] ?? STRAW);
  const tone = { ...base, lightness: base.lightness + lift };
  const angle = random() * FULL;
  switch (kind) {
    case "round": {
      const size = between(random, 3.4, 4.8);
      fill(context, hsl(26, 30, 6, 0.55), () => {
        traceOval(context, { x: center.x + 1, y: center.y + 1.3 }, size, size * 0.9, 0, 0);
      });
      fill(
        context,
        glow(context, { x: center.x - size * 0.4, y: center.y - size * 0.45 }, 0, size * 1.6, [
          toneColor(tone, 10),
          toneColor(tone, 0),
          toneColor(tone, -10),
        ]),
        () => {
          traceOval(context, center, size, size * 0.92, angle, 0);
        },
      );
      return;
    }
    case "long": {
      // Plump, not thin: thin long grains with a dark line made the heap look like bristles.
      const length = between(random, 9, 13);
      const outline = grain(center, angle, length, length * between(random, 0.36, 0.44), 12);
      fill(context, hsl(26, 30, 6, 0.5), () => {
        traceBlob(
          context,
          outline.map(({ x, y }) => ({ x: x + 1, y: y + 1.3 })),
          0,
        );
      });
      fill(
        context,
        glow(context, { x: center.x - length * 0.25, y: center.y - length * 0.25 }, 0, length, [
          toneColor(tone, 8),
          toneColor(tone, -6),
        ]),
        () => {
          traceBlob(context, outline, 0);
        },
      );
      stroke(context, toneColor(tone, -10, 0.4), 0.8, () => {
        context.moveTo(...line(center, angle, length * 0.3));
        context.lineTo(...line(center, angle + Math.PI, length * 0.3));
      });
      return;
    }
    case "flat": {
      const length = between(random, 8, 11);
      fill(context, hsl(26, 30, 5, 0.55), () => {
        traceOval(
          context,
          { x: center.x + 1, y: center.y + 1.3 },
          length * 0.55,
          length * 0.4,
          angle,
          0,
        );
      });
      fill(context, toneColor(tone, 0), () => {
        traceOval(context, center, length * 0.55, length * 0.38, angle, 0);
      });
      // A flat seed has a sharp rim of light at its top left.
      stroke(context, toneColor(tone, 16, 0.55), 0.9, () => {
        context.ellipse(
          center.x,
          center.y,
          length * 0.45,
          length * 0.28,
          angle,
          Math.PI,
          Math.PI * 1.6,
        );
      });
      return;
    }
  }
}

/** The point at `distance` from `center` in the direction `angle`, as the two arguments of a canvas call. */
function line(center: Point, angle: number, distance: number): [number, number] {
  const point = away(center, angle, distance);
  return [point.x, point.y];
}

/**
 * Paints a heap of seeds: a low mound with a soft shade at its foot, the seeds of one kind over it (lit at the top
 * left of the mound, in shade at its bottom right), some seeds of a second kind in it, and some that rolled off.
 */
export function paintSeedHeap(
  context: Context,
  random: Random,
  radius: number,
  kind: SeedKind,
  other: SeedKind,
): void {
  const base = SEED_KINDS[kind][1] ?? STRAW;
  fill(
    context,
    glow(context, { x: radius * 0.2, y: radius * 0.28 }, 0, radius * 1.35, [
      hsl(26, 40, 5, 0.5),
      hsl(26, 40, 5, 0.22),
      hsl(26, 40, 5, 0),
    ]),
    () => {
      traceOval(context, { x: radius * 0.2, y: radius * 0.28 }, radius * 1.35, radius * 1.2, 0, 0);
    },
  );
  fill(
    context,
    glow(context, { x: -radius * 0.3, y: -radius * 0.35 }, 0, radius * 1.2, [
      toneColor(base, 2),
      toneColor(base, -6),
      toneColor(base, -14, 0.9),
    ]),
    () => {
      traceBlob(context, blob(random, ORIGIN, radius, 0.08, 14, 0.9), 0);
    },
  );
  const count = Math.round(radius * radius * 0.12);
  for (const place of heap(random, ORIGIN, radius, 0.9, count)) {
    const lift = moundLift(place, ORIGIN, radius) * 1.6;
    paintSeed(context, random, place, random() < 0.14 ? other : kind, lift);
  }
  for (let index = 0; index < radius * 0.5; index++) {
    const place = away(ORIGIN, random() * FULL, radius * between(random, 1, 1.5));
    paintSeed(context, random, place, kind, -5);
  }
}

/** Paints one empty husk: a pale open shell with a dark hollow inside. */
function paintHusk(context: Context, random: Random, center: Point, lift: number): void {
  const base = pick(random, CHAFF, STRAW);
  const tone = { ...base, lightness: base.lightness + lift };
  const length = between(random, 9, 15);
  const angle = random() * FULL;
  const outline = grain(center, angle, length, length * between(random, 0.42, 0.55), 12);
  fill(context, hsl(26, 30, 6, 0.4), () => {
    traceBlob(
      context,
      outline.map(({ x, y }) => ({ x: x + 0.9, y: y + 1.2 })),
      0,
    );
  });
  fill(context, toneColor(tone, 0), () => {
    traceBlob(context, outline, 0);
  });
  // The hollow: the husk is open on one side.
  fill(context, toneColor(tone, -18, 0.75), () => {
    traceOval(
      context,
      away(center, angle + Math.PI / 2, length * 0.06),
      length * 0.3,
      length * 0.12,
      angle,
      0,
    );
  });
}

/**
 * Paints one flake of chaff: a small pale scale, lit at its top left. (Long thin flakes with a light line made the
 * middens look like bristles, or like hair.)
 */
function paintFlake(context: Context, random: Random, center: Point, lift: number): void {
  const base = pick(random, CHAFF, STRAW);
  const angle = random() * FULL;
  const length = between(random, 3.5, 6.5);
  fill(context, toneColor(base, lift - 4, 0.8), () => {
    traceOval(context, center, length, length * 0.5, angle, 0);
  });
  fill(context, toneColor(base, lift + 8, 0.45), () => {
    traceOval(
      context,
      { x: center.x - length * 0.2, y: center.y - length * 0.15 },
      length * 0.5,
      length * 0.22,
      angle,
      0,
    );
  });
}

/**
 * Paints a midden of the harvester ants: a long, low heap of empty husks, flakes of chaff and bits of straw that the
 * ants carried out of the nest. Along x, `length` long and `breadth` wide.
 */
export function paintMidden(
  context: Context,
  random: Random,
  length: number,
  breadth: number,
): void {
  const base = CHAFF[1] ?? STRAW;
  // The midden is three or four low lobes in a bent row: the ants drop the husks at a few places.
  const lobeCount = 3 + Math.floor(random() * 2);
  const bend = between(random, -0.35, 0.35) * breadth;
  const lobes = Array.from({ length: lobeCount }, (_, index) => {
    const part = lobeCount === 1 ? 0 : index / (lobeCount - 1) - 0.5;
    return {
      center: {
        x: part * length * 0.62 + between(random, -0.05, 0.05) * length,
        y: bend * (1 - 4 * part * part) + between(random, -0.1, 0.1) * breadth,
      },
      radius: breadth * between(random, 0.42, 0.6) * (1 - Math.abs(part) * 0.5),
    };
  });
  for (const { center, radius } of lobes) {
    const shade = { x: center.x + radius * 0.2, y: center.y + radius * 0.3 };
    fill(
      context,
      glow(context, shade, 0, radius * 1.3, [
        hsl(26, 40, 5, 0.24),
        hsl(26, 40, 5, 0.1),
        hsl(26, 40, 5, 0),
      ]),
      () => {
        traceOval(context, shade, radius * 1.3, radius * 1.2, 0, 0);
      },
    );
  }
  for (const { center, radius } of lobes) {
    fill(
      context,
      glow(context, { x: center.x - radius * 0.25, y: center.y - radius * 0.3 }, 0, radius * 1.1, [
        toneColor(base, -4, 0.7),
        toneColor(base, -10, 0.4),
        toneColor(base, -14, 0),
      ]),
      () => {
        traceOval(context, center, radius * 1.1, radius * 1.05, 0, 0);
      },
    );
  }
  // The husks get fewer to the edge of each lobe, and a few lie far out: the wind blew them away.
  const places = lobes
    .flatMap(({ center, radius }) =>
      Array.from({ length: Math.round(radius * radius * 0.11) }, () => {
        const far = radius * (random() + random()) * 0.72;
        return { place: away(center, random() * FULL, far), center, radius };
      }),
    )
    .sort((one, other) => one.place.y - other.place.y);
  places.forEach(({ place, center, radius }, index) => {
    const lift = moundLift(place, center, radius * 1.1) * 1.5;
    if (index % 2 === 0) paintHusk(context, random, place, lift);
    else paintFlake(context, random, place, lift);
  });
  const reach = length / 2;
  // Bits of straw in it.
  for (let bit = 0; bit < length / 28; bit++) {
    const from = away(ORIGIN, random() * FULL, reach * 0.8 * Math.sqrt(random()));
    const to = away(from, random() * FULL, between(random, 10, 20));
    stroke(context, toneColor(STRAW, -6), 2.2, () => {
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    });
    stroke(context, toneColor(STRAW, 10, 0.6), 0.8, () => {
      context.moveTo(from.x - 0.5, from.y - 0.5);
      context.lineTo(to.x - 0.5, to.y - 0.5);
    });
  }
}

/**
 * Paints a seed head of grass that lies on the ground, along x: a thin bent stalk of straw with its contact shade, and
 * the spikelets on both sides of its upper part, by turns, each pointed to the tip. Some spikelets fell off.
 */
export function paintSeedHead(context: Context, random: Random, length: number): void {
  const bend = between(random, -length * 0.1, length * 0.1);
  const stalk = smoothPath(
    [
      { x: -length / 2, y: 0 },
      { x: 0, y: bend },
      { x: length / 2, y: bend * 0.4 + between(random, -8, 8) },
    ],
    12,
  );
  const width = between(random, 2.4, 3.4);
  for (const [color, wide, by] of [
    [hsl(26, 30, 5, 0.4), width * 1.8, 2.5],
    [toneColor(STRAW, -4), width, 0],
    [toneColor(STRAW, 12, 0.7), width * 0.35, -width * 0.25],
  ] as const) {
    stroke(context, color, wide, () => {
      traceLine(
        context,
        stalk.map(({ x, y }) => ({ x: x + by, y: y + by })),
        0,
      );
    });
  }
  // The spikelets: on the upper half of the stalk, smaller to the tip.
  const from = Math.floor(stalk.length * 0.45);
  for (let index = from; index < stalk.length - 1; index++) {
    if (random() < 0.12) continue;
    const point = stalk[index] ?? ORIGIN;
    const next = stalk[index + 1] ?? point;
    const heading = Math.atan2(next.y - point.y, next.x - point.x);
    const part = (index - from) / (stalk.length - from);
    const size = length * 0.09 * (1.1 - 0.5 * part);
    for (const side of [-1, 1]) {
      const angle = heading + side * between(random, 0.35, 0.6);
      const shape = leaf(point, angle, size, size * 0.42, 0);
      const tone = pick(random, SPIKELET, STRAW);
      fill(context, hsl(26, 30, 5, 0.35), () => {
        context.save();
        context.translate(1.5, 2);
        traceLeafPath(context, shape);
        context.restore();
      });
      fill(
        context,
        glow(context, { x: point.x - size * 0.3, y: point.y - size * 0.3 }, 0, size * 1.4, [
          toneColor(tone, 8),
          toneColor(tone, -6),
        ]),
        () => {
          traceLeafPath(context, shape);
        },
      );
      stroke(context, toneColor(tone, -12, 0.5), 0.7, () => {
        context.moveTo(shape.base.x, shape.base.y);
        context.lineTo(shape.tip.x, shape.tip.y);
      });
    }
  }
}

/** Adds the outline of a leaf to the path, with no shift. */
function traceLeafPath(context: Context, shape: ReturnType<typeof leaf>): void {
  context.moveTo(shape.base.x, shape.base.y);
  context.bezierCurveTo(
    shape.outerNear.x,
    shape.outerNear.y,
    shape.outerFar.x,
    shape.outerFar.y,
    shape.tip.x,
    shape.tip.y,
  );
  context.bezierCurveTo(
    shape.innerFar.x,
    shape.innerFar.y,
    shape.innerNear.x,
    shape.innerNear.y,
    shape.base.x,
    shape.base.y,
  );
}

/** Paints a few cracked shells of large seeds: two halves, each a dark bowl with a pale rim. */
export function paintCrackedShells(context: Context, random: Random): void {
  const shells = 2 + Math.floor(random() * 3);
  for (let index = 0; index < shells; index++) {
    const center = away(ORIGIN, random() * FULL, between(random, 0, 18));
    const angle = random() * FULL;
    const length = between(random, 16, 24);
    const tone = pick(random, SEED_KINDS.flat, STRAW);
    const outline = grain(center, angle, length, length * 0.6, 14);
    fill(context, hsl(26, 30, 5, 0.45), () => {
      traceBlob(
        context,
        outline.map(({ x, y }) => ({ x: x + 1.5, y: y + 2 })),
        0,
      );
    });
    fill(context, toneColor(tone, 4), () => {
      traceBlob(context, outline, 0);
    });
    // The inside of the shell: pale and hollow, with the shade of the rim at the top left.
    const inner = grain(center, angle, length * 0.8, length * 0.42, 14);
    fill(
      context,
      glow(context, { x: center.x + length * 0.15, y: center.y + length * 0.15 }, 0, length * 0.6, [
        toneColor(CHAFF[0] ?? STRAW, -6),
        toneColor(CHAFF[1] ?? STRAW, -16),
      ]),
      () => {
        traceBlob(context, inner, 0);
      },
    );
  }
}

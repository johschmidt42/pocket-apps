import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The small things of the litter of leaves: leaves of beech and hornbeam, the skeleton of an old leaf, the open cups of
 * beech nuts, a snail shell and a feather, all seen from above, each around its own middle (0, 0). The form "litter" of
 * the forest paints them on its floor (`forest-litter-painter.ts`), and the balls of the ball rollers have some of them in
 * their earth (`roll-ball-painter.ts`).
 */

type Context = CanvasRenderingContext2D;
type Random = () => number;

const MIDDLE: Point = { x: 0, y: 0 };

/** The shape of a leaf: a beech leaf has a soft wavy edge, a hornbeam leaf is longer and has fine teeth. */
export type LeafKind = "beech" | "hornbeam";

/** The outline of a leaf along x, from its stalk at `-length / 2` to its tip, and the half width along it. */
export function litterLeaf(random: Random, kind: LeafKind, length: number) {
  const wide =
    length * (kind === "beech" ? between(random, 0.3, 0.36) : between(random, 0.23, 0.28));
  const bend = between(random, -0.07, 0.07) * length;
  const steps = kind === "beech" ? 14 : 22;
  /** A leaf that bends: its middle line. */
  const line = (part: number) => bend * Math.sin(Math.PI * part);
  const half = (part: number) => wide * Math.sin(Math.PI * part ** 0.86) ** 0.82;
  const at = (part: number, out: number): Point => ({
    x: (part - 0.5) * length,
    y: line(part) + out,
  });
  const edge = (side: number) =>
    Array.from({ length: steps - 1 }, (_, index) => {
      const part = (index + 1) / steps;
      const wave =
        kind === "beech" ? 0.035 * Math.sin(part * 24 + side) : index % 2 === 0 ? 0.07 : 0;
      return at(part, side * half(part) * (1 + wave));
    });
  const outline = [at(0, 0), ...edge(1), at(1, 0), ...edge(-1).reverse()];
  const pairs = kind === "beech" ? 6 : 9;
  const middle = Array.from({ length: 6 }, (_, index) => at(index / 5.2, 0));
  const ribs = Array.from({ length: pairs }, (_, index) => (index + 0.7) / (pairs + 1.1)).flatMap(
    (part) => [1, -1].map((side) => [at(part, 0), at(part + 0.13, side * half(part + 0.13) * 0.9)]),
  );
  const stalk = [at(0, 0), { x: -length * 0.64, y: between(random, -0.06, 0.06) * length }];
  return { outline, middle, ribs, stalk, wide };
}

/**
 * Paints a fallen leaf along x: its stalk, its blade (lighter at one side of its fold), its veins and its thin edge.
 * `clear` (0 to 1) is how much the veins and the edge show: a leaf deep in the litter is only a dim shape.
 */
export function paintLitterLeaf(
  context: Context,
  random: Random,
  kind: LeafKind,
  length: number,
  tone: Tone,
  clear: number,
): void {
  const { outline, middle, ribs, stalk, wide } = litterLeaf(random, kind, length);
  stroke(context, toneColor(tone, -7), Math.max(length * 0.03, 1), () => {
    traceLine(context, stalk, 0);
  });
  const side = random() < 0.5 ? -1 : 1;
  fill(
    context,
    glow(context, { x: -length * 0.1, y: side * wide * 0.8 }, 0, length * 0.75, [
      toneColor(tone, 4 * clear + 1),
      toneColor(tone, 0),
      toneColor(tone, -6),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  if (clear <= 0) return;
  // A dark spot or a hole that a small animal ate.
  if (random() < 0.45) {
    const at = { x: between(random, -0.25, 0.25) * length, y: between(random, -0.4, 0.4) * wide };
    fill(context, toneColor(tone, -11, 0.75), () => {
      traceBlob(context, blob(random, at, length * between(random, 0.03, 0.075), 0.4, 7), 0);
    });
  }
  stroke(context, toneColor(tone, -9, 0.5 * clear), Math.max(length * 0.018, 0.7), () => {
    for (const rib of ribs) traceLine(context, rib, 0);
  });
  stroke(context, toneColor(tone, 13, 0.62 * clear), Math.max(length * 0.022, 0.9), () => {
    traceLine(context, middle, 0);
  });
  stroke(context, toneColor(tone, 9, 0.3 * clear), Math.max(length * 0.016, 0.7), () => {
    traceLine(context, outline.slice(0, Math.ceil(outline.length / 2)), 0);
  });
}

/** Paints the skeleton of an old leaf: only its veins are left, as a fine pale net. */
export function paintSkeletonLeaf(
  context: Context,
  random: Random,
  length: number,
  tone: Tone,
): void {
  const { outline, middle, ribs, stalk } = litterLeaf(random, "beech", length);
  fill(context, toneColor(tone, -8, 0.16), () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, toneColor(tone, 0, 0.75), 1.7, () => {
    traceLine(context, stalk, 0);
    traceLine(context, middle, 0);
  });
  stroke(context, toneColor(tone, -3, 0.6), 1, () => {
    for (const rib of ribs) traceLine(context, rib, 0);
    traceLine(context, outline, 0, true);
  });
  // The net between the ribs: short threads across.
  stroke(context, toneColor(tone, -5, 0.4), 0.6, () => {
    ribs.forEach((rib, index) => {
      const next = ribs[index + 2];
      const [from, to] = rib;
      const [nextFrom, nextTo] = next ?? [];
      if (from === undefined || to === undefined || nextFrom === undefined || nextTo === undefined)
        return;
      for (const part of [0.25, 0.45, 0.65, 0.85]) {
        context.moveTo(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part);
        context.lineTo(
          nextFrom.x + (nextTo.x - nextFrom.x) * part,
          nextFrom.y + (nextTo.y - nextFrom.y) * part,
        );
      }
    });
  });
}

/** Paints the open cup of a beech nut: four woody lobes with short bristles, and the brown nuts in it. */
export function paintBeechCup(context: Context, random: Random, size: number, tone: Tone): void {
  const start = random() * FULL;
  for (let lobe = 0; lobe < 4; lobe++) {
    const turn = start + (lobe * FULL) / 4 + between(random, -0.14, 0.14);
    const middle = away(MIDDLE, turn, size * 0.55);
    stroke(context, toneColor(tone, -10), size * 0.07, () => {
      for (let bristle = 0; bristle < 9; bristle++) {
        const way = turn + ((bristle - 4) / 4) * 1.05;
        const from = away(middle, way, size * 0.36);
        const to = away(middle, way, size * between(random, 0.52, 0.64));
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
    fill(
      context,
      glow(context, away(MIDDLE, turn, size * 0.3), 0, size * 0.85, [
        toneColor(tone, 12),
        toneColor(tone, 3),
        toneColor(tone, -7),
      ]),
      () => {
        traceOval(context, middle, size * 0.47, size * 0.33, turn, 0);
      },
    );
  }
  for (const [turn, far] of [
    [start + 0.5, 0.2],
    [start + 3.4, 0.16],
  ] as const) {
    const at = away(MIDDLE, turn, size * far);
    const corners = [0, 1, 2].map((corner) => away(at, turn + (corner * FULL) / 3, size * 0.3));
    fill(context, toneColor({ ...tone, hue: tone.hue - 6 }, -9), () => {
      traceLine(context, corners, 0, true);
    });
    stroke(context, toneColor(tone, 16, 0.6), size * 0.05, () => {
      traceLine(context, [at, corners[0] ?? at], 0);
    });
  }
}

/** Paints a snail shell from above: a spiral of round whorls with a dark band, light at the top left. */
export function paintSnailShell(context: Context, random: Random, size: number, tone: Tone): void {
  const turn = random() * FULL;
  fill(context, toneColor(tone, -34, 0.5), () => {
    traceOval(context, { x: size * 0.14, y: size * 0.2 }, size * 1.06, size, 0, 0);
  });
  // The mouth of the shell.
  const mouth = away(MIDDLE, turn, size * 0.62);
  fill(context, toneColor(tone, -20), () => {
    traceOval(context, mouth, size * 0.5, size * 0.36, turn + 1.2, 0);
  });
  fill(
    context,
    glow(context, { x: -size * 0.35, y: -size * 0.4 }, 0, size * 1.6, [
      toneColor(tone, 14),
      toneColor(tone, 0),
      toneColor(tone, -20),
    ]),
    () => {
      traceOval(context, MIDDLE, size, size * 0.94, 0, 0);
    },
  );
  const spiral = (grow: number) =>
    Array.from({ length: 46 }, (_, index) => {
      const part = index / 45;
      return away(MIDDLE, turn + 0.35 - part * 2.55 * FULL, size * grow * (1 - part) ** 1.15);
    });
  stroke(context, toneColor(tone, -26, 0.8), size * 0.075, () => {
    traceLine(context, spiral(0.95), 0);
  });
  stroke(context, toneColor({ ...tone, hue: tone.hue - 8 }, -16, 0.6), size * 0.11, () => {
    traceLine(context, spiral(0.78), 0);
  });
  stroke(context, toneColor(tone, 22, 0.55), size * 0.05, () => {
    traceLine(context, spiral(0.86).slice(2, 12), 0);
  });
}

/** Paints a feather along x: a bent quill with fine barbs, with some gaps, and loose down at its foot. */
export function paintFeather(context: Context, random: Random, length: number, tone: Tone): void {
  const bend = between(random, 0.1, 0.17) * length * (random() < 0.5 ? -1 : 1);
  const line = (part: number): Point => ({
    x: (part - 0.5) * length,
    y: bend * Math.sin(Math.PI * part * 0.9),
  });
  const gap = between(random, 0.5, 0.75);
  for (const [shade, width, alpha] of [
    [-9, 2.6, 0.9],
    [5, 1.2, 0.75],
  ] as const) {
    stroke(context, toneColor(tone, shade, alpha), width, () => {
      for (let barb = 0; barb < 62; barb++) {
        const part = 0.16 + (0.83 * barb) / 61;
        for (const side of [-1, 1]) {
          if (side === 1 && Math.abs(part - gap) < 0.025) continue;
          const from = line(part);
          const reach =
            length *
            (side === 1 ? 0.145 : 0.09) *
            Math.sin(Math.PI * Math.min(part * 0.93, 1)) ** 0.6;
          const to = away(from, side * between(random, 0.62, 0.72), reach);
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
        }
      }
    });
  }
  stroke(context, toneColor(tone, 8, 0.4), 0.9, () => {
    for (let down = 0; down < 16; down++) {
      const from = line(between(random, 0.07, 0.18));
      const to = away(from, random() * FULL, length * between(random, 0.03, 0.08));
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  stroke(context, toneColor(tone, 24), 2.4, () => {
    traceLine(
      context,
      Array.from({ length: 12 }, (_, index) => line(index / 11)),
      0,
    );
  });
}

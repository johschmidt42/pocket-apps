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
import { outlineShade, within, type Context } from "./picnic-form-kit.ts";
import { combCells, hexagon, paperBands } from "./picnic-form-shapes.ts";

/**
 * The parts of the paper nest of the wasps, each around (0, 0): a shell with its bands, a torn hole with the comb
 * behind it, and a flake of paper. `picnic-paper-painter.ts` puts them in their places.
 */

/**
 * The colors of the paper. Each ball of chewed wood gives one band: gray from a weathered fence, beige from a dry reed,
 * brown from bark. They are dull: a saturated beige looks golden.
 */
export const PAPERS: Tone[] = [
  { hue: 215, saturation: 7, lightness: 36 },
  { hue: 30, saturation: 17, lightness: 41 },
  { hue: 22, saturation: 24, lightness: 25 },
  { hue: 210, saturation: 8, lightness: 23 },
  { hue: 32, saturation: 12, lightness: 32 },
  { hue: 18, saturation: 18, lightness: 18 },
];
const ORIGIN: Point = { x: 0, y: 0 };
/** The dark in the nest. */
const DARK: Tone = { hue: 24, saturation: 26, lightness: 6 };
/** The walls of the cells, the silk over a pupa, and a larva. */
const WALL: Tone = { hue: 30, saturation: 15, lightness: 40 };
const SILK: Tone = { hue: 32, saturation: 12, lightness: 58 };
const LARVA: Tone = { hue: 34, saturation: 26, lightness: 60 };

/** How the edge of a paper goes in and out: three waves with their own phases. */
type Wobble = [number, number, number];

/** A random wobble. */
function wobbleOf(random: () => number): Wobble {
  return [random() * FULL, random() * FULL, random() * FULL];
}

/** The closed edge of a band of a shell: a wavy circle. `part` moves the small waves, so that no two bands are equal. */
function bandEdge(radius: number, part: number, [one, two, three]: Wobble): Point[] {
  const size = radius * part;
  // The bands lie close together at the lower edge of the shell and far from each other at its top.
  const center = { x: 0, y: -(1 - part) * radius * 0.3 };
  return Array.from({ length: 44 }, (_, corner) => {
    const angle = (FULL * corner) / 44;
    const wave =
      0.035 * Math.sin(angle * 3 + one) +
      0.022 * Math.sin(angle * 7 + two + part * 4) +
      0.012 * Math.sin(angle * 15 + three + part * 11);
    return away(center, angle, size * (1 + wave));
  });
}

/**
 * Paints one shell of the nest: a round sheet of paper that hangs over the shells above it on the field, with a soft
 * shade under its edge. It is a stack of bands in the colors of the paper, each with a light line at its edge, and with
 * the fibers of the wood along it. The light comes from the top left: its left side is lighter.
 */
export function paintShell(context: Context, random: () => number, radius: number): void {
  const wobble = wobbleOf(random);
  const bands = paperBands(random, PAPERS.length, 0.045, 0.115);
  const trace = (points: Point[]) => () => {
    traceBlob(context, points, 0);
  };
  outlineShade(context, bandEdge(radius, 1, wobble), radius * 0.075, 0.8);
  for (const { from, tone } of bands) {
    const paper = PAPERS[tone];
    // The upper half of a shell is under the next one: the last bands are not painted.
    if (paper === undefined || from < 0.14) continue;
    const edge = trace(bandEdge(radius, from, wobble));
    fill(context, toneColor(paper, between(random, -2.5, 2.5)), edge);
    stroke(context, hsl(28, 14, 12, 0.5), 3.4, edge);
    stroke(context, toneColor(paper, 15, 0.55), 1.5, edge);
    stroke(context, toneColor(paper, pick(random, [-7, 7], 7), 0.4), radius * 0.012, () => {
      for (let fiber = 0; fiber < 7; fiber++) {
        const start = between(random, 0, FULL);
        const size = radius * (from - between(random, 0.015, 0.05));
        const y = -(1 - from) * radius * 0.3;
        context.moveTo(Math.cos(start) * size, y + Math.sin(start) * size);
        context.arc(0, y, size, start, start + between(random, 0.1, 0.5));
      }
    });
  }
  const edge = trace(bandEdge(radius, 1, wobble));
  const bulge = { x: -radius * 0.42, y: radius * 0.3 };
  fill(
    context,
    glow(context, bulge, 0, radius * 1.5, [
      hsl(36, 22, 78, 0.2),
      hsl(30, 14, 40, 0),
      hsl(228, 24, 5, 0.5),
    ]),
    edge,
  );
  // The shell sinks in to its top, where it hangs under the next ones: it looks round.
  fill(
    context,
    glow(context, { x: radius * 0.1, y: radius * 0.05 }, 0, radius * 0.8, [
      hsl(24, 26, 5, 0.42),
      hsl(24, 26, 5, 0.22),
      hsl(24, 26, 5, 0),
    ]),
    edge,
  );
  stroke(context, hsl(34, 16, 66, 0.4), 3, edge);
}

/** The torn edge of a hole: a wavy ring with small teeth. */
export function tornRing(random: () => number, radius: number, squash: number): Point[] {
  const [one, two] = wobbleOf(random);
  const corners = 64;
  return Array.from({ length: corners }, (_, corner) => {
    const angle = (FULL * corner) / corners;
    const wave = 0.1 * Math.sin(angle * 2 + one) + 0.06 * Math.sin(angle * 5 + two);
    const far = radius * (1 + wave + between(random, -0.035, 0.035));
    return { x: Math.cos(angle) * far, y: Math.sin(angle) * far * squash };
  });
}

/** A line moved by a step. */
function moved(points: Point[], x: number, y: number): Point[] {
  return points.map((point) => ({ x: point.x + x, y: point.y + y }));
}

/**
 * Paints a torn hole in the shells: some layers of paper, each with a smaller hole and in the shade of the layer over
 * it, and behind them the comb in a dim warm light.
 */
export function paintHole(
  context: Context,
  random: () => number,
  radius: number,
  squash: number,
): void {
  const layers = [1, 0.86, 0.72].map((part) => tornRing(random, radius * part, squash));
  const [lip] = layers;
  if (lip === undefined) return;
  // The lip: the paper curls up around the hole.
  stroke(context, hsl(230, 24, 4, 0.45), 26, () => {
    traceLine(context, moved(lip, 5, 7), 0, true);
  });
  stroke(context, toneColor({ hue: 30, saturation: 14, lightness: 46 }, 0), 17, () => {
    traceLine(context, lip, 0, true);
  });
  stroke(context, hsl(34, 18, 66, 0.6), 4, () => {
    traceLine(context, moved(lip, -3.5, -4.5), 0, true);
  });
  layers.forEach((edge, index) => {
    const trace = () => {
      traceLine(context, edge, 0, true);
    };
    within(context, trace, () => {
      if (index === layers.length - 1) paintComb(context, random, radius * 0.86, squash);
      else {
        const paper = PAPERS[index === 0 ? 4 : 2] ?? DARK;
        fill(context, toneColor(paper, -8 - index * 5), () => {
          context.rect(-radius * 1.4, -radius * 1.4, radius * 2.8, radius * 2.8);
        });
        for (const part of [0.95, 0.88, 0.8]) {
          stroke(context, toneColor(paper, part > 0.9 ? -1 : -15, 0.7), radius * 0.024, () => {
            context.ellipse(0, 0, radius * part, radius * part * squash, 0, 0, FULL);
          });
        }
      }
      // The shade of the layer above: wide at the top left, where the light comes from.
      for (const [wide, alpha] of [
        [0.36, 0.2],
        [0.24, 0.25],
        [0.12, 0.35],
      ] as const) {
        stroke(context, hsl(226, 34, 3, alpha), radius * wide, () => {
          traceLine(context, moved(edge, radius * 0.03, radius * 0.04), 0, true);
        });
      }
    });
    if (index > 0) stroke(context, toneColor(WALL, 8 - index * 7, 0.75), 4, trace);
  });
}

/** The comb behind a hole: cells of paper with a dark middle. Some have a lid of silk, from some a larva looks out. */
function paintComb(context: Context, random: () => number, radius: number, squash: number): void {
  fill(context, toneColor(DARK, 0), () => {
    context.rect(-radius * 1.5, -radius * 1.5, radius * 3, radius * 3);
  });
  const size = 54;
  for (const cell of combCells(radius, size)) {
    if (Math.abs(cell.y) > radius * squash + size) continue;
    // The comb fades into the dark at its edge.
    const far = Math.hypot(cell.x, cell.y / squash) / radius;
    const light = -20 * far * far;
    fill(context, toneColor(WALL, light + between(random, -3, 3)), () => {
      traceLine(context, hexagon(cell, size * 0.99), 0, true);
    });
    const inner = hexagon(cell, size * 0.8);
    const deep = { x: cell.x + 5, y: cell.y + 7 };
    const kind = random();
    if (kind < 0.24) {
      // The lid of silk: a small dome.
      fill(
        context,
        glow(context, { x: cell.x - 7, y: cell.y - 8 }, 0, size * 0.62, [
          toneColor(SILK, light + 8),
          toneColor(SILK, light - 4),
          toneColor(SILK, light - 22),
        ]),
        () => {
          traceOval(context, cell, size * 0.42, size * 0.42, 0, 0);
        },
      );
      continue;
    }
    fill(
      context,
      glow(context, deep, 0, size * 0.62, [
        toneColor({ hue: 24, saturation: 42, lightness: 22 }, light * 0.5),
        toneColor(DARK, 1),
        toneColor(DARK, -2),
      ]),
      () => {
        traceLine(context, inner, 0, true);
      },
    );
    stroke(context, toneColor(WALL, light + 16, 0.4), 1.6, () => {
      traceLine(context, inner.slice(0, 4), 0);
    });
    if (kind > 0.8) paintLarva(context, random, cell, size, light);
  }
}

/** The round head of a larva in its cell, with two small dark jaws: it waits for its food. */
function paintLarva(
  context: Context,
  random: () => number,
  cell: Point,
  size: number,
  light: number,
): void {
  const head = { x: cell.x + between(random, -3, 3), y: cell.y + between(random, -3, 3) };
  const wide = size * 0.29;
  fill(
    context,
    glow(context, { x: head.x - wide * 0.4, y: head.y - wide * 0.5 }, 0, wide * 1.7, [
      toneColor(LARVA, light),
      toneColor(LARVA, light - 12),
      toneColor(LARVA, light - 34),
    ]),
    () => {
      traceOval(context, head, wide, wide * 0.94, 0, 0);
    },
  );
  stroke(context, hsl(20, 36, 12, 0.8), 2.4, () => {
    for (const side of [-1, 1]) {
      context.moveTo(head.x + side * 5, head.y + 3);
      context.lineTo(head.x + side * 1.5, head.y + 8);
    }
  });
}

/** Paints a flake of paper that fell off a shell: a small torn piece with two or three bands, curled at one edge. */
export function paintFlake(context: Context, random: () => number, size: number): void {
  const piece = blob(random, ORIGIN, size, 0.24, 11, 0.62);
  outlineShade(context, piece, size * 0.2, 0.65);
  const trace = () => {
    traceLine(context, piece, 0, true);
  };
  const paper = pick(random, PAPERS, WALL);
  within(context, trace, () => {
    fill(context, toneColor(paper, 4), trace);
    for (let band = 0; band < 3; band++) {
      const y = size * (-0.5 + band * 0.42);
      const tone = pick(random, PAPERS, WALL);
      stroke(context, toneColor(tone, 3, 0.85), size * 0.2, () => {
        context.moveTo(-size * 1.2, y + size * 0.14);
        context.quadraticCurveTo(0, y - size * 0.2, size * 1.2, y + size * 0.14);
      });
    }
  });
  stroke(context, hsl(34, 16, 68, 0.45), 2, trace);
}

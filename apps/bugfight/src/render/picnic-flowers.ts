import { fill, FULL, glow, stroke, traceBlade, traceBlob, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  blob,
  hsl,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import type { Context } from "./picnic-form-kit.ts";

/**
 * The painters of the small plants of a lawn, seen from very near and from above: daisies, clover, the clocks and the
 * leaves of the dandelion. Each painter draws in the units of its plant: its middle is at (0, 0).
 * The hearts of the daisies are a dull ochre, not golden (the pollen). The petals are cool: the seeds of Seven are warm.
 */

type Random = () => number;

const ORIGIN: Point = { x: 0, y: 0 };
const PETAL: Tone = { hue: 216, saturation: 14, lightness: 70 };
const HEART: Tone = { hue: 38, saturation: 42, lightness: 36 };
const CLOVER: Tone = { hue: 118, saturation: 34, lightness: 27 };
const FLUFF: Tone = { hue: 210, saturation: 12, lightness: 74 };
const DANDELION: Tone = { hue: 96, saturation: 38, lightness: 27 };

/** Paints a daisy from above: two rings of narrow petals, the lower ones in the shade, and a round heart of florets. */
export function paintDaisy(context: Context, random: Random, size: number): void {
  fill(context, hsl(120, 40, 4, 0.35), () => {
    traceOval(context, { x: size * 0.16, y: size * 0.22 }, size * 0.98, size * 0.98, 0, 0);
  });
  const count = 15 + Math.floor(random() * 4);
  for (const ring of [0, 1]) {
    for (let petal = 0; petal < count; petal++) {
      const angle = ((petal + ring * 0.5 + between(random, -0.2, 0.2)) / count) * FULL;
      const long = size * between(random, 0.88, 1.04) * (ring === 0 ? 1 : 0.9);
      // A petal that points to the light is brighter.
      const light = -Math.cos(angle) * 0.6 - Math.sin(angle) * 0.7;
      const shape = blade(
        away(ORIGIN, angle, size * 0.2),
        angle,
        long - size * 0.2,
        size * 0.1,
        size * 0.15,
        between(random, -0.05, 0.05) * size,
      );
      fill(context, toneColor(PETAL, (ring === 0 ? -17 : -2) + light * 5), () => {
        traceBlade(context, shape, 0);
      });
      if (ring === 0) continue;
      stroke(context, toneColor(PETAL, -18, 0.35), Math.max(size * 0.02, 0.7), () => {
        const from = away(ORIGIN, angle, size * 0.36);
        const to = away(ORIGIN, angle, long * 0.82);
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      });
    }
  }
  fill(context, hsl(220, 30, 12, 0.35), () => {
    traceOval(context, { x: size * 0.04, y: size * 0.05 }, size * 0.31, size * 0.31, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -size * 0.1, y: -size * 0.12 }, 0, size * 0.45, [
      toneColor(HEART, 8),
      toneColor(HEART, 0),
      toneColor(HEART, -13),
    ]),
    () => {
      traceOval(context, ORIGIN, size * 0.27, size * 0.27, 0, 0);
    },
  );
  // The florets: small dots in a spiral.
  for (const lift of [-12, 9]) {
    fill(context, toneColor(HEART, lift, 0.75), () => {
      for (let floret = 2; floret < 34; floret++) {
        const place = away(ORIGIN, floret * 2.4, size * 0.044 * Math.sqrt(floret));
        const by = lift > 0 ? -size * 0.012 : size * 0.008;
        traceOval(context, { x: place.x + by, y: place.y + by }, size * 0.02, size * 0.02, 0, 0);
      }
    });
  }
}

/**
 * Paints a leaf of clover from above: three round leaflets, each with its fold and its pale mark. `color` is the green
 * of the leaf: the bright green of the lawn of the picnic, or the darker one of a place with darker grass.
 */
export function paintClover(context: Context, random: Random, size: number, color = CLOVER): void {
  const start = random() * FULL;
  const tone = { ...color, lightness: color.lightness + between(random, -4, 4) };
  for (let part = 0; part < 3; part++) {
    const angle = start + (part * FULL) / 3 + between(random, -0.12, 0.12);
    const middle = away(ORIGIN, angle, size * 0.56);
    const shape = blob(random, middle, size * 0.5, 0.05, 9, 0.9, angle);
    fill(context, hsl(120, 40, 4, 0.35), () => {
      traceBlob(
        context,
        shape.map(({ x, y }) => ({ x: x + size * 0.1, y: y + size * 0.14 })),
        0,
      );
    });
    fill(
      context,
      glow(context, { x: middle.x - size * 0.2, y: middle.y - size * 0.25 }, 0, size * 0.9, [
        toneColor(tone, 8),
        toneColor(tone, 1),
        toneColor(tone, -8),
      ]),
      () => {
        traceBlob(context, shape, 0);
      },
    );
    // The pale mark: a bent band across each leaflet.
    const side = { x: -Math.sin(angle), y: Math.cos(angle) };
    const mark = (across: number, far: number) => {
      const on = away(ORIGIN, angle, size * far);
      return { x: on.x + side.x * size * across, y: on.y + side.y * size * across };
    };
    stroke(context, toneColor(tone, 20, 0.5), size * 0.09, () => {
      const [from, over, to] = [mark(-0.36, 0.48), mark(0, 0.86), mark(0.36, 0.48)];
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(over.x, over.y, to.x, to.y);
    });
    stroke(context, toneColor(tone, -9, 0.6), size * 0.03, () => {
      const tip = away(ORIGIN, angle, size * 0.98);
      context.moveTo(0, 0);
      context.lineTo(tip.x, tip.y);
    });
  }
}

/** Paints the rosette of a dandelion from above: long leaves with teeth that point back to the middle. */
export function paintDandelionLeaves(context: Context, random: Random, size: number): void {
  const count = 8 + Math.floor(random() * 3);
  const start = random() * FULL;
  for (let index = 0; index < count; index++) {
    const angle = start + (index / count) * FULL + between(random, -0.16, 0.16);
    const long = size * between(random, 0.72, 1.06);
    const side = { x: -Math.sin(angle), y: Math.cos(angle) };
    const teeth = 6;
    const edge = (sign: number) =>
      Array.from({ length: teeth * 2 + 1 }, (_, step) => {
        const part = 0.1 + (0.9 * step) / (teeth * 2);
        const wide = size * 0.17 * Math.sin(Math.PI * part ** 1.25) ** 0.8;
        const tooth = step % 2 === 1 ? 1 : 0.36;
        // The point of a tooth looks back to the middle of the plant.
        const on = away(ORIGIN, angle, long * (step % 2 === 1 ? part - 0.05 : part));
        return { x: on.x + side.x * wide * tooth * sign, y: on.y + side.y * wide * tooth * sign };
      });
    const outline = [ORIGIN, ...edge(1), ...edge(-1).reverse()];
    const light = -Math.cos(angle) * 0.6 - Math.sin(angle) * 0.7;
    const trace = (by: number) => () => {
      outline.forEach(({ x, y }, corner) => {
        if (corner === 0) context.moveTo(x + by * 0.7, y + by);
        else context.lineTo(x + by * 0.7, y + by);
      });
      context.closePath();
    };
    fill(context, hsl(120, 40, 4, 0.35), trace(size * 0.07));
    fill(context, toneColor(DANDELION, light * 5 + between(random, -2, 2)), trace(0));
    stroke(context, toneColor(DANDELION, 14, 0.6), size * 0.022, () => {
      const tip = away(ORIGIN, angle, long * 0.93);
      context.moveTo(0, 0);
      context.lineTo(tip.x, tip.y);
    });
  }
}

/**
 * Paints the clock of a dandelion from above: a ball of fine stars on thin stalks. The grass shows through it. Some of
 * the stars are gone: the wind took them.
 */
export function paintDandelionClock(context: Context, random: Random, size: number): void {
  fill(
    context,
    glow(context, { x: size * 0.2, y: size * 0.3 }, 0, size * 1.1, [
      hsl(120, 40, 4, 0.4),
      hsl(120, 40, 4, 0.22),
      hsl(120, 40, 4, 0),
    ]),
    () => {
      traceOval(context, { x: size * 0.2, y: size * 0.3 }, size * 1.1, size * 1.1, 0, 0);
    },
  );
  fill(
    context,
    glow(context, { x: -size * 0.3, y: -size * 0.35 }, 0, size * 1.4, [
      toneColor(FLUFF, 0, 0.36),
      toneColor(FLUFF, -8, 0.2),
      toneColor(FLUFF, -20, 0.1),
    ]),
    () => {
      traceOval(context, ORIGIN, size * 0.94, size * 0.94, 0, 0);
    },
  );
  const gone = random() * FULL;
  const stars = Array.from({ length: 62 }, (_, index) => {
    const far = Math.sqrt((index + 0.5) / 62);
    const angle = index * 2.4;
    return { angle, far: Math.sin((far * Math.PI) / 2) * 0.92 };
  }).filter(({ angle, far }) => far < 0.5 || Math.cos(angle - gone) < 0.86);
  stroke(context, toneColor(FLUFF, -14, 0.5), Math.max(size * 0.016, 0.7), () => {
    for (const { angle, far } of stars) {
      const tip = away(ORIGIN, angle, size * far);
      context.moveTo(0, 0);
      context.lineTo(tip.x, tip.y);
    }
  });
  for (const { angle, far } of stars) {
    const tip = away(ORIGIN, angle, size * far);
    const light = -Math.cos(angle) * far * 0.6 - Math.sin(angle) * far * 0.7;
    stroke(context, toneColor(FLUFF, light * 7, 0.62), Math.max(size * 0.014, 0.7), () => {
      const rays = 7;
      for (let ray = 0; ray < rays; ray++) {
        const end = away(tip, (ray / rays) * FULL + angle, size * 0.16);
        context.moveTo(tip.x, tip.y);
        context.lineTo(end.x, end.y);
      }
    });
  }
  fill(context, hsl(30, 24, 20), () => {
    traceOval(context, ORIGIN, size * 0.13, size * 0.13, 0, 0);
  });
  fill(context, hsl(34, 22, 40, 0.7), () => {
    traceOval(context, { x: -size * 0.03, y: -size * 0.04 }, size * 0.07, size * 0.06, 0, 0);
  });
}

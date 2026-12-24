import {
  dripstoneRings,
  middleOf,
  noiseField,
  reliefPixels,
  sheetOutline,
  turnedBack,
  type Relief,
} from "./cave-form-shapes.ts";
import { FORM_TILE, type Context } from "./forest-kit.ts";
import {
  context2d,
  createSheet,
  drawMoved,
  drawTurned,
  fill,
  FULL,
  glow,
  paintLump,
  shadeOf,
  soften,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
  WIDTH,
  type Painting,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { traceRibbon } from "./pond-form-kit.ts";
import { smoothPath } from "./workers.ts";

/**
 * The tools that the ten forms of the cave share (`cave-forms.ts`): the ground with its relief, the work of the spiders
 * (sheets of silk, funnel webs, ropes and wrapped prey), stones, dripstones from above, soft lights, the rock near the
 * camera and the air. Each form has its own colors and its own things. All is seen straight from above, with the light from
 * the top left. Nothing is pink (the enemy shots), nothing is golden (the pollen), and the silk is a dull gray, never the
 * cream white of the stones of Seven.
 */

export type Random = () => number;

/** The speed of the ground of each form and of all that lies or stands on it, in field units per second. */
export const CAVE_FORM_SPEED = 26;

export const ORIGIN: Point = { x: 0, y: 0 };
/** The way from a thing to the light, of the length 1: the top left. */
export const TO_LIGHT: Point = { x: -0.6, y: -0.8 };

/** The color of all shade in the cave: a very dark blue green. */
export const shade = (alpha: number) => hsl(196, 34, 3, alpha);

/** The silk of the spiders: a dull gray. The painter gives it a low opacity. */
export const GRAY_SILK: Tone = { hue: 206, saturation: 7, lightness: 60 };

// ---------------------------------------------------------------------------------------------------------------
// The ground
// ---------------------------------------------------------------------------------------------------------------

/**
 * The relief of a ground is so many pixels large: it is a little soft, and the strokes and stones on it are sharp. The unit
 * tests make it small.
 */
export const RELIEF = { wide: 640, high: 1280 };

/** The sheet of a ground with its relief: rock, sand or earth with real volume. The painter puts its stones on it. */
export function reliefSheet(look: Omit<Relief, "pixels" | "tile">): Sheet {
  const sheet = createSheet(1024, 2048, FORM_TILE);
  reliefOver(sheet, look);
  return sheet;
}

/** Paints a relief over a sheet: the banks of the lake lie over its water. */
export function reliefOver(sheet: Sheet, look: Omit<Relief, "pixels" | "tile">): void {
  // The unit tests have no pictures in their fake canvas.
  if (!("ImageData" in globalThis)) return;
  const canvas = document.createElement("canvas");
  canvas.width = RELIEF.wide;
  canvas.height = RELIEF.high;
  const pixels = reliefPixels({ ...look, pixels: RELIEF, tile: FORM_TILE });
  context2d(canvas).putImageData(new ImageData(pixels, RELIEF.wide, RELIEF.high), 0, 0);
  sheet.context.drawImage(canvas, 0, 0, WIDTH, FORM_TILE);
}

/** The noises that a rocky ground needs, read by the place in the field: `rough` for lumps, `fine` for the grain. */
export function groundNoise(random: Random): {
  wide: (x: number, y: number) => number;
  rough: (x: number, y: number) => number;
  fine: (x: number, y: number) => number;
} {
  const one = noiseField(random, 5, 5, 4);
  const two = noiseField(random, 8, 8, 4);
  return {
    wide: (x, y) => one(x / 3200 + 0.31, y / FORM_TILE),
    rough: (x, y) => two(x / 1600, (2 * y) / FORM_TILE),
    fine: (x, y) => two(x / 400 + 0.17, (8 * y) / FORM_TILE),
  };
}

/** A soft pool of light on the ground: where, how large, how strong, its color, and how it is turned and squeezed. */
export type Pool = {
  at: Point;
  radius: number;
  tone: Tone;
  strength: number;
  squash?: number;
  angle?: number;
};

/** Lays soft pools of light on a sheet: with no edge, from their middle to the outside. */
export function layPools(sheet: Sheet, pools: Pool[], mode: GlobalCompositeOperation): void {
  const { context, tile } = sheet;
  context.globalCompositeOperation = mode;
  for (const { at, radius, tone, strength, squash = 1, angle = 0 } of pools) {
    for (const shift of wrapShifts(at.y, radius, tile)) {
      context.save();
      context.translate(at.x, at.y + shift);
      context.rotate(angle);
      context.scale(1, squash);
      const colors = [1, 0.72, 0.36, 0.12, 0].map((part) => toneColor(tone, 0, strength * part));
      fill(context, glow(context, ORIGIN, 0, radius, colors), () => {
        traceOval(context, ORIGIN, radius, radius, 0, 0);
      });
      context.restore();
    }
  }
  context.globalCompositeOperation = "source-over";
}

/** Puts the soft shade of all things of a sheet under them. `by`: how far it falls, more for higher things. */
export function groundThings(sheet: Sheet, by: number, alpha: number): Painting {
  sheet.context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, shade(1), 512, 1.6), { x: by * 0.7, y: by }, alpha);
  sheet.context.globalCompositeOperation = "source-over";
  return { canvas: sheet.canvas, tile: sheet.tile };
}

// ---------------------------------------------------------------------------------------------------------------
// Stones
// ---------------------------------------------------------------------------------------------------------------

/** Paints a stone around (0, 0) that sits in the ground: a lump with volume, specks, a crack, and grit at its foot. */
export function paintBoulder(
  context: Context,
  random: Random,
  size: number,
  tone: Tone,
  light = 0.35,
): void {
  const shape = blob(random, ORIGIN, size, 0.2, 9, between(random, 0.66, 0.94), random() * FULL);
  paintLump(context, shape, size, tone, light);
  context.save();
  context.beginPath();
  traceBlob(context, shape, 0);
  context.clip();
  // Broad flat faces that broke off: each has its own light.
  for (let face = 0; face < 4; face++) {
    const at = away(ORIGIN, random() * FULL, size * between(random, 0.2, 0.7));
    const lit = -(at.x + at.y) / size;
    const flat = blob(random, at, size * between(random, 0.3, 0.55), 0.3, 6, 0.7, random() * FULL);
    fill(context, toneColor(tone, lit * 7, 0.3), () => {
      traceBlob(context, flat, 0);
    });
  }
  for (const lift of [-8, 9]) {
    fill(context, toneColor(tone, lift, 0.4), () => {
      for (let speck = 0; speck < Math.min(size * 0.9, 70); speck++) {
        const at = away(ORIGIN, random() * FULL, size * Math.sqrt(random()));
        const far = between(random, 0.6, 1.9);
        traceOval(context, at, far, far * 0.8, 0, 0);
      }
    });
  }
  context.restore();
  fill(context, toneColor(tone, -3, 0.9), () => {
    for (let grain = 0; grain < Math.min(size * 0.7, 40); grain++) {
      const at = away(ORIGIN, between(random, -0.6, 2.5), size * between(random, 0.76, 1.12));
      const far = between(random, 1.3, 3.4);
      traceOval(context, at, far, far * 0.8, random(), 0);
    }
  });
}

/** How a dripstone looks: the color of its stone, and of the water in the cup on its top. */
export type Dripstone = { tone: Tone; water: Tone };

/**
 * Paints a dripstone that stands on the ground around (0, 0), seen straight from above: an uneven foot that flows out,
 * folds that run down its sides, some low steps of growth, and a broad flat top where the drops fall, with a shallow
 * puddle. It is wet: a soft light lies on the side to the light. It is never a cone from the side.
 */
export function paintDripstone(
  context: Context,
  random: Random,
  radius: number,
  look: Dripstone,
): void {
  const { tone, water } = look;
  const phase = random() * FULL;
  const lobes = 3 + Math.floor(random() * 3);
  const edge = (center: Point, far: number, wave: number): Point[] =>
    Array.from({ length: 36 }, (_, index) => {
      const turn = (index / 36) * FULL;
      const bend =
        1 +
        wave *
          (0.55 * Math.sin(lobes * turn + phase) +
            0.3 * Math.sin((2 * lobes + 1) * turn + 2 * phase) +
            0.25 * Math.sin(13 * turn + 3 * phase));
      return away(center, turn, far * bend);
    });
  for (const [grow, alpha] of [
    [1.24, 0.12],
    [1.14, 0.18],
    [1.06, 0.24],
  ] as const) {
    fill(context, shade(alpha), () => {
      traceBlob(context, edge({ x: radius * 0.1, y: radius * 0.13 }, radius * grow, 0.14), 0);
    });
  }
  const rings = dripstoneRings(random, radius, 5);
  rings.forEach(({ radius: far, center }, index) => {
    const part = index / rings.length;
    // Each ring is a low step: lit at its top left, dark at its bottom right.
    const lift = -9 + 11 * part + between(random, -1.5, 1.5);
    const shape = edge(center, far, 0.14 * (1 - 0.5 * part));
    const from = { x: center.x - far * 0.7, y: center.y - far * 0.75 };
    const to = { x: center.x + far * 0.7, y: center.y + far * 0.75 };
    const slope = context.createLinearGradient(from.x, from.y, to.x, to.y);
    slope.addColorStop(0, toneColor(tone, lift + 9, 0.8));
    slope.addColorStop(0.42, toneColor(tone, lift + 1, 0.8));
    slope.addColorStop(1, toneColor(tone, lift - 14, 0.8));
    fill(context, slope, () => {
      traceBlob(context, shape, 0);
    });
    // The folds of the stone run down over each step: some are dark, some catch the light.
    const inner = rings[index + 1]?.radius ?? far * 0.8;
    for (const [color, count] of [
      [toneColor(tone, lift - 15, 0.28), 15],
      [toneColor(tone, lift + 15, 0.22), 9],
    ] as const) {
      stroke(context, color, Math.max(radius * 0.035, 1), () => {
        for (let fold = 0; fold < count; fold++) {
          const turn = random() * FULL;
          const start = away(center, turn, inner * 1.02);
          const end = away(center, turn + between(random, -0.08, 0.08), far * 0.93);
          context.moveTo(start.x, start.y);
          context.lineTo(end.x, end.y);
        }
      });
    }
  });
  // The flat top is wet. A shallow puddle lies on it if it is wide enough, and the stone shows through.
  if (radius > 34) {
    const top = rings.at(-1)?.center ?? ORIGIN;
    const wide = radius * between(random, 0.28, 0.38);
    const puddle = blob(random, top, wide, 0.24, 8, between(random, 0.6, 0.85), random() * FULL);
    fill(context, toneColor(water, 6, 0.36), () => {
      traceBlob(context, puddle, 0);
    });
    const shine = { x: top.x - wide * 0.25, y: top.y - wide * 0.25 };
    fill(
      context,
      glow(context, shine, 0, wide, [hsl(150, 12, 80, 0.2), hsl(150, 12, 80, 0)]),
      () => {
        traceBlob(context, puddle, 0);
      },
    );
  }
  // Wet stone: a broad soft light on the shoulder that faces the light.
  const gleam = { x: -radius * 0.42, y: -radius * 0.48 };
  fill(
    context,
    glow(context, gleam, 0, radius * 0.4, [hsl(120, 10, 82, 0.2), hsl(120, 10, 82, 0)]),
    () => {
      traceOval(context, gleam, radius * 0.4, radius * 0.4, 0, 0);
    },
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Silk
// ---------------------------------------------------------------------------------------------------------------

/** How a sheet of silk looks: its color, how dense it is (0 to 1), its threads, and how far its edge bends in. */
export type SilkLook = { tone: Tone; strength: number; threads: number; sag: number };

/**
 * Paints a sheet of silk between its anchors: a thin gray cloth with folds that run from the anchors to its middle, a
 * weave of fine threads, a denser edge, and the guy lines to the ground. It floats: its soft shade lies beside it.
 */
export function paintSilk(
  context: Context,
  random: Random,
  anchors: Point[],
  look: SilkLook,
): void {
  const { tone, strength, threads, sag } = look;
  const steps = 12;
  const outline = sheetOutline(anchors, sag, steps);
  const middle = middleOf(anchors);
  const reach = Math.max(...anchors.map(({ x, y }) => Math.hypot(x - middle.x, y - middle.y)), 1);
  for (const by of [6, 11, 16]) {
    fill(context, shade(0.11), () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
        0,
        true,
      );
    });
  }
  const cloth = [0.42, 0.5, 0.7, 1].map((part) =>
    toneColor(tone, -8 * (1 - part), strength * part),
  );
  fill(context, glow(context, middle, 0, reach, cloth), () => {
    traceLine(context, outline, 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  // The folds: broad soft bands from each anchor to the middle, one side in the light and one in the shade.
  for (const anchor of anchors) {
    const heading = Math.atan2(middle.y - anchor.y, middle.x - anchor.x);
    const long = Math.hypot(middle.x - anchor.x, middle.y - anchor.y);
    for (let fold = 0; fold < 3; fold++) {
      const turn = heading + (fold - 1) * between(random, 0.13, 0.22);
      const way = smoothPath(
        [
          anchor,
          away(anchor, turn, long * 0.4),
          away(away(anchor, turn, long * 0.4), turn + between(random, -0.35, 0.35), long * 0.5),
        ],
        6,
      );
      const wide = reach * between(random, 0.05, 0.13);
      const lit = Math.cos(turn + Math.PI / 2 + 2.2) > 0 ? 1 : -1;
      for (const [side, color] of [
        [lit, toneColor(tone, 10, strength * 0.3)],
        [-lit, shade(strength * 0.32)],
      ] as const) {
        fill(context, color, () => {
          traceRibbon(
            context,
            way.map((point) => away(point, turn + Math.PI / 2, side * wide * 0.3)),
            (part) => wide * Math.sin(Math.PI * Math.min(part * 0.9 + 0.1, 1)),
          );
        });
      }
    }
  }
  // The weave: threads from edge to edge, each with a small bend.
  for (const [part, alpha, width] of [
    [0.7, 0.16, 0.7],
    [0.3, 0.3, 1.1],
  ] as const) {
    stroke(context, toneColor(tone, 10, strength * alpha + 0.03), width, () => {
      for (let thread = 0; thread < threads * part; thread++) {
        const from = outline[Math.floor(random() * outline.length)] ?? middle;
        const to = outline[Math.floor(random() * outline.length)] ?? middle;
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(
          (from.x + to.x) / 2 + between(random, -0.1, 0.1) * reach,
          (from.y + to.y) / 2 + between(random, -0.1, 0.1) * reach,
          to.x,
          to.y,
        );
      }
    });
  }
  // Dust that the cloth caught.
  fill(context, toneColor(tone, -26, 0.5), () => {
    for (let grain = 0; grain < threads * 0.4; grain++) {
      const at = away(middle, random() * FULL, reach * 0.8 * Math.sqrt(random()));
      const far = between(random, 0.7, 2.2);
      traceOval(context, at, far, far * 0.7, random(), 0);
    }
  });
  context.restore();
  // The edge is a little denser, with no hard line.
  stroke(context, toneColor(tone, 0, strength * 0.22), 7, () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, toneColor(tone, 4, strength * 0.4), 1.2, () => {
    traceLine(context, outline, 0, true);
  });
  for (const anchor of anchors) {
    const heading = Math.atan2(anchor.y - middle.y, anchor.x - middle.x);
    stroke(context, toneColor(tone, 6, Math.min(strength + 0.08, 0.5)), 1.2, () => {
      for (const turn of [-0.35, 0, 0.35]) {
        const end = away(anchor, heading + turn, reach * between(random, 0.1, 0.24));
        context.moveTo(anchor.x, anchor.y);
        context.lineTo(end.x, end.y);
      }
    });
  }
}

/**
 * Paints a funnel web around its dark throat at (0, 0): a gray cone of silk that opens to the side `open` and lies down as
 * a sheet there. The wall of the funnel that faces the light is lit, the other one is dark.
 */
export function paintFunnel(
  context: Context,
  random: Random,
  radius: number,
  open: number,
  look: { tone: Tone; strength: number },
): void {
  const { tone, strength } = look;
  const lobes = 19;
  const edge = Array.from({ length: lobes }, (_, index) => {
    const turn = open + (index / lobes) * FULL;
    // The sheet is long at its open side and short at the wall behind the throat.
    const far = radius * (0.62 + 0.38 * Math.cos(turn - open)) * between(random, 0.78, 1.16);
    return away(ORIGIN, turn, Math.max(far, radius * 0.3));
  });
  const outline = sheetOutline(edge, 0.07, 6);
  for (const by of [7, 13]) {
    fill(context, shade(0.1), () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
        0,
        true,
      );
    });
  }
  const cone = away(ORIGIN, open, radius * 0.12);
  fill(
    context,
    glow(context, cone, 0, radius * 1.05, [
      toneColor(tone, -34, 0.95),
      toneColor(tone, -24, 0.86 * strength + 0.1),
      toneColor(tone, -10, 0.8 * strength),
      toneColor(tone, -5, 0.46 * strength),
      toneColor(tone, -2, 0.08 * strength),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  // The inner wall: the light falls on its lower right side.
  const lit = { x: radius * 0.26, y: radius * 0.34 };
  fill(
    context,
    glow(context, lit, 0, radius * 0.6, [
      toneColor(tone, 12, 0.36 * strength),
      toneColor(tone, 12, 0),
    ]),
    () => {
      traceOval(context, lit, radius * 0.6, radius * 0.6, 0, 0);
    },
  );
  const dark = { x: -radius * 0.24, y: -radius * 0.3 };
  fill(context, glow(context, dark, 0, radius * 0.5, [shade(0.5), shade(0)]), () => {
    traceOval(context, dark, radius * 0.5, radius * 0.5, 0, 0);
  });
  // Threads that run down into the throat, a little twisted.
  for (const [count, width, alpha] of [
    [70, 0.7, 0.2],
    [24, 1.3, 0.34],
  ] as const) {
    stroke(context, toneColor(tone, 9, alpha * (0.4 + strength)), width, () => {
      for (let thread = 0; thread < count; thread++) {
        const turn = (thread / count) * FULL + between(random, -0.06, 0.06);
        const from = away(ORIGIN, turn, radius * 1.1);
        const over = away(ORIGIN, turn + 0.3, radius * 0.5);
        const to = away(ORIGIN, turn + 0.75, radius * 0.12);
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(over.x, over.y, to.x, to.y);
      }
    });
  }
  stroke(context, toneColor(tone, 4, 0.16 * (0.5 + strength)), 0.9, () => {
    for (let ring = 0; ring < 9; ring++) {
      const far = radius * (0.2 + 0.085 * ring);
      const start = random() * FULL;
      context.moveTo(Math.cos(start) * far, Math.sin(start) * far * 0.94);
      context.ellipse(0, 0, far, far * 0.94, 0, start, start + between(random, 1.4, 4.4));
    }
  });
  context.restore();
  // The throat: black, with no hard edge.
  fill(
    context,
    glow(context, ORIGIN, 0, radius * 0.24, [
      hsl(200, 34, 2, 1),
      hsl(200, 34, 2, 0.98),
      hsl(200, 34, 3, 0.72),
      hsl(200, 34, 3, 0),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 0.24, radius * 0.22, open, 0);
    },
  );
}

/** Paints a rope of silk along points: many threads that a spider twisted, thick, with a light and a shade side. */
export function paintSilkRope(
  context: Context,
  random: Random,
  points: Point[],
  width: number,
  tone: Tone,
  alpha = 0.85,
): void {
  const line = points.length > 2 ? smoothPath(points, 10) : points;
  stroke(context, shade(0.2), width * 1.5, () => {
    traceLine(
      context,
      line.map(({ x, y }) => ({ x: x + width * 0.7, y: y + width })),
      0,
    );
  });
  for (const [lift, part, by] of [
    [-24, 1, 0],
    [-12, 0.76, -0.08],
    [-2, 0.46, -0.16],
    [8, 0.16, -0.24],
  ] as const) {
    stroke(context, toneColor(tone, lift, alpha), width * part, () => {
      traceLine(
        context,
        line.map(({ x, y }) => ({ x: x + by * width * 0.7, y: y + by * width })),
        0,
      );
    });
  }
  // The twist: short slanted lines across the rope.
  stroke(context, toneColor(tone, -34, 0.4 * alpha), Math.max(width * 0.09, 0.7), () => {
    line.forEach((point, index) => {
      const next = line[index + 1];
      if (next === undefined) return;
      const heading = Math.atan2(next.y - point.y, next.x - point.x);
      const from = away(point, heading + Math.PI / 2, width * 0.42);
      const to = away(away(point, heading, width * 0.6), heading - Math.PI / 2, width * 0.42);
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    });
  });
  // Loose threads that stand off.
  stroke(context, toneColor(tone, 4, 0.22 * alpha), 0.8, () => {
    for (let index = 0; index < line.length; index += 3) {
      const point = line[index] ?? ORIGIN;
      const end = away(point, random() * FULL, width * between(random, 0.8, 1.9));
      context.moveTo(point.x, point.y);
      context.lineTo(end.x, end.y);
    }
  });
}

/** What still shows of the prey in a cocoon: nothing, thin legs, or the wings of a wasp or of a butterfly. */
export type Prey = "hidden" | "legs" | "wings" | "scales";

/** How wrapped prey looks: its silk, what is in it, and how it is turned on the ground (for the light on it). */
export type CocoonLook = { tone: Tone; prey: Prey; angle: number };

/**
 * Paints wrapped prey around (0, 0) along x: an uneven spindle of many turns of silk, dark at its lower right side, with
 * loose threads around it. Parts of the prey stand out of it. Paint it on a canvas that is turned by `look.angle`.
 */
export function paintCocoon(
  context: Context,
  random: Random,
  length: number,
  look: CocoonLook,
): void {
  const { tone } = look;
  const half = length / 2;
  const fat = length * between(random, 0.17, 0.23);
  const hump = between(random, -0.16, 0.16);
  const wave = random() * FULL;
  const at = (part: number) =>
    fat *
    Math.max(1 - (part - hump) ** 2 / (1 + hump * Math.sign(part)) ** 2, 0.02) ** 0.62 *
    (1 + 0.07 * Math.sin(part * 7 + wave));
  const side = (sign: number) =>
    Array.from({ length: 25 }, (_, index) => {
      const part = index / 12 - 1;
      return { x: part * half, y: sign * at(part) };
    });
  const outline = [...side(-1), ...side(1).reverse()];
  paintPrey(context, random, half, fat, look.prey);
  const light = turnedBack(TO_LIGHT, look.angle);
  for (const [by, alpha] of [
    [0.16, 0.2],
    [0.3, 0.2],
    [0.44, 0.13],
  ] as const) {
    fill(context, shade(alpha), () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x - light.x * fat * by, y: y - light.y * fat * by })),
        0,
        true,
      );
    });
  }
  const across = light.y < 0 ? 1 : -1;
  const round = context.createLinearGradient(
    light.x * fat * 0.6,
    -fat * across,
    -light.x * fat * 0.6,
    fat * across,
  );
  round.addColorStop(0, toneColor(tone, 3));
  round.addColorStop(0.26, toneColor(tone, 7));
  round.addColorStop(0.56, toneColor(tone, -8));
  round.addColorStop(1, toneColor(tone, -24));
  fill(context, round, () => {
    traceLine(context, outline, 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, outline, 0, true);
  context.clip();
  // The turns of the silk: bows across the spindle in two directions, dark ones and light ones.
  const turns = Math.round(length / 5);
  for (const [color, width, share] of [
    [toneColor(tone, -26, 0.32), length * 0.012 + 0.6, 0.45],
    [toneColor(tone, 14, 0.3), length * 0.008 + 0.5, 0.55],
  ] as const) {
    stroke(context, color, width, () => {
      for (let turn = 0; turn < turns * share; turn++) {
        const x = between(random, -1, 1) * half;
        const slant = (random() < 0.7 ? 1 : -1) * fat * between(random, 0.25, 0.9);
        const bow = fat * between(random, 0.1, 0.4);
        context.moveTo(x - slant, -fat * 1.05);
        context.bezierCurveTo(
          x - slant + bow,
          -fat * 0.4,
          x + slant + bow,
          fat * 0.4,
          x + slant,
          fat * 1.05,
        );
      }
    });
  }
  // The ends are twisted: long threads run together there.
  stroke(context, toneColor(tone, -20, 0.3), 1, () => {
    for (const end of [-1, 1]) {
      for (let thread = 0; thread < 7; thread++) {
        context.moveTo(end * half, 0);
        context.lineTo(end * half * 0.62, ((thread - 3) / 3) * fat * 0.8);
      }
    }
  });
  context.restore();
  stroke(context, toneColor(tone, 6, 0.24), 0.9, () => {
    for (let thread = 0; thread < 16; thread++) {
      const part = between(random, -1, 1);
      const sign = random() < 0.5 ? -1 : 1;
      const from = { x: part * half, y: sign * at(part) * 0.9 };
      const to = away(from, sign * between(random, 0.4, 2.7), length * between(random, 0.06, 0.2));
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
}

/** Paints what stands out of a cocoon, under its silk: bent legs, or dull wings at one side. */
function paintPrey(context: Context, random: Random, half: number, fat: number, prey: Prey): void {
  switch (prey) {
    case "hidden":
      return;
    case "legs": {
      const dark = hsl(24, 16, 10);
      for (let leg = 0; leg < 5; leg++) {
        const sign = leg % 2 === 0 ? 1 : -1;
        const from = { x: between(random, -0.5, 0.5) * half, y: sign * fat * 0.7 };
        const knee = away(from, sign * between(random, 0.9, 2.1), fat * between(random, 0.7, 1.1));
        const foot = away(knee, sign * between(random, -0.4, 1), fat * between(random, 0.5, 0.9));
        stroke(context, dark, fat * 0.13, () => {
          context.moveTo(from.x, from.y);
          context.lineTo(knee.x, knee.y);
        });
        stroke(context, dark, fat * 0.08, () => {
          context.moveTo(knee.x, knee.y);
          context.lineTo(foot.x, foot.y);
        });
      }
      return;
    }
    case "wings":
    case "scales": {
      const scales = prey === "scales";
      for (const [turn, long] of [
        [0.5, 1.15],
        [0.95, 0.85],
      ] as const) {
        const root = { x: -half * 0.25, y: fat * 0.4 };
        const tip = away(root, turn, half * long);
        const wide = half * (scales ? 0.52 : 0.3);
        const upper = away(away(root, turn, half * long * 0.6), turn - Math.PI / 2, wide);
        const lower = away(away(root, turn, half * long * 0.7), turn + Math.PI / 2, wide);
        const wing = () => {
          context.moveTo(root.x, root.y);
          context.quadraticCurveTo(upper.x, upper.y, tip.x, tip.y);
          context.quadraticCurveTo(lower.x, lower.y, root.x, root.y);
        };
        fill(
          context,
          glow(
            context,
            root,
            0,
            half * long,
            scales
              ? [hsl(20, 22, 14), hsl(22, 26, 24), hsl(30, 20, 30)]
              : [hsl(190, 8, 30, 0.7), hsl(190, 10, 44, 0.42), hsl(190, 10, 50, 0.46)],
          ),
          wing,
        );
        stroke(context, hsl(24, 16, 10, 0.55), Math.max(half * 0.012, 0.8), () => {
          for (const side of [upper, tip, lower]) {
            const end = { x: (side.x * 2 + tip.x) / 3, y: (side.y * 2 + tip.y) / 3 };
            context.moveTo(root.x, root.y);
            context.quadraticCurveTo((root.x + side.x) / 2, (root.y + side.y) / 2, end.x, end.y);
          }
        });
      }
    }
  }
}

/** Puts a cocoon on a sheet, turned by `angle`, with the light from the top left. */
export function putCocoon(
  sheet: Sheet,
  random: Random,
  at: Point,
  length: number,
  look: CocoonLook,
): void {
  drawTurned(sheet, random, at, look.angle, length * 0.85, (context, own) => {
    paintCocoon(context, own, length, look);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// The layers near the camera
// ---------------------------------------------------------------------------------------------------------------

/** How the rock near the camera looks: its color, how far it comes in (and its bends), and what hangs on it. */
export type NearRock = {
  tile: number;
  tone: Tone;
  inset: number;
  bend: number;
  /** The size of the lumps along its edge. */
  lumps: [number, number];
  light: number;
  soft?: number;
  /** Paints what is on the rock: `edge` gives the place of its edge at a height of the tile. */
  more?: (sheet: Sheet, random: Random, edge: (y: number, right: boolean) => Point) => void;
};

/**
 * The near layer: the rock at the two edges of the picture, made of lumps with volume, dark and a little out of focus,
 * with its shade on the ground far below. The middle stays free.
 */
export function paintNearRock(random: Random, look: NearRock): Painting {
  const { tile, tone, inset, bend } = look;
  const sheet = createSheet(512, 1024, tile);
  const { context } = sheet;
  const phases = { left: random() * FULL, right: random() * FULL };
  const edge = (y: number, right: boolean): Point => {
    const turn = (FULL * y) / tile;
    const phase = right ? phases.right : phases.left;
    const far =
      inset + bend * (0.62 * Math.sin(3 * turn + phase) + 0.38 * Math.sin(7 * turn + 2 * phase));
    return { x: right ? WIDTH - far : far, y };
  };
  for (const right of [false, true]) {
    const line = Array.from({ length: 81 }, (_, step) => edge((step / 80) * tile, right));
    const outside = right ? WIDTH + 40 : -40;
    fill(context, toneColor(tone, -5), () => {
      traceLine(context, [{ x: outside, y: 0 }, ...line, { x: outside, y: tile }], 0, true);
    });
    const count = Math.round(tile / 62);
    for (let index = 0; index < count; index++) {
      const y = ((index + between(random, -0.4, 0.4)) / count) * tile;
      const size = between(random, ...look.lumps);
      const at = edge(y, right);
      const into = (right ? 1 : -1) * between(random, -0.1, 1.1) * size;
      const center = { x: at.x + into, y: ((y % tile) + tile) % tile };
      drawTurned(sheet, random, center, 0, size * 1.4, (inner, own) => {
        const shape = blob(own, ORIGIN, size, 0.18, 7, between(own, 0.6, 0.95), own() * FULL);
        paintLump(
          inner,
          shape,
          size,
          { ...tone, lightness: tone.lightness + between(own, -2, 2) },
          look.light,
        );
      });
    }
  }
  look.more?.(sheet, random, edge);
  context.globalCompositeOperation = "destination-over";
  drawMoved(sheet, shadeOf(sheet, shade(1), 256, 3.4), { x: 24, y: 34 }, 0.5);
  context.globalCompositeOperation = "source-over";
  return { canvas: soften(sheet, look.soft ?? 1.3), tile };
}

/** Large dark shapes far out of focus at the two edges, for the nearest layer. */
export function darkShapes(count: number, tone: Tone, alpha: number) {
  return (sheet: Sheet, random: Random): void => {
    const { context, tile } = sheet;
    fill(context, toneColor(tone, 0, alpha), () => {
      for (let index = 0; index < count; index++) {
        const right = index % 2 === 1;
        const inset = between(random, -60, 30);
        const at = { x: right ? WIDTH - inset : inset, y: ((index + random()) * tile) / count };
        const size = between(random, 60, 120);
        const shape = blob(random, at, size, 0.25, 7, between(random, 0.6, 0.9), random() * FULL);
        for (const shift of wrapShifts(at.y, size * 1.3, tile)) traceBlob(context, shape, shift);
      }
    });
  };
}

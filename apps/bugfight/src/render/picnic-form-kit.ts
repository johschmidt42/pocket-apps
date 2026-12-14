import { waveAt } from "./forest-form-shapes.ts";
import {
  createSheet,
  fill,
  FULL,
  glow,
  soften,
  stroke,
  traceBlob,
  traceLeaf,
  traceLine,
  traceOval,
  WIDTH,
  type Sheet,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  leaf,
  pick,
  toneColor,
  wrapShifts,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import type { Band } from "./picnic-shapes.ts";
import { planksIn } from "./picnic-form-shapes.ts";
import type { TrailLook } from "./workers.ts";

/**
 * The tools that the forms of the picnic share (`picnic-forms.ts`): woven cloth with folds, boards of wood, giant
 * plates and cutlery, round fruit, drops of juice, crumbs and the shade of the leaves of a tree. The insects are small,
 * so the things of the people are giant. All is seen from above, with the light from the top left. The floors, the pools
 * of light and the layers near the camera come from `forest-kit.ts`.
 * Nothing is pink (the enemy shots) and nothing is golden (the pollen).
 */

export type Context = CanvasRenderingContext2D;
type Random = () => number;

/** The speed of the floor of each form, and of all things that lie on it, in field units per second. */
export const PICNIC_FORM_SPEED = 28;

/** How the ants of the picnic walk: out of their hole with nothing, and back with crumbs. */
export const CRUMB_ANTS: TrailLook = {
  ends: "turn",
  gap: 8,
  speed: 15,
  size: 1.5,
  opacity: 1,
  spacing: { least: 18, most: 46 },
  carriers: 0.5,
  load: "grain",
  carried: "back",
  walker: "ant",
  gait: null,
};

/** The middle of a thing that a painter draws in its own units. */
const ORIGIN: Point = { x: 0, y: 0 };

/** A rectangle of the floor. */
export type Area = { left: number; top: number; wide: number; high: number };

/** Draws a thing with its middle at `at`, turned by `angle`: its painter works in the units of the thing. */
export function at(context: Context, center: Point, angle: number, draw: () => void): void {
  context.save();
  context.translate(center.x, center.y);
  context.rotate(angle);
  draw();
  context.restore();
}

/** Clips all that `draw` paints to the outline that `trace` adds to the path. */
export function within(context: Context, trace: () => void, draw: () => void): void {
  context.save();
  context.beginPath();
  trace();
  context.clip();
  draw();
  context.restore();
}

/**
 * The soft shade of a large thing on the floor: some ovals of the same faint color, each a little smaller. No blur: a
 * blurred canvas for each thing is slow. `by` is how far the shade falls to the bottom right: more for a higher thing.
 */
export function roundShade(context: Context, radius: number, by: number, alpha: number): void {
  const steps = 6;
  for (let step = 0; step < steps; step++) {
    fill(context, hsl(230, 30, 3, alpha / steps), () => {
      const size = radius + by * (1.1 - (1.5 * step) / steps);
      traceOval(context, { x: by * 0.7, y: by }, size, size, 0, 0);
    });
  }
}

/** The soft shade of a thing with any outline: the same outline some times, each a little wider. */
export function outlineShade(context: Context, points: Point[], by: number, alpha: number): void {
  const steps = 5;
  for (let step = 0; step < steps; step++) {
    const color = hsl(230, 30, 3, alpha / steps);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.lineJoin = "round";
    context.lineWidth = Math.max(by * 1.5 * (1 - step / steps), 0.5);
    context.beginPath();
    traceLine(
      context,
      points.map((point) => ({ x: point.x + by * 0.7, y: point.y + by })),
      0,
      true,
    );
    context.fill();
    context.stroke();
  }
}

/** The stripes of a cloth and its colors. `period` is the distance after which the pattern repeats. */
export type ClothLook = { base: Tone; bands: Band[]; period: number; crossed: boolean };

/** Paints the colors of a woven cloth over an area: its base, its stripes, and the stripes across it. */
export function paintStripes(context: Context, area: Area, look: ClothLook): void {
  const { left, top, wide, high } = area;
  context.fillStyle = toneColor(look.base, 0);
  context.fillRect(left, top, wide, high);
  for (const band of look.bands) {
    context.fillStyle = toneColor(band.tone, 0, band.alpha);
    for (let x = band.offset; x < wide; x += look.period) {
      context.fillRect(left + x, top, Math.min(band.width, wide - x), high);
    }
    if (!look.crossed) continue;
    for (let y = band.offset; y < high; y += look.period) {
      context.fillRect(left, top + y, wide, Math.min(band.width, high - y));
    }
  }
}

/**
 * Paints the weave of a cloth over an area: the single threads along it and across it, `step` apart, some lighter and
 * some darker, with short thick places as in linen. Seen from near, a cloth is made of threads.
 */
export function paintWeave(
  context: Context,
  random: Random,
  area: Area,
  step: number,
  strength: number,
): void {
  const { left, top, wide, high } = area;
  const looks = [
    hsl(225, 30, 6, 0.28 * strength),
    hsl(225, 30, 6, 0.14 * strength),
    hsl(40, 12, 84, 0.07 * strength),
    hsl(40, 12, 84, 0.15 * strength),
  ];
  const lines: { along: boolean; place: number }[][] = looks.map(() => []);
  for (let x = 0; x < wide; x += step) {
    lines[Math.floor(random() * looks.length)]?.push({ along: true, place: left + x });
  }
  for (let y = 0; y < high; y += step) {
    lines[Math.floor(random() * looks.length)]?.push({ along: false, place: top + y });
  }
  looks.forEach((color, index) => {
    stroke(context, color, step * 0.5, () => {
      for (const { along, place } of lines[index] ?? []) {
        context.moveTo(along ? place : left, along ? top : place);
        context.lineTo(along ? place : left + wide, along ? top + high : place);
      }
    });
    // The thick places of the threads.
    fill(context, color, () => {
      for (let slub = 0; slub < (wide * high) / 5200; slub++) {
        const along = random() < 0.5;
        const long = between(random, 3, 9) * step * 0.6;
        const place = {
          x: left + Math.round((random() * wide) / step) * step,
          y: top + Math.round((random() * high) / step) * step,
        };
        traceOval(context, place, along ? step * 0.4 : long, along ? long : step * 0.4, 0, 0);
      }
    });
  });
}

/** A fold of a cloth: a line over it, how wide it is, and how strong its light and its shade are. */
export type Fold = { points: Point[]; wide: number; strength: number };

/**
 * Lays the folds over the cloth on a floor: each fold is a soft ridge with light at its top left and shade at its
 * bottom right. The blur is on a small sheet: one time for all folds.
 */
export function paintFolds(sheet: Sheet, folds: Fold[]): void {
  const soft = createSheet(256, 512, sheet.tile);
  const line = ({ points }: Fold, by: number) => {
    const ys = points.map(({ y }) => y);
    const middle = (Math.min(...ys) + Math.max(...ys)) / 2;
    const reach = (Math.max(...ys) - Math.min(...ys)) / 2 + 120;
    for (const shift of wrapShifts(middle, reach, sheet.tile)) {
      traceLine(
        soft.context,
        points.map((point) => ({ x: point.x + by, y: point.y + by * 1.2 })),
        shift,
      );
    }
  };
  for (const fold of folds) {
    for (const part of [1, 0.55]) {
      stroke(soft.context, hsl(230, 40, 4, 0.5 * fold.strength), fold.wide * part, () => {
        line(fold, fold.wide * 0.5);
      });
      stroke(soft.context, hsl(220, 14, 92, 0.42 * fold.strength), fold.wide * part, () => {
        line(fold, -fold.wide * 0.35);
      });
    }
  }
  sheet.context.globalCompositeOperation = "overlay";
  sheet.context.drawImage(soften(soft, 2.2), 0, 0, WIDTH, sheet.tile);
  sheet.context.globalCompositeOperation = "source-over";
}

/** How the boards of a table look. */
export type BoardLook = {
  /** The colors of the boards. */
  tones: Tone[];
  /** The number of boards next to each other. */
  count: number;
  /** "across": the boards lie across the field. "along": they run along the flight. */
  way: "across" | "along";
  /** How strongly the grain shows, from 0 to 1. */
  grain: number;
};

/**
 * Paints a table of boards over the whole floor: each board has its own color, long wavy lines of grain, some knots,
 * a dark gap to its neighbor and a light edge. It fits at the seam of the tile.
 */
export function paintBoards(sheet: Sheet, random: Random, look: BoardLook): void {
  const { context, tile } = sheet;
  const across = look.way === "across";
  const long = across ? WIDTH : tile;
  const planks = planksIn(random, across ? tile : WIDTH, look.count);
  /** A place in the units of the boards (along the grain, across it) as a place on the floor. */
  const place = (along: number, side: number): Point =>
    across ? { x: along, y: side } : { x: side, y: along };
  const box = (from: number, to: number) => {
    if (across) context.fillRect(0, from, WIDTH, to - from);
    else context.fillRect(from, 0, to - from, tile);
  };
  for (const { from, to, own } of planks) {
    const tone = pick(random, look.tones, { hue: 24, saturation: 20, lightness: 20 });
    const wide = to - from;
    context.fillStyle = toneColor(tone, (own - 0.5) * 5);
    box(from, to);
    const knots = Array.from({ length: random() < 0.75 ? 2 : 1 }, () => ({
      along: random() * long,
      side: from + wide * between(random, 0.25, 0.75),
      size: between(random, 9, 19),
    }));
    const lines = Math.round(wide / 7);
    within(
      context,
      () => {
        if (across) context.rect(0, from, WIDTH, wide);
        else context.rect(from, 0, wide, tile);
      },
      () => {
        for (let line = 0; line < lines; line++) {
          const side = from + (wide * (line + random())) / lines;
          const waves = [
            { turns: 1 + Math.floor(random() * 2), reach: between(random, 3, 9), phase: own * 9 },
            { turns: 3, reach: between(random, 1, 4), phase: random() * FULL },
          ];
          const points = Array.from({ length: 73 }, (_, step) => {
            const along = (long * step) / 72;
            // The grain flows around the knots.
            const push = knots.reduce((sum, knot) => {
              const off = side - knot.side;
              const near = Math.exp(-(((along - knot.along) / (knot.size * 5)) ** 2));
              return sum + Math.sign(off) * near * knot.size * 1.5 * Math.exp(-Math.abs(off) / 34);
            }, 0);
            return place(along, side + waveAt(along, long, waves) + push);
          });
          const dark = random() < 0.62;
          const alpha = between(random, 0.12, 0.42) * look.grain;
          stroke(
            context,
            toneColor(tone, dark ? -8 : 7, alpha),
            between(random, 0.8, dark ? 3.2 : 2),
            () => {
              traceLine(context, points, 0);
            },
          );
        }
        for (const knot of knots) {
          const middle = place(knot.along, knot.side);
          for (const part of [1, 0.74, 0.5, 0.24]) {
            fill(context, toneColor(tone, part === 1 ? -5 : -5 - 7 * (1 - part), 0.6), () => {
              const size = knot.size * part;
              for (const shift of wrapShifts(middle.y, 30, tile)) {
                traceOval(
                  context,
                  middle,
                  across ? size * 1.5 : size,
                  across ? size : size * 1.5,
                  0,
                  shift,
                );
              }
            });
          }
        }
      },
    );
    // The round edge of the board: light at its first side, dark at its other one, and the gap.
    context.fillStyle = toneColor(tone, 12, 0.3);
    box(from + 3, from + 5.5);
    context.fillStyle = toneColor(tone, -10, 0.45);
    box(to - 8, to - 3);
    context.fillStyle = toneColor({ ...tone, lightness: 4 }, 0, 0.95);
    box(to - 3.5, to + 1);
  }
}

/** A giant plate: its color, and the ring that is painted on its rim. */
export type PlateLook = { tone: Tone; ring: Tone };

/**
 * Paints a giant plate from above: a wide shade on the cloth, a broad rim with a painted ring, the step down to the
 * flat middle (dark at the top left, where the rim throws its shade, light at the bottom right) and a soft shine.
 */
export function paintGiantPlate(context: Context, radius: number, look: PlateLook): void {
  const { tone, ring } = look;
  roundShade(context, radius, radius * 0.13, 0.75);
  const disc = (size: number) => () => {
    traceOval(context, ORIGIN, size, size, 0, 0);
  };
  fill(context, toneColor(tone, -16), disc(radius));
  fill(
    context,
    glow(context, { x: -radius * 0.45, y: -radius * 0.5 }, 0, radius * 1.75, [
      toneColor(tone, 9),
      toneColor(tone, 1),
      toneColor(tone, -8),
    ]),
    disc(radius * 0.985),
  );
  stroke(context, toneColor(ring, 0, 0.75), radius * 0.028, disc(radius * 0.92));
  stroke(context, toneColor(ring, 0, 0.6), radius * 0.01, disc(radius * 0.87));
  // The step down to the flat middle.
  const well = radius * 0.7;
  fill(
    context,
    glow(context, { x: well * 0.3, y: well * 0.34 }, 0, well * 1.5, [
      toneColor(tone, 3),
      toneColor(tone, -2),
      toneColor(tone, -15),
    ]),
    disc(well),
  );
  fill(
    context,
    glow(context, { x: -well * 0.2, y: -well * 0.2 }, 0, well * 1.5, [
      toneColor(tone, 2),
      toneColor(tone, -3),
      toneColor(tone, -8),
    ]),
    disc(well * 0.93),
  );
  stroke(context, toneColor(tone, 13, 0.55), radius * 0.012, () => {
    context.arc(0, 0, well * 1.01, 0.1, Math.PI * 0.45);
    context.moveTo(Math.cos(3.4) * radius * 0.97, Math.sin(3.4) * radius * 0.97);
    context.arc(0, 0, radius * 0.97, 3.4, 4.6);
  });
}

/** The gray of steel: dull, as the knife of the free picnic. */
const STEEL: Tone = { hue: 214, saturation: 9, lightness: 46 };

/** Fills an outline along x with steel: dark at its edges, light along its ridge. `half` is half of its width. */
function fillSteel(context: Context, half: number, trace: () => void): void {
  const across = context.createLinearGradient(0, -half, 0, half);
  for (const [part, lift] of [
    [0, 4],
    [0.2, 18],
    [0.42, 4],
    [0.7, -10],
    [0.9, -2],
    [1, -18],
  ] as const) {
    across.addColorStop(part, toneColor(STEEL, lift));
  }
  fill(context, across, trace);
}

/** The outline of a handle along x from -`back` to 0: narrow at the neck, wide and round at its end. */
function handleOutline(back: number, half: number): Point[] {
  const top = Array.from({ length: 13 }, (_, step) => {
    const part = step / 12;
    const wide = half * (0.34 + 0.66 * part ** 0.8) * Math.min(1, Math.sqrt((1 - part) * 9 + 0.02));
    return { x: -back * part, y: -wide };
  });
  return [...top, ...top.map(({ x, y }) => ({ x, y: -y })).reverse()];
}

/** A piece of cutlery for giants. */
export type Cutlery = "fork" | "knife" | "spoon";

/** The half length of a piece of cutlery: it reaches from -`CUTLERY_REACH` to `CUTLERY_REACH` along x. */
export const CUTLERY_REACH = 235;

/** The outline of the head of a piece of cutlery, along x from its neck at 0. */
function headOutline(kind: Cutlery): Point[] {
  const side = (points: [number, number][]): Point[] => [
    ...points.map(([x, y]) => ({ x, y: -y })),
    ...points.toReversed().map(([x, y]) => ({ x, y })),
  ];
  switch (kind) {
    case "knife":
      return [
        ...[
          { x: -4, y: -8 },
          { x: 30, y: -13 },
          { x: 170, y: -14 },
          { x: 206, y: -10 },
          { x: 226, y: 0 },
          { x: 222, y: 10 },
        ],
        ...[
          { x: 190, y: 17 },
          { x: 40, y: 18 },
          { x: 14, y: 9 },
          { x: -4, y: 8 },
        ],
      ];
    case "fork":
      return side([
        [-4, 8],
        [40, 7],
        [66, 16],
        [84, 31],
        [108, 35],
      ]);
    case "spoon":
      return side([
        [-4, 8],
        [46, 8],
        [72, 22],
        [104, 42],
        [142, 50],
        [180, 42],
        [204, 22],
        [211, 0],
      ]);
  }
}

/**
 * Paints a piece of cutlery along x, with its head at the right: the shade on the cloth, a handle of steel with a thin
 * groove, and the head: a blade, four tines, or the bowl of a spoon.
 */
export function paintCutlery(context: Context, kind: Cutlery): void {
  const back = 232;
  const handle = handleOutline(back, 17);
  const head = headOutline(kind);
  const tines = [-29, -10, 10, 29];
  const trace = (points: Point[]) => () => {
    traceBlob(context, points, 0);
  };
  for (const points of [handle, head]) outlineShade(context, points, 7, 0.6);
  if (kind === "fork") {
    stroke(context, hsl(230, 30, 3, 0.4), 13, () => {
      for (const across of tines) {
        context.moveTo(104, across + 8);
        context.lineTo(214, across + 8);
      }
    });
    for (const [wide, lift, by] of [
      [11, -12, 0],
      [8, 2, -0.8],
      [2.6, 22, -2.2],
    ] as const) {
      stroke(context, toneColor(STEEL, lift), wide, () => {
        for (const across of tines) {
          context.moveTo(100, across + by);
          context.lineTo(214, across * 0.94 + by);
        }
      });
    }
  }
  fillSteel(context, 18, trace(handle));
  fillSteel(context, kind === "knife" ? 16 : 46, trace(head));
  stroke(context, toneColor(STEEL, -18, 0.5), 2, () => {
    traceLine(
      context,
      [
        { x: -back * 0.94, y: 0 },
        { x: -back * 0.35, y: 0 },
      ],
      0,
    );
  });
  if (kind === "knife") {
    stroke(context, toneColor(STEEL, 26, 0.5), 2, () => {
      context.moveTo(26, 13);
      context.lineTo(188, 13);
    });
  }
  if (kind === "spoon") {
    const bowl = { x: 141, y: 0 };
    fill(
      context,
      glow(context, { x: 158, y: 16 }, 0, 78, [
        toneColor(STEEL, 20),
        toneColor(STEEL, -2),
        toneColor(STEEL, -22),
      ]),
      () => {
        traceOval(context, bowl, 60, 41, 0, 0);
      },
    );
  }
}

/** How a round fruit shines: `gloss` is the strength of its spot of light, `bloom` that of its dusty skin. */
export type BallLook = { gloss: number; bloom?: number };

/**
 * Paints something round and small: a cherry, a grape, a berry. It is lit at its top left and dark at its bottom right,
 * with a little light from the cloth at its lower edge, and a spot of light.
 */
export function paintBall(
  context: Context,
  center: Point,
  radius: number,
  tone: Tone,
  look: BallLook,
): void {
  const disc = (by: number, size: number) => () => {
    traceOval(context, { x: center.x + by * 0.7, y: center.y + by }, size, size, 0, 0);
  };
  fill(context, hsl(230, 30, 3, 0.2), disc(radius * 0.26, radius * 1.08));
  fill(context, hsl(230, 30, 3, 0.3), disc(radius * 0.18, radius));
  fill(
    context,
    glow(
      context,
      { x: center.x - radius * 0.36, y: center.y - radius * 0.42 },
      0,
      radius * 1.62,
      [13, 4, -2, -9, -13].map((lift) => toneColor(tone, Math.max(lift, 3 - tone.lightness))),
    ),
    disc(0, radius),
  );
  if (look.bloom !== undefined) {
    fill(
      context,
      glow(context, { x: center.x - radius * 0.2, y: center.y - radius * 0.24 }, 0, radius, [
        hsl(222, 18, 72, look.bloom),
        hsl(222, 18, 72, look.bloom * 0.5),
        hsl(222, 18, 72, 0),
      ]),
      disc(0, radius * 0.96),
    );
  }
  stroke(context, toneColor(tone, 12, 0.3), radius * 0.1, () => {
    context.arc(center.x, center.y, radius * 0.88, 0.15, Math.PI * 0.55);
  });
  fill(context, hsl(220, 22, 88, look.gloss), () => {
    const spot = { x: center.x - radius * 0.4, y: center.y - radius * 0.44 };
    traceOval(context, spot, radius * 0.2, radius * 0.12, -0.75, 0);
  });
}

/**
 * Paints a drop of something wet: juice, jam or water. It is clear at its bottom right, where the light goes through
 * it, dark under its top left edge, and it has a sharp spot of light.
 */
export function paintDrop(
  context: Context,
  random: Random,
  center: Point,
  size: number,
  tone: Tone,
  alpha: number,
): void {
  const shape = blob(random, center, size, 0.14, 9, between(random, 0.78, 1), random() * FULL);
  const trace = (by: number) => () => {
    traceBlob(
      context,
      shape.map(({ x, y }) => ({ x: x + by * 0.7, y: y + by })),
      0,
    );
  };
  fill(context, hsl(230, 30, 3, 0.3), trace(size * 0.14));
  fill(
    context,
    glow(context, { x: center.x + size * 0.4, y: center.y + size * 0.45 }, 0, size * 1.7, [
      toneColor(tone, 13, alpha),
      toneColor(tone, 1, alpha),
      toneColor(tone, -9, alpha),
    ]),
    trace(0),
  );
  fill(context, hsl(220, 20, 90, 0.5), () => {
    const spot = { x: center.x - size * 0.4, y: center.y - size * 0.42 };
    traceOval(context, spot, size * 0.2, size * 0.1, -0.8, 0);
  });
}

/**
 * Paints a flat puddle around (0, 0): a thin dark film with an uneven edge, a light rim where it ends, and the sky in
 * it as some soft streaks.
 */
export function paintPuddle(context: Context, random: Random, size: number, tone: Tone): void {
  const shape = blob(random, ORIGIN, size, 0.2, 12, between(random, 0.6, 0.85), random() * FULL);
  const trace = (scale: number, by: number) => () => {
    traceBlob(
      context,
      shape.map(({ x, y }) => ({ x: x * scale + by, y: y * scale + by * 1.3 })),
      0,
    );
  };
  fill(context, toneColor(tone, -10, 0.55), trace(1, 0));
  fill(context, toneColor(tone, -4, 0.4), trace(0.9, size * 0.02));
  within(context, trace(1, 0), () => {
    stroke(context, hsl(220, 16, 82, 0.2), size * 0.035, trace(0.985, -size * 0.012));
    for (let streak = 0; streak < 3; streak++) {
      const place = { x: size * between(random, -0.4, 0.2), y: size * between(random, -0.35, 0.2) };
      fill(context, hsl(220, 16, 84, 0.13), () => {
        traceOval(context, place, size * between(random, 0.18, 0.34), size * 0.05, -0.5, 0);
      });
    }
  });
}

/** Crumbs of one color: their places, their sizes. */
export type Crumbs = { places: Point[]; sizes: [number, number]; tone: Tone };

/** Paints crumbs: small uneven lumps, each with its shade and a light top. The places are in the tile. */
export function paintCrumbs(sheet: Sheet, random: Random, { places, sizes, tone }: Crumbs): void {
  const { context, tile } = sheet;
  for (const place of places) {
    const size = sizes[0] + (sizes[1] - sizes[0]) * random() ** 2.2;
    const shape = blob(random, ORIGIN, size, 0.3, 6, between(random, 0.6, 1), random() * FULL);
    const lift = between(random, -6, 5);
    for (const shift of wrapShifts(place.y, size * 2, tile)) {
      const part = (scale: number, by: number) => () => {
        traceBlob(
          context,
          shape.map(({ x, y }) => ({
            x: place.x + x * scale + by * size * 0.8,
            y: place.y + y * scale + by * size,
          })),
          shift,
        );
      };
      fill(context, hsl(230, 30, 3, 0.4), part(1.06, 0.28));
      fill(context, toneColor(tone, lift - 7), part(1, 0));
      fill(context, toneColor(tone, lift + 2), part(0.74, -0.14));
      fill(context, toneColor(tone, lift + 9, 0.7), part(0.36, -0.3));
    }
  }
}

/** `count` places that fall around `center`, most of them near it. `reach` is the largest distance. */
export function fallenAround(
  random: Random,
  center: Point,
  count: number,
  near: number,
  reach: number,
): Point[] {
  return Array.from({ length: count }, () =>
    away(center, random() * FULL, near + (reach - near) * random() ** 1.8),
  );
}

/** A twig of a tree over the picnic: where its shade falls, where it points to, and how large it is. */
export type ShadeTwig = { at: Point; angle: number; length: number };

/**
 * Lays the shade of the twigs of a tree over a layer: soft leaves along each twig. The tree is high over the picnic, so
 * the shade has soft edges. Where two leaves lie over each other, the shade is not darker: `strength` is the shade of
 * all. With `onlyThings`, it falls only on what is painted.
 */
export function paintLeafShade(
  sheet: Sheet,
  random: Random,
  twigs: ShadeTwig[],
  tone: Tone,
  strength: number,
  onlyThings: boolean,
): void {
  const shade = createSheet(512, 1024, sheet.tile);
  const color = toneColor(tone, 0);
  for (const twig of twigs) {
    const leaves = Math.round(twig.length / 34);
    const shapes = Array.from({ length: leaves }, (_, index) => {
      const part = (index + 0.5) / leaves;
      const side = index % 2 === 0 ? 1 : -1;
      const base = away(twig.at, twig.angle + 0.16 * Math.sin(part * 4), twig.length * part);
      const long = between(random, 84, 150) * (1.1 - 0.45 * part);
      const angle = twig.angle + side * between(random, 0.5, 1.25);
      return leaf(base, angle, long, long * between(random, 0.42, 0.56), side * long * 0.1);
    });
    for (const shift of wrapShifts(twig.at.y, twig.length + 180, sheet.tile)) {
      fill(shade.context, color, () => {
        for (const shape of shapes) traceLeaf(shade.context, shape, shift);
      });
      stroke(shade.context, color, 7, () => {
        traceLine(shade.context, [twig.at, away(twig.at, twig.angle, twig.length)], shift);
      });
    }
  }
  sheet.context.globalCompositeOperation = onlyThings ? "source-atop" : "multiply";
  sheet.context.globalAlpha = strength;
  sheet.context.drawImage(soften(shade, 2.2), 0, 0, WIDTH, sheet.tile);
  sheet.context.globalAlpha = 1;
  sheet.context.globalCompositeOperation = "source-over";
}

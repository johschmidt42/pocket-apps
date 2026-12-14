import {
  fillEach,
  ORIGIN,
  ovalOutline,
  paintShade,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import {
  fill,
  FULL,
  glow,
  stroke,
  traceBlob,
  traceLine,
  traceOval,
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
import { at, paintBall, within } from "./picnic-form-kit.ts";
import { ringPiece } from "./picnic-form-shapes.ts";

/**
 * The things of the pantry (`cellar-pantry-painter.ts`), seen from above, each around its own middle: sacks, wheels of
 * cheese, jars of pickles and strings of onions. All colors are dull: no food is golden or pink.
 */

const JUTE: Tone = { hue: 33, saturation: 24, lightness: 41 };
const FLOUR: Tone = { hue: 36, saturation: 12, lightness: 74 };
const WOOD: Tone = { hue: 27, saturation: 32, lightness: 34 };

/** The outline of a full sack that stands, from above: soft corners and deep folds at its rim. */
function sackRing(random: Random, radius: number, folds: number, deep: number): Point[] {
  const phase = random() * FULL;
  return Array.from({ length: folds * 6 }, (_, step) => {
    const angle = (step / (folds * 6)) * FULL;
    const square = (Math.abs(Math.cos(angle)) ** 3 + Math.abs(Math.sin(angle)) ** 3) ** -0.333;
    const wave = 1 + deep * Math.sin(folds * angle + phase) + deep * 0.6 * Math.sin(3 * angle);
    return away(ORIGIN, angle, radius * (0.5 + 0.5 * square) * wave);
  });
}

/** The weave of jute in a shape: fine threads in two directions. */
function paintJute(context: Context, radius: number, trace: () => void): void {
  within(context, trace, () => {
    for (const [color, by] of [
      [toneColor(JUTE, -18, 0.28), 0],
      [toneColor(JUTE, 16, 0.2), 2.4],
    ] as const) {
      stroke(context, color, 1.3, () => {
        for (let line = -radius * 1.2; line < radius * 1.2; line += 5.2) {
          context.moveTo(line + by, -radius * 1.3);
          context.lineTo(line + by, radius * 1.3);
          context.moveTo(-radius * 1.3, line + by);
          context.lineTo(radius * 1.3, line + by);
        }
      });
    }
  });
}

/** What is in an open sack. */
export type SackFill = "flour" | "beans" | "grain";

/** An open sack from above: its rolled rim of jute, and flour, beans or grain in it, with a wooden scoop. */
export function paintOpenSack(
  context: Context,
  random: Random,
  radius: number,
  what: SackFill,
): void {
  const ring = sackRing(random, radius, 11, 0.03);
  const scaled =
    (part: number, by = 0) =>
    () => {
      traceBlob(
        context,
        ring.map(({ x, y }) => ({ x: x * part + by * 0.8, y: y * part + by })),
        0,
      );
    };
  paintShade(context, ring, radius * 0.24, 0.85);
  fill(
    context,
    glow(context, { x: -radius * 0.5, y: -radius * 0.6 }, 0, radius * 2, [
      toneColor(JUTE, 13),
      toneColor(JUTE, 0),
      toneColor(JUTE, -15),
    ]),
    scaled(1),
  );
  // The folds of the rolled rim.
  for (let fold = 0; fold < 22; fold++) {
    const turn = (fold / 22) * FULL + between(random, -0.1, 0.1);
    stroke(context, toneColor(JUTE, fold % 2 === 0 ? -17 : 13, 0.5), radius * 0.03, () => {
      const [from, to] = [away(ORIGIN, turn, radius * 0.8), away(ORIGIN, turn + 0.09, radius)];
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    });
  }
  paintJute(context, radius, scaled(1));
  stroke(context, toneColor(JUTE, 20, 0.6), radius * 0.03, () => {
    context.arc(0, 0, radius * 0.94, 3.3, 4.8);
  });
  fill(context, shade(0.75), scaled(0.79));
  const inside = scaled(0.77, radius * 0.02);
  fill(context, what === "flour" ? toneColor(FLOUR, -6) : hsl(26, 26, 18), inside);
  within(context, inside, () => {
    if (what === "flour") {
      for (const [x, y, size, lift] of [
        [-0.1, -0.12, 0.8, 9],
        [0.3, 0.3, 0.44, -9],
        [-0.32, 0.22, 0.36, 7],
        [0.22, -0.3, 0.34, 8],
      ] as const) {
        const place = { x: x * radius, y: y * radius };
        const colors = [toneColor(FLOUR, lift, 0.8), toneColor(FLOUR, lift, 0)];
        fill(context, glow(context, place, 0, size * radius, colors), () => {
          traceOval(context, place, size * radius, size * radius, 0, 0);
        });
      }
    } else paintSeeds(context, random, radius * 0.78, what);
    // The rim throws its shade on what is in the sack.
    stroke(context, shade(0.4), radius * 0.2, scaled(0.8, -radius * 0.05));
    stroke(context, shade(0.3), radius * 0.09, scaled(0.8, -radius * 0.03));
  });
  at(context, { x: radius * 0.16, y: radius * 0.06 }, -0.72, () => {
    paintScoop(context, radius * 1.15, what === "flour" ? FLOUR : undefined);
  });
}

/** Beans (dark and speckled) or grain in a sack: rows of small ovals with a light side. */
function paintSeeds(context: Context, random: Random, radius: number, what: SackFill): void {
  const size = what === "beans" ? 10 : 6.5;
  const tone: Tone =
    what === "beans"
      ? { hue: 12, saturation: 34, lightness: 27 }
      : { hue: 33, saturation: 34, lightness: 45 };
  const seeds = Array.from({ length: Math.round((radius / size) ** 2 * 3.4) }, () => ({
    place: away(ORIGIN, random() * FULL, radius * Math.sqrt(random())),
    turn: random() * 3,
  }));
  const parts = 4;
  for (let part = 0; part < parts; part++) {
    const some = seeds.filter((_, index) => index % parts === part);
    const lift = -9 + part * 5;
    for (const [color, by, scale] of [
      [shade(0.5), size * 0.25, 1.08],
      [toneColor(tone, lift), 0, 1],
      [toneColor(tone, lift + 13, 0.8), -size * 0.2, 0.45],
    ] as const) {
      fillEach(context, color, some, ({ place, turn }) => {
        const center = { x: place.x + by, y: place.y + by };
        traceOval(context, center, size * scale, size * 0.58 * scale, turn, 0);
      });
    }
  }
}

/** A wooden scoop along x, its bowl at the left, full of flour if `what` is its color. */
function paintScoop(context: Context, long: number, what?: Tone): void {
  const bowl = { x: -long * 0.22, y: 0 };
  const shapes = (grow: number, by: number) => () => {
    traceOval(context, { x: bowl.x + by, y: by }, long * 0.23 * grow, long * 0.17 * grow, 0, 0);
  };
  stroke(context, shade(0.35), long * 0.1, () => {
    context.moveTo(8, 12);
    context.lineTo(long * 0.5, 12);
  });
  fill(context, shade(0.35), shapes(1.03, 9));
  stroke(context, toneColor(WOOD, -5), long * 0.09, () => {
    context.moveTo(-long * 0.04, 0);
    context.lineTo(long * 0.5, 0);
  });
  stroke(context, toneColor(WOOD, 13), long * 0.035, () => {
    context.moveTo(0, -long * 0.018);
    context.lineTo(long * 0.49, -long * 0.018);
  });
  fill(context, toneColor(WOOD, 7), shapes(1, 0));
  fill(context, toneColor(WOOD, -14), shapes(0.84, 0));
  if (what !== undefined) fill(context, toneColor(what, 4), shapes(0.72, 2));
}

/** A closed sack that stands, from above: the cloth runs in folds to its neck in the middle, which a string ties. */
export function paintTiedSack(context: Context, random: Random, radius: number): void {
  const ring = sackRing(random, radius, 9, 0.035);
  const body = () => {
    traceBlob(context, ring, 0);
  };
  paintShade(context, ring, radius * 0.26, 0.85);
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.7, [
      toneColor(JUTE, 10),
      toneColor(JUTE, -1),
      toneColor(JUTE, -17),
    ]),
    body,
  );
  for (let fold = 0; fold < 26; fold++) {
    const turn = (fold / 26) * FULL + between(random, -0.08, 0.08);
    const far = between(random, 0.45, 0.86);
    const [from, to] = [away(ORIGIN, turn, radius * 0.16), away(ORIGIN, turn + 0.1, radius * far)];
    stroke(context, toneColor(JUTE, fold % 2 === 0 ? -19 : 14, 0.42), radius * 0.035, () => {
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    });
  }
  paintJute(context, radius, body);
  // The neck: a tuft of cloth that opens over the string.
  const tuft = Array.from({ length: 26 }, (_, index) =>
    away(ORIGIN, (index / 26) * FULL, radius * (index % 2 === 0 ? 0.36 : 0.26)),
  );
  fill(context, shade(0.4), () => {
    traceBlob(
      context,
      tuft.map(({ x, y }) => ({ x: x + radius * 0.07, y: y + radius * 0.1 })),
      0,
    );
  });
  fill(
    context,
    glow(context, { x: -radius * 0.1, y: -radius * 0.12 }, 0, radius * 0.42, [
      toneColor(JUTE, -18),
      toneColor(JUTE, 12),
      toneColor(JUTE, 0),
    ]),
    () => {
      traceBlob(context, tuft, 0);
    },
  );
  stroke(context, hsl(8, 34, 30), radius * 0.04, () => {
    traceOval(context, ORIGIN, radius * 0.19, radius * 0.19, 0, 0);
    context.moveTo(radius * 0.18, 0);
    context.quadraticCurveTo(radius * 0.4, radius * 0.1, radius * 0.5, radius * 0.4);
  });
}

/** A wheel of cheese from above: its rind with the marks of the cloth. `cut` (in turns) is the piece that is gone. */
export function paintCheeseWheel(
  context: Context,
  random: Random,
  radius: number,
  rind: Tone,
  cut: number,
): void {
  const paste: Tone = { hue: 37, saturation: 34, lightness: 55 };
  const outline = ringPiece(0, radius, cut * FULL, FULL, 44);
  if (cut > 0) {
    // A round board shows where the piece is gone.
    paintShade(context, ovalOutline(radius * 1.13), radius * 0.12, 0.7);
    fill(
      context,
      glow(context, { x: -radius * 0.4, y: -radius * 0.5 }, 0, radius * 2, [
        toneColor(WOOD, 9),
        toneColor(WOOD, -8),
      ]),
      () => {
        traceOval(context, ORIGIN, radius * 1.13, radius * 1.13, 0, 0);
      },
    );
    stroke(context, toneColor(WOOD, -14, 0.5), 2.5, () => {
      for (let ring = 1; ring < 7; ring++) {
        traceOval(context, { x: 4, y: -6 }, ring * radius * 0.16, ring * radius * 0.155, 0, 0);
      }
    });
  }
  const body = (by: number) => () => {
    traceLine(
      context,
      outline.map(({ x, y }) => ({ x: x + by * 0.6, y: y + by })),
      0,
      true,
    );
  };
  if (cut > 0) fill(context, shade(0.5), body(radius * 0.12));
  else paintShade(context, ovalOutline(radius), radius * 0.2, 0.8);
  fill(context, toneColor(paste, -14), body(radius * 0.05));
  fill(
    context,
    glow(context, { x: -radius * 0.45, y: -radius * 0.5 }, 0, radius * 1.9, [
      toneColor(rind, 13),
      toneColor(rind, 1),
      toneColor(rind, -13),
    ]),
    body(0),
  );
  within(context, body(0), () => {
    for (let spot = 0; spot < 40; spot++) {
      const place = away(ORIGIN, random() * FULL, radius * Math.sqrt(random()));
      const size = radius * between(random, 0.02, 0.1);
      fill(context, toneColor(rind, spot % 2 === 0 ? 9 : -9, 0.22), () => {
        traceBlob(context, blob(random, place, size, 0.4, 8), 0);
      });
    }
    stroke(context, toneColor(rind, -14, 0.5), radius * 0.02, () => {
      traceOval(context, ORIGIN, radius * 0.86, radius * 0.86, 0, 0);
    });
    stroke(context, toneColor(rind, 18, 0.5), radius * 0.03, () => {
      traceOval(context, ORIGIN, radius * 0.95, radius * 0.95, 0, 0);
    });
    // The stamp of the dairy in its middle: a ring of short marks.
    stroke(context, toneColor(rind, -15, 0.55), radius * 0.028, () => {
      for (let mark = 0; mark < 18; mark++) {
        const turn = (mark / 18) * FULL;
        const [from, to] = [away(ORIGIN, turn, radius * 0.4), away(ORIGIN, turn, radius * 0.5)];
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
    });
  });
  if (cut === 0) return;
  // The two cut faces: a pale edge with holes.
  for (const turn of [0, cut * FULL]) {
    stroke(context, toneColor(paste, 5), radius * 0.05, () => {
      const tip = away(ORIGIN, turn, radius * 0.97);
      context.moveTo(0, 0);
      context.lineTo(tip.x, tip.y);
    });
  }
}

/** The pickles in a jar: gherkins, or small onions with red peppers. */
export type Pickles = "gherkins" | "beets" | "onions";

/** A large jar of pickles from above: the rim of thick glass, the cloudy water, and what floats in it. */
export function paintPickleJar(
  context: Context,
  random: Random,
  radius: number,
  what: Pickles,
): void {
  const water: Record<Pickles, Tone> = {
    gherkins: { hue: 78, saturation: 28, lightness: 23 },
    beets: { hue: 350, saturation: 42, lightness: 15 },
    onions: { hue: 46, saturation: 20, lightness: 33 },
  };
  const tone = water[what];
  const disc = (part: number) => () => {
    traceOval(context, ORIGIN, radius * part, radius * part, 0, 0);
  };
  paintShade(context, ovalOutline(radius), radius * 0.34, 0.85);
  fill(context, hsl(196, 16, 42), disc(1));
  fill(context, hsl(200, 18, 22), disc(0.95));
  fill(
    context,
    glow(context, { x: radius * 0.4, y: radius * 0.45 }, 0, radius * 1.5, [
      toneColor(tone, 12),
      toneColor(tone, 0),
      toneColor(tone, -9),
    ]),
    disc(0.87),
  );
  within(context, disc(0.87), () => {
    if (what === "gherkins") {
      for (let one = 0; one < 11; one++) {
        const place = away(ORIGIN, one * 2.4, radius * 0.22 * Math.sqrt(one));
        paintGherkin(context, random, place, radius * between(random, 0.32, 0.42), one * 1.9);
      }
      return;
    }
    const ball: Tone =
      what === "beets"
        ? { hue: 348, saturation: 38, lightness: 22 }
        : { hue: 48, saturation: 18, lightness: 58 };
    for (let one = 0; one < 17; one++) {
      const place = away(ORIGIN, one * 2.4, radius * 0.2 * Math.sqrt(one));
      const red = what === "onions" && one % 6 === 3;
      const own: Tone = red ? { hue: 8, saturation: 50, lightness: 30 } : ball;
      paintBall(context, place, radius * between(random, 0.12, 0.17), own, { gloss: 0.3 });
    }
  });
  // The water stands over them: a thin film with the light of the lamp at its edge.
  fill(context, toneColor(tone, 4, 0.25), disc(0.87));
  stroke(context, shade(0.4), radius * 0.1, () => {
    context.arc(0, 0, radius * 0.83, 3, 5);
  });
  stroke(context, hsl(190, 20, 72, 0.55), radius * 0.035, disc(0.975));
  stroke(context, hsl(190, 24, 92, 0.75), radius * 0.05, () => {
    context.arc(0, 0, radius * 0.95, 3.4, 4.5);
  });
  stroke(context, hsl(190, 24, 88, 0.4), radius * 0.035, () => {
    context.arc(0, 0, radius * 0.72, 3.5, 4.2);
  });
}

/** One gherkin along the direction `turn`: green, with light warts and a light side. */
function paintGherkin(
  context: Context,
  random: Random,
  center: Point,
  long: number,
  turn: number,
): void {
  const tone: Tone = { hue: 84, saturation: 34, lightness: 28 };
  at(context, center, turn, () => {
    const body = (part: number, by: number) => () => {
      context.moveTo(-long * 0.62 * part, by);
      context.quadraticCurveTo(0, long * 0.2 + by, long * 0.62 * part, by);
    };
    for (const [color, width, by] of [
      [shade(0.4), 0.52, 5],
      [toneColor(tone, -8), 0.5, 0],
      [toneColor(tone, 2), 0.38, -1.5],
      [toneColor(tone, 11, 0.7), 0.14, -4.5],
    ] as const) {
      stroke(context, color, long * width, body(1 - width * 0.4, by));
    }
    fill(context, toneColor(tone, 15, 0.7), () => {
      for (let wart = 0; wart < 12; wart++) {
        const x = between(random, -0.5, 0.5) * long;
        traceOval(context, { x, y: long * between(random, -0.08, 0.2) }, 2, 1.7, 0, 0);
      }
    });
  });
}

/** A string of onions on the floor, along x: round onions with their dry skins, by turns at both sides of a braid. */
export function paintOnions(context: Context, random: Random, long: number): void {
  const count = Math.round(long / 46);
  const skins: Tone[] = [
    { hue: 25, saturation: 42, lightness: 37 },
    { hue: 19, saturation: 38, lightness: 32 },
    { hue: 346, saturation: 26, lightness: 29 },
  ];
  stroke(context, hsl(38, 22, 46), 15, () => {
    context.moveTo(-long / 2 - 70, 12);
    context.quadraticCurveTo(-long / 2 - 30, -12, -long / 2, 0);
    context.lineTo(long / 2, 0);
  });
  stroke(context, hsl(32, 22, 26, 0.8), 2, () => {
    for (let x = -long / 2 - 60; x < long / 2; x += 11) {
      context.moveTo(x, -7);
      context.lineTo(x + 9, 7);
    }
  });
  for (let index = 0; index < count; index++) {
    const side = index % 2 === 0 ? 1 : -1;
    const center = {
      x: -long / 2 + ((index + 0.5) * long) / count,
      y: side * between(random, 26, 36),
    };
    const radius = between(random, 36, 46);
    const tone = skins[index % 7 === 4 ? 2 : index % 2] ?? {
      hue: 24,
      saturation: 40,
      lightness: 34,
    };
    const turn = (-side * Math.PI) / 2 + between(random, -0.4, 0.4);
    paintBall(context, center, radius, tone, { gloss: 0.3 });
    within(
      context,
      () => {
        traceOval(context, center, radius, radius, 0, 0);
      },
      () => {
        // The lines of the skin run from the neck to the root.
        const [neck, root] = [away(center, turn, radius), away(center, turn + Math.PI, radius)];
        stroke(context, toneColor(tone, -13, 0.6), 1.6, () => {
          for (let line = -3; line <= 3; line++) {
            const bow = away(center, turn + Math.PI / 2, line * radius * 0.52);
            context.moveTo(neck.x, neck.y);
            context.quadraticCurveTo(bow.x, bow.y, root.x, root.y);
          }
        });
        fill(context, toneColor(tone, 22, 0.35), () => {
          const spot = away(center, -2.3, radius * 0.45);
          traceBlob(context, blob(random, spot, radius * 0.3, 0.3, 8), 0);
        });
      },
    );
  }
}

/** Spilled grain: many small seeds that thin out around a place. The places are in the tile. */
export function paintGrainSpill(
  sheet: Sheet,
  random: Random,
  center: Point,
  look: { count: number; reach: number; flat: number; angle: number },
): void {
  const tone: Tone = { hue: 33, saturation: 34, lightness: 49 };
  const seeds = Array.from({ length: look.count }, () => {
    const far = look.reach * random() ** 1.7;
    const turn = random() * FULL;
    const [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far * look.flat];
    return {
      x: center.x + x * Math.cos(look.angle) - y * Math.sin(look.angle),
      y: center.y + x * Math.sin(look.angle) + y * Math.cos(look.angle),
      turn: random() * 3,
      lift: random(),
    };
  });
  for (const shift of wrapShifts(center.y, look.reach, sheet.tile)) {
    for (const [color, by, part, light] of [
      [shade(0.5), 2, 1.1, 0],
      [toneColor(tone, -9), 0, 1, 0],
      [toneColor(tone, 2), 0, 1, 0.5],
      [toneColor(tone, 15, 0.8), -1.4, 0.4, 0],
    ] as const) {
      fillEach(
        sheet.context,
        color,
        seeds.filter(({ lift }) => lift >= light),
        ({ x, y, turn }) => {
          traceOval(sheet.context, { x: x + by, y: y + by }, 6.6 * part, 3.6 * part, turn, shift);
        },
      );
    }
  }
}

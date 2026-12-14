import { paintWood } from "./forest-kit.ts";
import { branch } from "./forest-form-shapes.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import {
  at,
  outlineShade,
  paintBall,
  paintCutlery,
  paintGiantPlate,
  paintStripes,
  paintWeave,
  within,
  type ClothLook,
  type Context,
} from "./picnic-form-kit.ts";
import { lobedRing, ringPiece } from "./picnic-form-shapes.ts";
import { traceRounded } from "./picnic-things.ts";

/**
 * The painters of the giant things on the blankets of the picnic, from above: a pretzel, butter biscuits, a slice of
 * bread, cheese on a board, a cup of tea, folded napkins. Each painter draws in the units of its thing: its middle is at
 * (0, 0). All colors are dull. Nothing is pink and nothing is golden.
 */

type Random = () => number;

const ORIGIN: Point = { x: 0, y: 0 };
const PRETZEL: Tone = { hue: 20, saturation: 48, lightness: 27 };
const BISCUIT: Tone = { hue: 30, saturation: 36, lightness: 44 };
const CRUST: Tone = { hue: 24, saturation: 40, lightness: 27 };
const BREAD: Tone = { hue: 30, saturation: 28, lightness: 48 };
const CHEESE: Tone = { hue: 40, saturation: 36, lightness: 52 };
const BOARD: Tone = { hue: 26, saturation: 26, lightness: 30 };
const TEA: Tone = { hue: 18, saturation: 52, lightness: 18 };

/** The four corners of a box with its middle at (0, 0). */
export function boxOf(wide: number, high: number): Point[] {
  return [
    { x: -wide / 2, y: -high / 2 },
    { x: wide / 2, y: -high / 2 },
    { x: wide / 2, y: high / 2 },
    { x: -wide / 2, y: high / 2 },
  ];
}

/** Places in a row along an edge from `from` to `to`, with round teeth: the edge of a butter biscuit. */
function toothedEdge(from: Point, to: Point, teeth: number, deep: number): Point[] {
  const turn = Math.atan2(to.y - from.y, to.x - from.x);
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  return Array.from({ length: teeth * 4 }, (_, step) => {
    const part = step / (teeth * 4);
    const out = deep * Math.abs(Math.sin(part * teeth * Math.PI));
    return away(away(from, turn, long * part), turn - Math.PI / 2, out);
  });
}

/** Paints a butter biscuit: a box with round teeth around it, rows of holes, and a brown edge from the oven. */
export function paintBiscuit(
  context: Context,
  random: Random,
  wide: number,
  bitten: boolean,
): void {
  const corners = boxOf(wide, wide * 0.72);
  const outline = corners.flatMap((corner, index) =>
    toothedEdge(corner, corners[(index + 1) % 4] ?? corner, index % 2 === 0 ? 11 : 8, wide * 0.035),
  );
  const bite = { x: wide * 0.44, y: -wide * 0.24 };
  const bites = [
    { ...bite, size: 0.19 },
    { x: bite.x - wide * 0.17, y: bite.y - wide * 0.06, size: 0.12 },
    { x: bite.x + wide * 0.02, y: bite.y + wide * 0.18, size: 0.13 },
  ];
  /** The outline with the bite: a corner of the biscuit is gone. */
  const eaten = bitten
    ? outline.map((point) => {
        const cut = bites.find(
          ({ x, y, size }) => Math.hypot(point.x - x, point.y - y) < wide * size,
        );
        if (cut === undefined) return point;
        // The edge goes around the bite at the side of the middle of the biscuit.
        const turn = Math.atan2(point.y - cut.y, point.x - cut.x);
        const inward = Math.atan2(-cut.y, -cut.x);
        const side = Math.sign(Math.sin(turn - inward)) || 1;
        return away(cut, inward + side * 0.9, wide * cut.size);
      })
    : outline;
  outlineShade(context, eaten, wide * 0.05, 0.75);
  const trace = (by: number) => () => {
    traceLine(
      context,
      eaten.map(({ x, y }) => ({ x: x + by, y: y + by })),
      0,
      true,
    );
  };
  fill(context, toneColor(BISCUIT, -17), trace(wide * 0.012));
  fill(
    context,
    glow(context, { x: -wide * 0.2, y: -wide * 0.2 }, 0, wide * 0.85, [
      toneColor(BISCUIT, 8),
      toneColor(BISCUIT, 2),
      toneColor(BISCUIT, -10),
    ]),
    trace(0),
  );
  within(context, trace(0), () => {
    fill(context, toneColor(BISCUIT, -9, 0.3), () => {
      for (let spot = 0; spot < 60; spot++) {
        const place = {
          x: between(random, -0.5, 0.5) * wide,
          y: between(random, -0.36, 0.36) * wide,
        };
        traceOval(context, place, between(random, 1.5, 5), between(random, 1, 3), random() * 3, 0);
      }
    });
    stroke(context, toneColor(BISCUIT, -12, 0.45), wide * 0.014, () => {
      traceRounded(context, boxOf(wide * 0.86, wide * 0.58), wide * 0.04);
    });
    for (const [tone, by] of [
      [toneColor(BISCUIT, 14, 0.6), 1.6],
      [toneColor(BISCUIT, -26), 0],
    ] as const) {
      fill(context, tone, () => {
        for (let row = -2; row <= 2; row++) {
          for (let column = -3; column <= 3; column++) {
            const place = { x: column * wide * 0.118 + by, y: row * wide * 0.11 + by };
            traceOval(context, place, wide * 0.014, wide * 0.014, 0, 0);
          }
        }
      });
    }
  });
}

/** Paints a large soft pretzel: a round rope of dough with a thick belly, its two arms over it, and coarse salt. */
export function paintPretzel(context: Context, random: Random, size: number): void {
  const scaled = (points: [number, number][]) =>
    points.map(([x, y]) => ({ x: x * size, y: y * size }));
  const half: [number, number][] = [
    [0.12, -0.36],
    [0.55, -0.76],
    [0.98, -0.42],
    [0.94, 0.3],
    [0.5, 0.72],
  ];
  const mirror = half.map(([x, y]): [number, number] => [-x, y]).reverse();
  const loop = branch(random, scaled([...half, [0, 0.82], ...mirror]), size * 0.2, size * 0.2, 0.1);
  const last = loop.widths.length - 1;
  // The belly of the pretzel at its lower side is thicker than its arms.
  const belly = {
    ...loop,
    widths: loop.widths.map(
      (wide, index) => wide * (1 + 0.75 * Math.sin((Math.PI * index) / last) ** 3),
    ),
  };
  const arm = (side: number) =>
    branch(
      random,
      scaled([
        [0.12 * side, -0.36],
        [-0.1 * side, -0.16],
        [0.1 * side, 0.04],
        [0.3 * side, 0.34],
        [0.5 * side, 0.64],
      ]),
      size * 0.2,
      size * 0.13,
      0.1,
    );
  paintWood(context, random, belly, PRETZEL, 0);
  // The belly opens in the oven: a pale cut with torn edges.
  const cut = blob(random, { x: size * 0.02, y: size * 0.84 }, size * 0.34, 0.12, 12, 0.17);
  fill(context, toneColor(PRETZEL, -9), () => {
    traceBlob(
      context,
      cut.map(({ x, y }) => ({ x: x * 1.05, y: y - size * 0.012 })),
      0,
    );
  });
  fill(context, toneColor(BREAD, 4), () => {
    traceBlob(context, cut, 0);
  });
  for (const side of [1, -1]) paintWood(context, random, arm(side), PRETZEL, 0);
  for (let grain = 0; grain < 46; grain++) {
    const step = Math.floor(random() * belly.points.length);
    const middle = belly.points[step] ?? ORIGIN;
    const place = away(middle, random() * FULL, (belly.widths[step] ?? 10) * 0.28 * random());
    if (Math.abs(place.x) < size * 0.4 && place.y > size * 0.7) continue;
    const box = boxOf(between(random, 5, 9), between(random, 5, 8));
    at(context, place, random() * 3, () => {
      fill(context, hsl(20, 40, 8, 0.5), () => {
        traceLine(
          context,
          box.map(({ x, y }) => ({ x: x + 1.5, y: y + 2 })),
          0,
          true,
        );
      });
      fill(context, hsl(214, 10, between(random, 60, 72), 0.9), () => {
        traceLine(context, box, 0, true);
      });
    });
  }
}

/** Paints a slice of bread from a loaf: the dark crust, the pale crumb with its holes, and a bite with `bitten`. */
export function paintBread(context: Context, size: number, bitten: boolean): void {
  const shape = [
    ...[
      { x: -0.92, y: 0.6 },
      { x: -0.95, y: 0.05 },
      { x: -1.06, y: -0.25 },
      { x: -0.8, y: -0.62 },
      { x: -0.2, y: -0.72 },
    ],
    ...[
      { x: 0.3, y: -0.71 },
      { x: 0.84, y: -0.6 },
      { x: 1.05, y: -0.22 },
      { x: 0.95, y: 0.08 },
      { x: 0.93, y: 0.6 },
      { x: 0.3, y: 0.66 },
      { x: -0.3, y: 0.66 },
    ],
  ].map(({ x, y }) => ({ x: x * size, y: y * size }));
  const trace = (scale: number) => () => {
    traceBlob(
      context,
      shape.map(({ x, y }) => ({ x: x * scale, y: y * scale })),
      0,
    );
  };
  outlineShade(
    context,
    shape.map(({ x, y }) => ({ x: x * 0.93, y: y * 0.93 })),
    size * 0.09,
    0.8,
  );
  fill(context, toneColor(CRUST, -5), trace(1));
  fill(context, toneColor(CRUST, 8), trace(0.965));
  fill(
    context,
    glow(context, { x: -size * 0.3, y: -size * 0.3 }, 0, size * 1.5, [
      toneColor(BREAD, 5),
      toneColor(BREAD, 0),
      toneColor(BREAD, -9),
    ]),
    trace(0.9),
  );
  for (const [tone, by] of [
    [toneColor(BREAD, 12, 0.45), 1.6],
    [toneColor(BREAD, -15, 0.65), 0],
  ] as const) {
    const own = [0.1, 0.7, 0.3, 0.9, 0.5, 0.2, 0.8];
    fill(context, tone, () => {
      for (let hole = 0; hole < 74; hole++) {
        const turn = hole * 2.4;
        const far = size * 0.74 * Math.sqrt(hole / 74);
        const grow = 1.4 + 5 * (own[hole % 7] ?? 0.5) ** 2;
        const place = { x: Math.cos(turn) * far * 1.1 + by, y: Math.sin(turn) * far * 0.74 + by };
        traceOval(context, place, grow, grow * 0.7, turn, 0);
      }
    });
  }
  if (!bitten) return;
  // The bite cuts through the slice: the cloth shows there.
  context.globalCompositeOperation = "destination-out";
  fill(context, hsl(0, 0, 0), () => {
    for (const [x, y, part] of [
      [0.92, -0.66, 0.34],
      [0.6, -0.78, 0.24],
      [1.06, -0.32, 0.25],
    ] as const) {
      traceOval(context, { x: x * size, y: y * size }, part * size, part * size, 0, 0);
    }
  });
  context.globalCompositeOperation = "source-over";
}

/** Paints a wedge of cheese with its holes on a round board of wood, with a small knife beside it. */
export function paintCheeseBoard(context: Context, random: Random, radius: number): void {
  const disc = (size: number) => () => {
    traceOval(context, ORIGIN, size, size, 0, 0);
  };
  const ring = lobedRing(radius, 2, 0, 48);
  outlineShade(context, ring, radius * 0.1, 0.85);
  fill(context, toneColor(BOARD, -12), disc(radius));
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.7, [
      toneColor(BOARD, 9),
      toneColor(BOARD, 1),
      toneColor(BOARD, -8),
    ]),
    disc(radius * 0.97),
  );
  within(context, disc(radius * 0.97), () => {
    for (let line = 0; line < 46; line++) {
      const y = between(random, -1, 1) * radius;
      const bend = between(random, -9, 9);
      stroke(
        context,
        toneColor(BOARD, random() < 0.6 ? -8 : 7, between(random, 0.15, 0.45)),
        between(random, 0.8, 3),
        () => {
          context.moveTo(-radius, y);
          context.bezierCurveTo(-radius * 0.3, y + bend, radius * 0.3, y - bend, radius, y + bend);
        },
      );
    }
  });
  stroke(context, toneColor(BOARD, -13, 0.6), radius * 0.02, disc(radius * 0.88));
  at(context, { x: -radius * 0.42, y: radius * 0.2 }, -0.55, () => {
    const wedge = ringPiece(0, radius * 1.02, -0.3, 0.3, 10);
    outlineShade(context, wedge, radius * 0.09, 0.8);
    fill(context, toneColor(CHEESE, -20), () => {
      traceLine(
        context,
        wedge.map(({ x, y }) => ({ x: x + 5, y: y + 8 })),
        0,
        true,
      );
    });
    const face = () => {
      traceLine(context, wedge, 0, true);
    };
    fill(
      context,
      glow(context, { x: radius * 0.3, y: -radius * 0.2 }, 0, radius, [
        toneColor(CHEESE, 4),
        toneColor(CHEESE, -2),
        toneColor(CHEESE, -10),
      ]),
      face,
    );
    within(context, face, () => {
      for (const [far, turn, size] of [
        [0.46, 0.05, 0.06],
        [0.66, -0.16, 0.09],
        [0.72, 0.17, 0.065],
        [0.88, 0.02, 0.075],
        [0.94, -0.22, 0.05],
        [0.3, -0.06, 0.035],
      ] as const) {
        const middle = away(ORIGIN, turn, far * radius);
        const hole = size * radius;
        fill(context, toneColor(CHEESE, -17), () => {
          traceOval(context, middle, hole, hole * 0.9, 0.3, 0);
        });
        fill(context, toneColor(CHEESE, -7), () => {
          const low = { x: middle.x + hole * 0.18, y: middle.y + hole * 0.22 };
          traceOval(context, low, hole * 0.78, hole * 0.66, 0.3, 0);
        });
      }
      stroke(context, toneColor(CHEESE, -14, 0.8), radius * 0.05, () => {
        context.arc(0, 0, radius * 1.02, -0.3, 0.3);
      });
    });
  });
  at(context, { x: radius * 0.5, y: radius * 0.36 }, 2.3, () => {
    context.scale(0.66, 0.66);
    paintCutlery(context, "knife");
  });
}

/** Paints a cup of tea on its saucer from above, with its handle and the light of the sky on the tea. */
export function paintTeacup(context: Context, radius: number, tone: Tone, ring: Tone): void {
  paintGiantPlate(context, radius * 1.75, { tone, ring });
  at(context, ORIGIN, 0.7, () => {
    const handle = () => {
      traceOval(context, { x: radius * 1.12, y: 0 }, radius * 0.36, radius * 0.24, 0, 0);
    };
    for (const [wide, lift] of [
      [radius * 0.19, -22],
      [radius * 0.14, -4],
      [radius * 0.05, 10],
    ] as const) {
      stroke(context, toneColor(tone, lift), wide, handle);
    }
  });
  const disc =
    (size: number, by = 0) =>
    () => {
      traceOval(context, { x: by, y: by * 1.3 }, size, size, 0, 0);
    };
  fill(context, hsl(230, 30, 3, 0.3), disc(radius * 1.08, radius * 0.14));
  fill(context, hsl(230, 30, 3, 0.3), disc(radius * 1.02, radius * 0.08));
  fill(
    context,
    glow(context, { x: -radius * 0.5, y: -radius * 0.5 }, 0, radius * 1.9, [
      toneColor(tone, 12),
      toneColor(tone, 2),
      toneColor(tone, -12),
    ]),
    disc(radius),
  );
  fill(context, toneColor(tone, -20), disc(radius * 0.92));
  // The tea: dark at the top left, where the wall of the cup throws its shade.
  fill(
    context,
    glow(context, { x: radius * 0.35, y: radius * 0.4 }, 0, radius * 1.5, [
      toneColor(TEA, 11),
      toneColor(TEA, 1),
      toneColor(TEA, -9),
    ]),
    disc(radius * 0.87),
  );
  stroke(context, hsl(28, 44, 44, 0.4), radius * 0.03, () => {
    context.arc(0, 0, radius * 0.83, 0.1, 1.6);
  });
  fill(context, hsl(212, 26, 78, 0.22), () => {
    const sky = { x: -radius * 0.24, y: -radius * 0.3 };
    traceOval(context, sky, radius * 0.42, radius * 0.22, -0.75, 0);
  });
}

/** Paints a napkin of cloth that is folded to a long box, with its stripes, its weave and a stitched hem. */
export function paintNapkin(
  context: Context,
  random: Random,
  wide: number,
  high: number,
  look: ClothLook,
): void {
  const wave = (points: Point[], by: number) =>
    points.map(({ x, y }) => ({
      x: x + by + 3 * Math.sin(y / 40),
      y: y + by + 3 * Math.sin(x / 37),
    }));
  const outline = (inset: number) => {
    const corners = boxOf(wide - inset * 2, high - inset * 2);
    return corners.flatMap((corner, index) => {
      const next = corners[(index + 1) % 4] ?? corner;
      return Array.from({ length: 8 }, (_, step) => ({
        x: corner.x + ((next.x - corner.x) * step) / 8,
        y: corner.y + ((next.y - corner.y) * step) / 8,
      }));
    });
  };
  const edge = outline(0);
  outlineShade(context, edge, 9, 0.75);
  // The layers of the folded cloth show at two edges.
  for (const by of [8, 4]) {
    fill(context, toneColor(look.base, -15 + by), () => {
      traceLine(context, wave(edge, by), 0, true);
    });
  }
  const top = () => {
    traceLine(context, wave(edge, 0), 0, true);
  };
  within(context, top, () => {
    const area = { left: -wide / 2 - 8, top: -high / 2 - 8, wide: wide + 16, high: high + 16 };
    paintStripes(context, area, look);
    paintWeave(context, random, area, 4.5, 0.9);
    fill(
      context,
      glow(context, { x: -wide * 0.3, y: -high * 0.3 }, 0, Math.max(wide, high) * 0.95, [
        hsl(214, 16, 92, 0.16),
        hsl(214, 16, 92, 0),
        hsl(230, 40, 5, 0.3),
      ]),
      () => {
        context.rect(area.left, area.top, area.wide, area.high);
      },
    );
  });
  stroke(context, toneColor(look.base, 16, 0.55), 2, () => {
    traceLine(context, wave(outline(11), 0), 0, true);
  });
}

/** Paints an olive with the hole of its stone. */
export function paintOlive(context: Context, random: Random, size: number): void {
  const tone: Tone =
    random() < 0.5
      ? { hue: 78, saturation: 26, lightness: 28 }
      : { hue: 270, saturation: 14, lightness: 17 };
  paintBall(context, ORIGIN, size, tone, { gloss: 0.6 });
  fill(context, toneColor(tone, -14), () => {
    traceOval(context, { x: size * 0.28, y: size * 0.16 }, size * 0.24, size * 0.2, 0.5, 0);
  });
}

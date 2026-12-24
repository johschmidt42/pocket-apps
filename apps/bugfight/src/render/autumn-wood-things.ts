import { autumnShade } from "./autumn-form-kit.ts";
import { crack, trunkEdge, yearRing } from "./forest-form-shapes.ts";
import { ORIGIN, type Context, type Random } from "./greenhouse-form-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The wood of the autumn garden, seen from above: long logs with their bark, short logs that stand on their cut end and show
 * their year rings, split pieces, chips, and the axe in its block. Each painter works around (0, 0), with the light from the
 * top left. The cut wood is a dull gray tan: nothing in cream white (the stones of Seven).
 */

/** The bark of a log: its color, how deep its furrows are (0 to 1), and "bands" for the pale bark of a birch. */
export type Bark = { tone: Tone; rough: number; bands: boolean };

const CUT: Tone = { hue: 32, saturation: 27, lightness: 36 };

/**
 * Paints a long log along x around (0, 0), as thick as `2 * half`: round wood with a dark foot at both sides, long furrows,
 * knots, and some moss. It must lie about across the picture: its light is at its upper side.
 */
export function paintLog(
  context: Context,
  random: Random,
  length: number,
  half: number,
  bark: Bark,
): void {
  const { tone, rough } = bark;
  const steps = 26;
  const phase = random() * FULL;
  const edge = (side: number, x: number) =>
    side *
    half *
    (1 + 0.07 * Math.sin(x * 0.0043 + phase + side * 0.7) + 0.03 * Math.sin(x * 0.021 + phase * 2));
  const outline = (grow: number, by: number): Point[] => {
    const line = (side: number) =>
      Array.from({ length: steps + 1 }, (_, step) => {
        const x = (step / steps - 0.5) * length;
        return { x, y: edge(side, x) * grow + by };
      });
    return [...line(-1), ...line(1).reverse()];
  };
  fill(context, autumnShade(0.5), () => {
    traceLine(context, outline(1.05, half * 0.16), 0, true);
  });
  const round = context.createLinearGradient(0, -half, 0, half);
  for (const [stop, lift] of [
    [0, -9],
    [0.12, 0],
    [0.3, 6],
    [0.5, 1],
    [0.74, -7],
    [0.92, -13],
    [1, -16],
  ] as const) {
    round.addColorStop(stop, toneColor(tone, lift));
  }
  fill(context, round, () => {
    traceLine(context, outline(1, 0), 0, true);
  });
  context.save();
  context.beginPath();
  traceLine(context, outline(1, 0), 0, true);
  context.clip();
  if (bark.bands) paintBirch(context, random, length, half, tone);
  else paintFurrows(context, random, length, half, tone, rough);
  paintKnots(context, random, length, half, tone);
  // The foot at the lower side is deep in the gap to the next log.
  const foot = context.createLinearGradient(0, half * 0.35, 0, half);
  foot.addColorStop(0, autumnShade(0));
  foot.addColorStop(1, autumnShade(0.62));
  context.fillStyle = foot;
  context.fillRect(-length / 2, half * 0.35, length, half * 0.7);
  context.restore();
}

/** Paints the cut end of a log at (0, 0), seen nearly from the side: a narrow oval of pale wood. `side`: -1 or 1. */
export function paintLogEnd(context: Context, half: number, side: number): void {
  for (const [wide, high, by, color] of [
    [17, 1.02, 7, autumnShade(0.6)],
    [15, 0.97, 0, hsl(26, 24, 15)],
    [12, 0.88, 0.5, hsl(32, 25, 31)],
    [7.5, 0.6, 0.8, hsl(30, 25, 25)],
    [6, 0.5, 0.8, hsl(32, 25, 32)],
    [2.6, 0.22, 1, hsl(30, 25, 24)],
  ] as const) {
    fill(context, color, () => {
      traceOval(context, { x: side * by, y: 0 }, wide, half * high, 0, 0);
    });
  }
}

/** Paints the holes that small beetles drilled into a log, with the fine sawdust that fell out of them. */
export function paintDrillHoles(
  context: Context,
  random: Random,
  count: number,
  reach: number,
): void {
  for (let hole = 0; hole < count; hole++) {
    const at = { x: between(random, -reach, reach), y: between(random, -reach * 0.3, reach * 0.3) };
    const size = between(random, 3, 7.5);
    fill(context, hsl(33, 27, 37, 0.5), () => {
      for (let grain = 0; grain < size * 7; grain++) {
        const down = random() ** 1.4 * size * 5;
        traceOval(
          context,
          {
            x: at.x + between(random, -0.5, 0.5) * (size + down * 0.6),
            y: at.y + size * 0.8 + down,
          },
          1.4,
          1.1,
          0,
          0,
        );
      }
    });
    for (const [grow, by, color] of [
      [1.35, 0.5, hsl(32, 24, 38, 0.7)],
      [1.1, 0, hsl(20, 30, 8)],
      [0.8, -0.6, hsl(16, 30, 4)],
    ] as const) {
      fill(context, color, () => {
        traceOval(context, { x: at.x + by, y: at.y + by }, size * grow, size * grow * 0.92, 0, 0);
      });
    }
  }
}

/** The furrows of a rough bark: long plates with dark gaps between them, each plate lit at its upper edge. */
function paintFurrows(
  context: Context,
  random: Random,
  length: number,
  half: number,
  tone: Tone,
  rough: number,
): void {
  type Furrow = { points: Point[]; wide: number };
  const furrows: Furrow[] = Array.from({ length: Math.round((length * half) / 620) }, () => {
    // Closer together at the two sides, where the bark turns away.
    const across = Math.sin(between(random, -1.45, 1.45));
    let place = { x: between(random, -length / 2, length / 2), y: across * half * 0.98 };
    const points = [place];
    const parts = Math.round(between(random, 3, 7));
    for (let part = 0; part < parts; part++) {
      place = {
        x: place.x + between(random, 16, 44),
        y: place.y + between(random, -7, 7) * (1 - 0.7 * across ** 2),
      };
      points.push(place);
    }
    return { points, wide: between(random, 1.5, 4.6) * (1 - 0.6 * across ** 2) };
  });
  for (let first = 0; first < furrows.length; first += 60) {
    const some = furrows.slice(first, first + 60);
    const wide = 1.4 + 3.2 * (first / Math.max(furrows.length, 1)) ** 1.5;
    stroke(context, toneColor(tone, -17, 0.35 + 0.4 * rough), wide, () => {
      for (const { points } of some) traceLine(context, points, 0);
    });
    stroke(context, toneColor(tone, 11, 0.2 + 0.2 * rough), 1.3, () => {
      for (const { points } of some)
        traceLine(
          context,
          points.map(({ x, y }) => ({ x: x + 1, y: y + wide * 0.62 + 0.6 })),
          0,
        );
    });
  }
}

/** The bark of a birch: a dull gray skin with dark cuts across it, and rough black patches. */
function paintBirch(
  context: Context,
  random: Random,
  length: number,
  half: number,
  tone: Tone,
): void {
  for (const [count, wide, alpha] of [
    [length / 13, 2.2, 0.5],
    [length / 40, 5, 0.6],
  ] as const) {
    stroke(context, hsl(24, 14, 13, alpha), wide, () => {
      for (let cut = 0; cut < count; cut++) {
        const x = between(random, -length / 2, length / 2);
        const from = Math.sin(between(random, -1.4, 1.4)) * half;
        const to = from + between(random, 8, half * 0.5);
        context.moveTo(x, from);
        context.quadraticCurveTo(x + 3, (from + to) / 2, x + between(random, -2, 2), to);
      }
    });
  }
  for (let patch = 0; patch < length / 210; patch++) {
    const at = {
      x: between(random, -length / 2, length / 2),
      y: between(random, -half * 0.6, half * 0.6),
    };
    fill(context, hsl(22, 14, 11, 0.7), () => {
      traceBlob(context, blob(random, at, between(random, 14, 34), 0.4, 11, 0.5), 0);
    });
  }
  // Thin strips of skin that peel off.
  for (let strip = 0; strip < length / 150; strip++) {
    const x = between(random, -length / 2, length / 2);
    const y = between(random, -half * 0.7, half * 0.4);
    for (const [color, by] of [
      [autumnShade(0.45), 3],
      [toneColor({ hue: 24, saturation: 26, lightness: 34 }, 0), 0],
    ] as const) {
      fill(context, color, () => {
        context.moveTo(x + by, y + by);
        context.quadraticCurveTo(x + 14 + by, y + 16 + by, x + 6 + by, y + 44 + by);
        context.quadraticCurveTo(x - 6 + by, y + 20 + by, x + by, y + by);
      });
    }
  }
  fill(context, toneColor(tone, 6, 0.1), () => {
    traceOval(context, { x: 0, y: -half * 0.35 }, length / 2, half * 0.3, 0, 0);
  });
}

/** The knots where branches grew: rings around a dark eye. */
function paintKnots(
  context: Context,
  random: Random,
  length: number,
  half: number,
  tone: Tone,
): void {
  for (let knot = 0; knot < length / 700; knot++) {
    const at = {
      x: between(random, -length * 0.46, length * 0.46),
      y: between(random, -half * 0.55, half * 0.45),
    };
    const size = half * between(random, 0.09, 0.2);
    for (const [grow, lift, alpha] of [
      [2, -7, 0.3],
      [1.4, 4, 0.35],
      [1, -8, 0.6],
      [0.45, -14, 0.8],
    ] as const) {
      fill(context, toneColor(tone, lift, alpha), () => {
        traceOval(context, at, size * grow * 1.7, size * grow * 0.8, 0.12, 0);
      });
    }
  }
}

/**
 * Paints a short log that stands on its cut end around (0, 0): the flat top with its year rings and cracks, and the rim of
 * bark around it. `sawn`: the straight marks of the saw show on it.
 */
export function paintLogTop(
  context: Context,
  random: Random,
  radius: number,
  bark: Tone,
  lift = 0,
): void {
  const turn = random() * FULL;
  const edge = (grow: number, by = 0): Point[] =>
    Array.from({ length: 48 }, (_, step) => {
      const angle = (step / 48) * FULL;
      const at = away(ORIGIN, angle, radius * grow * trunkEdge(angle + turn));
      return { x: at.x + by * 0.75, y: at.y + by };
    });
  for (const [by, alpha] of [
    [0.34, 0.24],
    [0.24, 0.32],
    [0.12, 0.4],
  ] as const) {
    fill(context, autumnShade(alpha), () => {
      traceBlob(context, edge(1.04, radius * by), 0);
    });
  }
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.7, [
      toneColor(bark, 7),
      toneColor(bark, 0),
      toneColor(bark, -13),
    ]),
    () => {
      traceBlob(context, edge(1), 0);
    },
  );
  // The plates of the bark around the edge: uneven gaps, short and soft.
  stroke(context, toneColor(bark, -10, 0.55), radius * 0.022, () => {
    for (let gap = 0; gap < 30; gap++) {
      const angle = random() * FULL;
      const from = away(ORIGIN, angle, radius * 0.9);
      const to = away(
        ORIGIN,
        angle + between(random, -0.05, 0.05),
        radius * between(random, 0.93, 0.98),
      );
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  const heart = away(ORIGIN, random() * FULL, radius * 0.13);
  const cut = { ...CUT, lightness: CUT.lightness + lift };
  fill(
    context,
    glow(context, heart, 0, radius * 0.98, [
      toneColor(cut, -9),
      toneColor(cut, -5),
      toneColor(cut, 0),
      toneColor(cut, 2),
    ]),
    () => {
      traceBlob(context, edge(0.89), 0);
    },
  );
  context.save();
  context.beginPath();
  traceBlob(context, edge(0.89), 0);
  context.clip();
  const rings = Math.round(radius / 7);
  for (let ring = 1; ring < rings; ring++) {
    const far = radius * 0.89 * (ring / rings) * between(random, 0.98, 1.02);
    stroke(
      context,
      toneColor(cut, -14, between(random, 0.28, 0.62)),
      between(random, 1, 2.2),
      () => {
        traceLine(context, yearRing(far, radius, heart, 34), 0, true);
      },
    );
  }
  stroke(context, toneColor(cut, 9, 0.13), 1.6, () => {
    for (let line = -radius; line < radius; line += radius * 0.075) {
      context.moveTo(-radius, line + between(random, -2, 2));
      context.quadraticCurveTo(0, line + radius * 0.12, radius, line);
    }
  });
  // The wood dries: one wide crack to the edge, and some fine ones.
  for (const [index, reach] of [0.86, 0.5, 0.34, 0.6, 0.28].entries()) {
    const angle = turn + index * 2.3 + between(random, -0.4, 0.4);
    const wide = radius * (index === 0 ? 0.075 : 0.022);
    const from = away(heart, angle, radius * (index === 0 ? 0.05 : between(random, 0.05, 0.3)));
    fill(context, hsl(20, 34, 9, index === 0 ? 0.85 : 0.6), () => {
      traceLine(context, crack(random, from, angle, radius * reach, wide), 0, true);
    });
  }
  fill(
    context,
    glow(context, { x: -radius * 0.45, y: -radius * 0.5 }, 0, radius * 1.7, [
      hsl(38, 40, 70, 0.13),
      hsl(30, 30, 40, 0),
      autumnShade(0.34),
    ]),
    () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    },
  );
  context.restore();
}

/** Paints a split piece of a log around (0, 0): a long wedge with its fibers, and bark at one side. */
export function paintSplit(
  context: Context,
  random: Random,
  length: number,
  wide: number,
  bark: Tone,
): void {
  const jag = () => between(random, -wide * 0.08, wide * 0.08);
  const face = [
    { x: -length / 2, y: -wide / 2 },
    { x: -length * 0.16, y: -wide / 2 + jag() },
    { x: length / 2, y: -wide / 2 + jag() },
    { x: length / 2 + jag(), y: wide * 0.34 },
    { x: 0, y: wide * 0.34 + jag() },
    { x: -length / 2, y: wide * 0.3 },
  ];
  const back = [
    { x: -length / 2, y: wide * 0.26 },
    { x: length / 2, y: wide * 0.3 },
    { x: length / 2 - 2, y: wide * 0.56 },
    { x: -length / 2 + 2, y: wide * 0.54 },
  ];
  fill(context, autumnShade(0.42), () => {
    traceLine(
      context,
      [...face.slice(0, 3), ...back.slice(2)].map(({ x, y }) => ({ x: x + 6, y: y + 9 })),
      0,
      true,
    );
  });
  fill(context, toneColor(bark, -3), () => {
    traceLine(context, back, 0, true);
  });
  const across = context.createLinearGradient(0, -wide / 2, 0, wide * 0.4);
  across.addColorStop(0, toneColor(CUT, 6));
  across.addColorStop(0.4, toneColor(CUT, 0));
  across.addColorStop(1, toneColor(CUT, -12));
  fill(context, across, () => {
    traceLine(context, face, 0, true);
  });
  for (const [lift, alpha] of [
    [-13, 0.5],
    [9, 0.35],
  ] as const) {
    stroke(context, toneColor(CUT, lift, alpha), 1.3, () => {
      for (let fiber = 0; fiber < 13; fiber++) {
        const y = between(random, -wide * 0.44, wide * 0.3);
        const x = between(random, -length * 0.48, length * 0.1);
        context.moveTo(x, y);
        context.quadraticCurveTo(
          x + length * 0.16,
          y + jag(),
          x + length * between(random, 0.2, 0.36),
          y + jag() * 0.5,
        );
      }
    });
  }
}

/** Paints the axe in its block around (0, 0): the head in the wood, and the long handle to the direction `angle`. */
export function paintAxe(context: Context, size: number, angle: number): void {
  context.save();
  context.rotate(angle);
  const handle: Tone = { hue: 28, saturation: 28, lightness: 31 };
  const iron: Tone = { hue: 40, saturation: 4, lightness: 24 };
  for (const [color, wide, by] of [
    [autumnShade(0.45), 0.15, 0.14],
    [toneColor(handle, -9), 0.13, 0],
    [toneColor(handle, 2), 0.09, -0.012],
    [toneColor(handle, 11, 0.7), 0.03, -0.03],
  ] as const) {
    stroke(context, color, size * wide, () => {
      context.moveTo(size * by, size * by);
      context.quadraticCurveTo(
        size * (0.9 + by),
        size * (0.09 + by),
        size * (1.8 + by),
        size * (-0.03 + by),
      );
    });
  }
  const head = [
    { x: -0.16, y: -0.12 },
    { x: 0.17, y: -0.13 },
    { x: 0.2, y: 0.14 },
    { x: 0.27, y: 0.56 },
    { x: 0.02, y: 0.66 },
    { x: -0.25, y: 0.55 },
    { x: -0.17, y: 0.14 },
  ].map(({ x, y }) => ({ x: x * size, y: y * size }));
  fill(context, autumnShade(0.5), () => {
    traceLine(
      context,
      head.map(({ x, y }) => ({ x: x + size * 0.07, y: y + size * 0.06 })),
      0,
      true,
    );
  });
  const blade = context.createLinearGradient(-size * 0.2, 0, size * 0.25, size * 0.6);
  blade.addColorStop(0, toneColor(iron, 10));
  blade.addColorStop(0.55, toneColor(iron, 0));
  blade.addColorStop(1, toneColor(iron, 13));
  fill(context, blade, () => {
    traceLine(context, head, 0, true);
  });
  fill(context, toneColor({ hue: 18, saturation: 30, lightness: 24 }, 0, 0.4), () => {
    traceOval(context, { x: -size * 0.02, y: size * 0.12 }, size * 0.13, size * 0.17, 0.3, 0);
  });
  context.restore();
}

/** Paints chips of wood and crumbs of sawdust in the units of the tile: thin tan slivers, each with its shade. */
export function paintChip(context: Context, random: Random, size: number): void {
  const angle = random() * FULL;
  const shape = Array.from({ length: 5 }, (_, corner) => {
    const at = away(ORIGIN, (corner / 5) * FULL, size * between(random, 0.7, 1.1));
    const [x, y] = [at.x, at.y * 0.42];
    return {
      x: x * Math.cos(angle) - y * Math.sin(angle),
      y: x * Math.sin(angle) + y * Math.cos(angle),
    };
  });
  const lift = between(random, -9, 6);
  fill(context, autumnShade(0.45), () => {
    traceLine(
      context,
      shape.map(({ x, y }) => ({ x: x + 2.4, y: y + 3.2 })),
      0,
      true,
    );
  });
  fill(context, toneColor(CUT, lift), () => {
    traceLine(context, shape, 0, true);
  });
  stroke(context, toneColor(CUT, lift - 10, 0.6), 1, () => {
    const from = away(ORIGIN, angle, -size * 0.6);
    const to = away(ORIGIN, angle, size * 0.7);
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
  });
}

import { ORIGIN, paintBar, type Context, type Random } from "./cellar-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, fan, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, outlineShade, within } from "./picnic-form-kit.ts";

/**
 * The pictures of the giant pumpkin of the workshops in chapter 9 (the kind "pumpkin" of `mound-painter.ts`), from above: a
 * dull orange pumpkin with deep ribs, open at its top. In the opening, a round floor of boards lies on the flesh, and the
 * bench of the mechanic stands on it. A warm light comes from inside: it shines through the gaps of the boards and on the
 * inner wall. Straw, pumpkin seeds, a small saw, half a hazelnut with nails and red-brown leaves are on the floor. The lid
 * with its stem lies on the ground next to the pumpkin.
 */

/** The skin of the pumpkin: a dull orange, much darker than the pollen. */
export const PUMPKIN_SKIN: Tone = { hue: 23, saturation: 62, lightness: 37 };
/** The flesh at the cut. */
export const PUMPKIN_FLESH: Tone = { hue: 29, saturation: 48, lightness: 49 };
/** The boards of the floor, the straw and the seeds. */
export const PUMPKIN_BOARD: Tone = { hue: 26, saturation: 24, lightness: 27 };
export const PUMPKIN_STRAW: Tone = { hue: 38, saturation: 30, lightness: 46 };
export const PUMPKIN_SEED: Tone = { hue: 36, saturation: 22, lightness: 60 };
/** The dry stem of the lid. */
export const PUMPKIN_STEM: Tone = { hue: 62, saturation: 15, lightness: 34 };
/** The leaves: red brown and brown. */
export const PUMPKIN_LEAVES: Tone[] = [
  { hue: 14, saturation: 46, lightness: 28 },
  { hue: 24, saturation: 40, lightness: 27 },
  { hue: 8, saturation: 40, lightness: 24 },
];
const SAW_STEEL: Tone = { hue: 30, saturation: 6, lightness: 50 };
const SAW_WOOD: Tone = { hue: 18, saturation: 34, lightness: 27 };

const shade = (alpha: number) => hsl(18, 55, 4, alpha);
/** The warm light from inside. */
const ember = (lightness: number, alpha: number) => hsl(28, 84, lightness, alpha);

/** The parts of the top, as parts of its radius: the inner edge of the cut flesh, and the edge of the floor. */
export const PUMPKIN_PARTS = { flesh: 0.88, floor: 0.82 };
/** The number of ribs. The picture of the sides shows a third of them, so 3 must divide it. */
export const PUMPKIN_RIBS = 12;

/** A rib: 1 on its back, 0 in the groove at each side of it. */
export function ribAt(angle: number): number {
  return Math.abs(Math.sin((angle * PUMPKIN_RIBS) / 2)) ** 0.6;
}

/** How far the cut edge is from the middle in the direction `angle` (y down), as a part of its radius. */
export function pumpkinEdge(angle: number): number {
  return 0.982 + 0.022 * ribAt(angle) + 0.008 * Math.sin(2 * angle + 0.6);
}

/** The ribs on the sides: deep at the belly, and flat at the foot and at the cut edge (`height` from 0 to 1). */
export function pumpkinLump(angle: number, height: number): number {
  return Math.sin(Math.PI * Math.min(Math.max(height, 0), 1)) ** 0.7 * 0.09 * (ribAt(angle) - 0.75);
}

const ring = (context: Context, radius: number) => () => {
  const corners = 192;
  for (let corner = 0; corner <= corners; corner++) {
    const angle = (corner / corners) * FULL;
    const point = away(ORIGIN, angle, radius * pumpkinEdge(angle));
    if (corner === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
};

/** The top of the pumpkin: the cut flesh, the lit inner wall and the floor of boards. `reach` is half the size of the picture. */
export function paintPumpkinTop(
  context: Context,
  random: Random,
  radius: number,
  reach: number,
): void {
  fill(context, toneColor(PUMPKIN_SKIN, 2), () => {
    context.rect(-reach, -reach, reach * 2, reach * 2);
  });
  // The cut: a thin line of skin, then the thick flesh, light at the top left.
  fill(
    context,
    glow(context, { x: -radius * 0.6, y: -radius * 0.65 }, 0, radius * 2.1, [
      toneColor(PUMPKIN_FLESH, 6),
      toneColor(PUMPKIN_FLESH, -3),
      toneColor(PUMPKIN_FLESH, -14),
    ]),
    ring(context, radius * 0.985),
  );
  for (const [wide, alpha] of [
    [9, 0.16],
    [5, 0.22],
    [2.4, 0.4],
  ] as const) {
    stroke(context, toneColor(PUMPKIN_SKIN, -4, alpha), wide, ring(context, radius * 0.985));
  }
  paintFlesh(context, random, radius);
  // The inner wall: the light from inside shines on it.
  fill(
    context,
    glow(context, ORIGIN, 0, radius * PUMPKIN_PARTS.flesh, [
      ember(66, 1),
      ember(58, 1),
      ember(47, 1),
      hsl(24, 74, 34),
      hsl(22, 64, 31),
    ]),
    ring(context, radius * PUMPKIN_PARTS.flesh),
  );
  within(context, ring(context, radius * PUMPKIN_PARTS.flesh), () => {
    paintStrings(context, random, radius);
    paintFloor(context, random, radius * PUMPKIN_PARTS.floor);
    paintStraw(context, random, radius);
    // The floor lies lower than the cut: the edge throws a soft shade on it from the top left.
    for (let step = 0; step < 8; step++) {
      stroke(context, shade(0.055), 5 + step * 6, () => {
        traceOval(context, { x: 7, y: 9 }, radius * 0.9, radius * 0.9, 0, 0);
      });
    }
  });
}

/** The wet flesh of the cut: fine fibers from the skin to the inside, pale and dark, and small wet gleams. */
function paintFlesh(context: Context, random: Random, radius: number): void {
  for (const [color, count] of [
    [toneColor(PUMPKIN_FLESH, -12, 0.17), 170],
    [toneColor(PUMPKIN_FLESH, 13, 0.2), 150],
  ] as const) {
    stroke(context, color, 1.3, () => {
      for (const angle of fan(random, count, 0.9)) {
        const from = radius * between(random, 0.88, 0.93);
        const to = Math.min(from + radius * between(random, 0.02, 0.06), radius * 0.965);
        traceLine(context, [away(ORIGIN, angle, from), away(ORIGIN, angle + 0.012, to)], 0);
      }
    });
  }
  // The inner edge of the cut is soft and lit from inside.
  for (const [wide, alpha] of [
    [12, 0.12],
    [6, 0.2],
  ] as const) {
    stroke(context, ember(58, alpha), wide, ring(context, radius * PUMPKIN_PARTS.flesh));
  }
  fill(context, hsl(34, 40, 82, 0.4), () => {
    for (let gleam = 0; gleam < 16; gleam++) {
      const angle = between(random, 2.7, 5.2);
      const place = away(ORIGIN, angle, radius * between(random, 0.91, 0.95));
      traceOval(context, place, between(random, 2, 5), 1, angle + Math.PI / 2, 0);
    }
  });
}

/** Wet strings of the flesh that hang from the inner wall. */
function paintStrings(context: Context, random: Random, radius: number): void {
  for (const [color, wide] of [
    [hsl(20, 60, 22, 0.6), 2.2],
    [hsl(28, 58, 48, 0.8), 1.3],
  ] as const) {
    stroke(context, color, wide, () => {
      for (const angle of fan(random, 40, 0.9)) {
        const from = away(ORIGIN, angle, radius * 0.88);
        const bend = away(ORIGIN, angle + between(random, 0.02, 0.09), radius * 0.83);
        const to = away(ORIGIN, angle + between(random, -0.06, 0.12), radius * 0.8);
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(bend.x, bend.y, to.x, to.y);
      }
    });
  }
}

/** The round floor: old boards side by side, each with its own length and color. The warm light shines through the gaps. */
function paintFloor(context: Context, random: Random, radius: number): void {
  at(context, ORIGIN, -0.24, () => {
    const high = 33;
    const count = Math.ceil((radius * 2) / high);
    for (let index = 0; index < count; index++) {
      const top = -radius + (index * radius * 2) / count;
      const bottom = top + (radius * 2) / count - 3.2;
      const far = Math.min(Math.abs(top), Math.abs(bottom));
      const half = Math.sqrt(radius ** 2 - far ** 2);
      const [left, right] = [-half * between(random, 0.965, 1), half * between(random, 0.965, 1)];
      paintBoard(context, random, { left, right, top, bottom }, radius);
    }
  });
}

/** One board of the floor, cut round at its ends as the floor is round. */
function paintBoard(
  context: Context,
  random: Random,
  board: { left: number; right: number; top: number; bottom: number },
  radius: number,
): void {
  const { left, right, top, bottom } = board;
  const lift = between(random, -4, 5);
  const trace = () => {
    context.roundRect(left, top, right - left, bottom - top, 2);
  };
  within(
    context,
    () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    },
    () => {
      const across = context.createLinearGradient(0, top, 0, bottom);
      across.addColorStop(0, toneColor(PUMPKIN_BOARD, lift + 7));
      across.addColorStop(0.3, toneColor(PUMPKIN_BOARD, lift + 1));
      across.addColorStop(1, toneColor(PUMPKIN_BOARD, lift - 6));
      fill(context, across, trace);
      within(context, trace, () => {
        for (let line = 0; line < 9; line++) {
          const y = between(random, top + 2, bottom - 2);
          stroke(
            context,
            toneColor(PUMPKIN_BOARD, line % 2 === 0 ? -10 : 10, 0.36),
            between(random, 0.7, 1.7),
            () => {
              context.moveTo(left, y);
              context.bezierCurveTo(left * 0.3, y + 3, right * 0.3, y - 3, right, y);
            },
          );
        }
        const knot = { x: between(random, left, right), y: (top + bottom) / 2 };
        for (const [size, alpha] of [
          [6, 0.3],
          [3.6, 0.5],
          [1.8, 0.7],
        ] as const) {
          fill(context, toneColor(PUMPKIN_BOARD, -14, alpha), () => {
            traceOval(context, knot, size * 1.5, size, 0, 0);
          });
        }
        // The light from below at both edges of the board.
        for (const y of [top, bottom]) {
          stroke(context, ember(56, 0.16), 6, () => {
            context.moveTo(left, y);
            context.lineTo(right, y);
          });
          stroke(context, ember(62, 0.34), 1.8, () => {
            context.moveTo(left, y);
            context.lineTo(right, y);
          });
        }
      });
      // A nail near each end.
      fill(context, hsl(24, 14, 10), () => {
        for (const x of [left + 13, right - 13]) {
          traceOval(context, { x, y: (top + bottom) / 2 }, 1.8, 1.8, 0, 0);
        }
      });
    },
  );
}

/** Straw and some seeds along the edge of the floor: thick at the sides away from the bottle cap. */
function paintStraw(context: Context, random: Random, radius: number): void {
  const stalks = Array.from({ length: 150 }, () => {
    const angle = between(random, -1.35, 1.9);
    return {
      place: away(ORIGIN, angle, radius * between(random, 0.74, 0.86)),
      turn: angle + Math.PI / 2 + between(random, -0.75, 0.75),
      long: between(random, 8, 19),
      lift: between(random, -12, 10),
    };
  });
  const line = (by: number) => (stalk: (typeof stalks)[number]) => {
    const { place, turn, long } = stalk;
    const moved = { x: place.x + by, y: place.y + by * 1.3 };
    traceLine(context, [away(moved, turn, -long), away(moved, turn + 0.05, long)], 0);
  };
  stroke(context, shade(0.4), 2.4, () => {
    stalks.forEach(line(1.6));
  });
  for (const stalk of stalks) {
    stroke(context, toneColor(PUMPKIN_STRAW, stalk.lift), 1.7, () => {
      line(0)(stalk);
    });
  }
  for (let seed = 0; seed < 22; seed++) {
    const place = away(ORIGIN, between(random, -1.2, 2.1), radius * between(random, 0.68, 0.84));
    at(context, place, random() * FULL, () => {
      paintPumpkinSeed(context, between(random, 4.4, 5.8));
    });
  }
}

/** A flat pumpkin seed with a pointed end along +x and a darker rim, `size` long to each side. */
export function paintPumpkinSeed(context: Context, size: number): void {
  const trace = (grow: number) => () => {
    const [long, wide] = [size * grow, size * 0.62 * grow];
    context.moveTo(long, 0);
    context.bezierCurveTo(long * 0.4, -wide, -long, -wide * 1.1, -long, 0);
    context.bezierCurveTo(-long, wide * 1.1, long * 0.4, wide, long, 0);
    context.closePath();
  };
  context.save();
  context.translate(size * 0.18, size * 0.24);
  fill(context, shade(0.4), trace(1.04));
  context.restore();
  fill(context, toneColor(PUMPKIN_SEED, -16), trace(1));
  fill(
    context,
    glow(context, { x: -size * 0.3, y: -size * 0.2 }, 0, size * 1.2, [
      toneColor(PUMPKIN_SEED, 7),
      toneColor(PUMPKIN_SEED, -7),
    ]),
    trace(0.78),
  );
}

/** A heap of seeds that the mechanic took out of the pumpkin. Around its own middle. The reach is 28. */
export function paintSeedHeap(context: Context, random: Random): void {
  outlineShade(context, blob(random, ORIGIN, 20, 0.2, 10), 5, 0.6);
  const seeds = Array.from({ length: 58 }, (_, index) => {
    const far = 22 * Math.sqrt(1 - index / 58) * between(random, 0.75, 1);
    return { place: away(ORIGIN, random() * FULL, far), turn: random() * FULL };
  });
  for (const { place, turn } of seeds) {
    at(context, place, turn, () => {
      paintPumpkinSeed(context, 5.6);
    });
  }
  fill(
    context,
    glow(context, { x: -9, y: -10 }, 0, 40, [hsl(34, 40, 80, 0.12), shade(0), shade(0.42)]),
    () => {
      traceOval(context, ORIGIN, 25, 25, 0, 0);
    },
  );
}

/** The small saw that cut the lid: a blade with teeth, wet flesh on it, and a handle of wood. Along x. The reach is 41. */
export function paintPumpkinSaw(context: Context, random: Random): void {
  const teeth = Array.from({ length: 13 }, (_, tooth) => [
    { x: -6 + tooth * 3.4, y: 5.4 - tooth * 0.18 },
    { x: -4.2 + tooth * 3.4, y: 8.4 - tooth * 0.2 },
  ]).flat();
  const blade = [{ x: -8, y: -5 }, { x: 32, y: -4 }, { x: 40, y: 1.5 }, ...teeth.toReversed()];
  outlineShade(context, blade, 4, 0.6);
  fill(
    context,
    glow(context, { x: 2, y: -8 }, 0, 44, [
      toneColor(SAW_STEEL, 14),
      toneColor(SAW_STEEL, -2),
      toneColor(SAW_STEEL, -16),
    ]),
    () => {
      traceLine(context, blade, 0, true);
    },
  );
  stroke(context, toneColor(SAW_STEEL, 28, 0.6), 1.1, () => {
    context.moveTo(-6, -3.6);
    context.lineTo(31, -2.8);
  });
  fill(context, toneColor(PUMPKIN_FLESH, -5, 0.9), () => {
    for (let crumb = 0; crumb < 12; crumb++) {
      const place = { x: between(random, 4, 34), y: between(random, 1, 7) };
      traceOval(context, place, between(random, 1, 2.6), between(random, 0.8, 1.7), 0, 0);
    }
  });
  const handle = [
    { x: -36, y: 1 },
    { x: -24, y: -1 },
    { x: -8, y: 0 },
  ];
  paintBar(context, handle, 10, SAW_WOOD, 4);
  stroke(context, toneColor(SAW_STEEL, -8), 2.6, () => {
    context.moveTo(-8, -5);
    context.lineTo(-8, 5);
  });
}

/** Half a shell of a hazelnut with small nails in it. Around its own middle. The reach is 15. */
export function paintNutShell(context: Context, random: Random): void {
  const nut = blob(random, ORIGIN, 14, 0.05, 10);
  outlineShade(context, nut, 4, 0.6);
  fill(
    context,
    glow(context, { x: -6, y: -7 }, 0, 25, [hsl(24, 42, 42), hsl(22, 42, 28), hsl(20, 42, 17)]),
    () => {
      traceBlob(context, nut, 0);
    },
  );
  fill(context, glow(context, { x: 4, y: 4 }, 0, 16, [hsl(26, 30, 28), hsl(22, 36, 10)]), () => {
    traceOval(context, ORIGIN, 10.4, 10.2, 0, 0);
  });
  for (let nail = 0; nail < 7; nail++) {
    const place = away(ORIGIN, random() * FULL, between(random, 1, 5));
    const turn = random() * FULL;
    stroke(context, toneColor(SAW_STEEL, between(random, -4, 16)), 1.4, () => {
      traceLine(context, [away(place, turn, -4), away(place, turn, 4)], 0);
    });
    fill(context, toneColor(SAW_STEEL, 20), () => {
      traceOval(context, away(place, turn, 4), 1.7, 1.7, 0, 0);
    });
  }
}

/**
 * A dry leaf of an oak along +x: red brown, with round lobes, its veins and a curled side. `size` is half its length. The
 * reach is `size` x 1.2.
 */
export function paintOakLeaf(context: Context, random: Random, size: number, tone: Tone): void {
  const steps = 26;
  const bend = between(random, -0.16, 0.16);
  const middle = (part: number): Point => ({
    x: (part * 2 - 1) * size,
    y: bend * size * Math.sin(Math.PI * part),
  });
  const side = (sign: number) =>
    Array.from({ length: steps + 1 }, (_, step) => {
      const part = step / steps;
      const lobes = 0.72 + 0.28 * Math.sin(part * 26 + (sign > 0 ? 0.6 : 0));
      const wide = size * 0.52 * Math.sin(Math.PI * part ** 0.8) ** 0.7 * lobes;
      const { x, y } = middle(part);
      return { x, y: y + sign * wide };
    });
  const outline = [...side(-1), ...side(1).toReversed()];
  outlineShade(context, outline, size * 0.16, 0.55);
  const trace = () => {
    traceLine(context, outline, 0, true);
  };
  fill(
    context,
    glow(context, { x: -size * 0.3, y: -size * 0.3 }, 0, size * 1.5, [
      toneColor(tone, 9),
      toneColor(tone, 1),
      toneColor(tone, -9),
    ]),
    trace,
  );
  within(context, trace, () => {
    // The one half lies lower: it is darker.
    fill(context, shade(0.2), () => {
      const line = Array.from({ length: 9 }, (_, step) => middle(step / 8));
      traceLine(context, [...line, { x: size, y: size }, { x: -size, y: size }], 0, true);
    });
    stroke(context, toneColor(tone, 17, 0.5), Math.max(size * 0.03, 0.8), () => {
      for (const part of [0.22, 0.38, 0.54, 0.7]) {
        const from = middle(part);
        for (const sign of [-1, 1]) {
          context.moveTo(from.x, from.y);
          context.lineTo(from.x + size * 0.26, from.y + sign * size * 0.4);
        }
      }
    });
  });
  stroke(context, toneColor(tone, 20, 0.8), Math.max(size * 0.05, 1), () => {
    context.moveTo(-size * 1.2, 0);
    traceLine(
      context,
      Array.from({ length: 9 }, (_, step) => middle(step / 9)),
      0,
    );
  });
}

/** The warm light from inside over all of the floor: strongest at the bench, soft to the edge. */
export function paintPumpkinLight(context: Context, radius: number, light: Point): void {
  context.save();
  context.globalCompositeOperation = "screen";
  fill(
    context,
    glow(context, light, 0, radius * 1.1, [
      hsl(28, 62, 38, 0.58),
      hsl(26, 60, 26, 0.32),
      hsl(24, 60, 20, 0),
    ]),
    () => {
      traceOval(context, light, radius * 1.1, radius * 1.1, 0, 0);
    },
  );
  context.restore();
}

/**
 * The sides, for a third of the way around (x: four ribs) from the foot (the bottom) to the cut edge (the top): the skin with
 * its dark grooves, light backs, fine streaks and warts. The left and the right edge are grooves: they fit.
 */
export function paintPumpkinSide(context: Context, width: number, height: number): void {
  const random = cosmeticRandom(9501);
  const ribs = PUMPKIN_RIBS / 3;
  const rib = width / ribs;
  for (let index = 0; index < ribs; index++) {
    const left = index * rib;
    const lift = between(random, -4, 4);
    const across = context.createLinearGradient(left, 0, left + rib, 0);
    for (const [part, by] of [
      [0, -27],
      [0.05, -19],
      [0.2, -4],
      [0.45, 7],
      [0.75, 0],
      [0.95, -17],
      [1, -27],
    ] as const) {
      const ends = Math.abs(part - 0.5) === 0.5;
      across.addColorStop(part, toneColor(PUMPKIN_SKIN, by + (ends ? 0 : lift)));
    }
    context.fillStyle = across;
    context.fillRect(left, 0, rib + 0.5, height);
    // Fine streaks along the rib. They bend with it.
    for (let streak = 0; streak < 34; streak++) {
      const part = between(random, 0.06, 0.94);
      const x = left + rib * part;
      const from = height * between(random, 0, 0.7);
      const to = from + height * between(random, 0.1, 0.3);
      const color = toneColor(PUMPKIN_SKIN, streak % 2 === 0 ? 11 : -9, 0.22);
      stroke(context, color, between(random, 0.8, 2.6), () => {
        context.moveTo(x, from);
        context.lineTo(x + between(random, -2, 2), to);
      });
    }
    // Pale dapples in rows along the rib, as on a real pumpkin.
    fill(context, hsl(33, 52, 58, 0.17), () => {
      for (let dapple = 0; dapple < 46; dapple++) {
        const part = 0.14 + 0.18 * Math.floor(random() * 5) + between(random, -0.03, 0.03);
        const place = { x: left + rib * part, y: height * random() };
        traceOval(context, place, between(random, 0.8, 2), between(random, 2, 7), 0, 0);
      }
    });
    // A soft gleam on the back of the rib.
    fill(
      context,
      glow(context, { x: left + rib * 0.45, y: height * 0.32 }, 0, rib * 0.34, [
        hsl(30, 44, 70, 0.2),
        hsl(30, 44, 60, 0.07),
        hsl(30, 44, 60, 0),
      ]),
      () => {
        context.rect(left, 0, rib, height);
      },
    );
  }
  // Pale specks, and some warts of cork.
  fill(context, hsl(32, 40, 62, 0.22), () => {
    for (let speck = 0; speck < 220; speck++) {
      const size = between(random, 0.5, 1.4);
      traceOval(context, { x: random() * width, y: random() * height }, size, size, 0, 0);
    }
  });
  for (let wart = 0; wart < 9; wart++) {
    const place = {
      x: (Math.floor(random() * ribs) + between(random, 0.25, 0.75)) * rib,
      y: height * between(random, 0.12, 0.8),
    };
    const outline = blob(random, place, between(random, 2.5, 5.5), 0.35, 7);
    fill(context, hsl(30, 24, 42, 0.6), () => {
      traceBlob(context, outline, 0);
    });
  }
  // A green blush under the cut and at the foot, and the shade near the ground.
  const down = context.createLinearGradient(0, 0, 0, height);
  down.addColorStop(0, hsl(40, 40, 60, 0.1));
  down.addColorStop(0.2, hsl(40, 40, 50, 0));
  down.addColorStop(0.6, shade(0.06));
  down.addColorStop(1, shade(0.6));
  context.fillStyle = down;
  context.fillRect(0, 0, width, height);
}

/**
 * The lid from above, around its own middle: the ribs run to the stem, and at its lower right edge the cut flesh shows, as
 * it lies askew. The stem is thick and dry and bends to the side.
 */
export function paintPumpkinLid(context: Context, random: Random, radius: number): void {
  const outline = (grow: number, by: number) =>
    Array.from({ length: 145 }, (_, corner) => {
      const angle = (corner / 144) * FULL;
      const far = radius * grow * (0.93 + 0.07 * ribAt(angle));
      return away({ x: by, y: by * 0.9 }, angle, far);
    });
  outlineShade(context, outline(1, 4), 20, 0.75);
  // The cut flesh under the skin, at the side that stands up.
  fill(
    context,
    glow(context, { x: radius * 0.2, y: radius * 0.2 }, 0, radius * 1.1, [
      toneColor(PUMPKIN_FLESH, 0),
      toneColor(PUMPKIN_FLESH, -4),
      toneColor(PUMPKIN_FLESH, -17),
    ]),
    () => {
      traceLine(context, outline(0.985, radius * 0.085), 0, true);
    },
  );
  const skin = () => {
    traceLine(context, outline(0.97, 0), 0, true);
  };
  fill(
    context,
    glow(context, { x: -radius * 0.42, y: -radius * 0.45 }, 0, radius * 1.65, [
      toneColor(PUMPKIN_SKIN, 11),
      toneColor(PUMPKIN_SKIN, 2),
      toneColor(PUMPKIN_SKIN, -13),
    ]),
    skin,
  );
  within(context, skin, () => {
    for (let groove = 0; groove < PUMPKIN_RIBS; groove++) {
      const angle = (groove / PUMPKIN_RIBS) * FULL;
      const line = [away(ORIGIN, angle + 0.05, radius * 0.12), away(ORIGIN, angle, radius)];
      for (const [wide, alpha] of [
        [15, 0.12],
        [9, 0.2],
        [4, 0.34],
      ] as const) {
        stroke(context, shade(alpha), wide, () => {
          traceLine(context, line, 0);
        });
      }
      // The back of the rib next to it, light where it looks to the top left.
      const back = angle + Math.PI / PUMPKIN_RIBS;
      const lit = 0.1 + 0.1 * Math.cos(back + 0.75 * Math.PI);
      stroke(context, hsl(30, 46, 66, lit), 11, () => {
        traceLine(
          context,
          [away(ORIGIN, back, radius * 0.4), away(ORIGIN, back, radius * 0.82)],
          0,
        );
      });
    }
    // The hollow around the stem.
    fill(
      context,
      glow(context, ORIGIN, 0, radius * 0.42, [shade(0.6), shade(0.36), shade(0)]),
      () => {
        traceOval(context, ORIGIN, radius * 0.42, radius * 0.42, 0, 0);
      },
    );
  });
  paintStem(context, random, radius);
}

/** The stem: five thick ridges spread at its foot, and the stem bends up to its cut end. */
function paintStem(context: Context, random: Random, radius: number): void {
  const flare = Array.from({ length: 60 }, (_, corner) => {
    const angle = (corner / 60) * FULL;
    const ridge = Math.abs(Math.cos(angle * 3 + 0.4)) ** 1.6;
    return away(ORIGIN, angle, radius * (0.13 + 0.13 * ridge + between(random, 0, 0.012)));
  });
  outlineShade(context, flare, 4, 0.6);
  fill(
    context,
    glow(context, { x: -radius * 0.08, y: -radius * 0.1 }, 0, radius * 0.36, [
      toneColor(PUMPKIN_STEM, 5),
      toneColor(PUMPKIN_STEM, -7),
      toneColor(PUMPKIN_STEM, -17),
    ]),
    () => {
      traceBlob(context, flare, 0);
    },
  );
  const line = Array.from({ length: 9 }, (_, step) => {
    const part = step / 8;
    return { x: radius * 0.4 * part, y: -radius * 0.42 * part ** 1.7 };
  });
  paintBar(context, line, radius * 0.19, PUMPKIN_STEM, 9);
  // The ridges along it.
  for (const [by, color] of [
    [-3.4, toneColor(PUMPKIN_STEM, 16, 0.55)],
    [1.4, toneColor(PUMPKIN_STEM, -14, 0.6)],
    [5, toneColor(PUMPKIN_STEM, -18, 0.5)],
  ] as const) {
    stroke(context, color, 1.7, () => {
      traceLine(
        context,
        line.map(({ x, y }) => ({ x: x + by * 0.6, y: y + by })),
        0,
      );
    });
  }
  // The cut end: pale, dry wood with a dark core.
  const end = { x: radius * 0.41, y: -radius * 0.44 };
  fill(context, toneColor(PUMPKIN_STEM, -10), () => {
    traceOval(context, end, radius * 0.115, radius * 0.1, -0.7, 0);
  });
  fill(context, hsl(44, 18, 50), () => {
    traceOval(context, end, radius * 0.09, radius * 0.076, -0.7, 0);
  });
  fill(context, hsl(40, 20, 28), () => {
    traceOval(context, end, radius * 0.035, radius * 0.028, -0.7, 0);
  });
}

/** The things on the ground at the foot of the pumpkin: the lid, some leaves, lost seeds and a dry tendril. */
export function paintPumpkinFoot(context: Context, foot: number): void {
  const random = cosmeticRandom(9502);
  // The tendril of the plant: it curls on the ground.
  const tendril = Array.from({ length: 60 }, (_, step) => {
    const part = step / 59;
    const curl = part < 0.5 ? 0 : (part - 0.5) * 24;
    const base = away(ORIGIN, 3.5 + part * 0.32, foot * (0.9 + part * 0.42));
    return away(base, curl, part < 0.5 ? 0 : 15 * (1.1 - part));
  });
  paintBar(context, tendril, 5, { hue: 70, saturation: 20, lightness: 27 }, 4);
  for (const [angle, far, size, turn, kind] of [
    [1.75, 1.14, 40, 0.5, 0],
    [2.95, 1.2, 34, 2.4, 1],
    [1.4, 1.08, 30, -0.9, 2],
    [3.9, 1.12, 36, 1.1, 0],
  ] as const) {
    at(context, away(ORIGIN, angle, foot * far), turn, () => {
      paintOakLeaf(context, random, size, PUMPKIN_LEAVES[kind] ?? PUMPKIN_SKIN);
    });
  }
  for (let seed = 0; seed < 14; seed++) {
    at(
      context,
      away(ORIGIN, between(random, 1.5, 3.4), foot * between(random, 1, 1.24)),
      random() * FULL,
      () => {
        paintPumpkinSeed(context, 7);
      },
    );
  }
  at(context, away(ORIGIN, 2.38, foot * 1.34), 0.3, () => {
    paintPumpkinLid(context, random, 104);
  });
}

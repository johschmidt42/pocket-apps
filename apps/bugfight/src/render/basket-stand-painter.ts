import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, hsl, pick, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import {
  at,
  outlineShade,
  paintStripes,
  paintWeave,
  within,
  type ClothLook,
  type Context,
} from "./picnic-form-kit.ts";

/**
 * The pictures of the picnic basket of the workshops in chapter 3 (the kind "basket" of `mound-painter.ts`): its lid of
 * wicker with the open hatch in it, its woven sides, the napkin under it, and the things that only this workshop has.
 * All is seen from above. The light comes from the top left.
 */

const WICKER: Tone = { hue: 27, saturation: 36, lightness: 36 };
const LEATHER: Tone = { hue: 16, saturation: 38, lightness: 20 };
const STEEL: Tone = { hue: 212, saturation: 9, lightness: 56 };
const SHADE = (alpha: number) => hsl(20, 36, 3, alpha);
/** The blue checked cloth: the lining of the basket, and the napkin under it. */
const CLOTH: ClothLook = {
  base: { hue: 212, saturation: 16, lightness: 66 },
  bands: [{ offset: 0, width: 8, tone: { hue: 216, saturation: 44, lightness: 34 }, alpha: 0.62 }],
  ...{ period: 16, crossed: true },
};
const ORIGIN: Point = { x: 0, y: 0 };

/**
 * How far the edge of the basket is from its middle in the direction `angle`, as a part of its radius: a square with
 * round corners and bent sides, turned a little. `angle` is in the picture (y down).
 */
export function basketEdge(angle: number): number {
  const power = 3.1;
  const turned = angle + 0.1;
  const round = Math.abs(Math.cos(turned)) ** power + Math.abs(Math.sin(turned)) ** power;
  return 0.97 / round ** (1 / power);
}

/** The edge of the basket as a closed line, `grow` times its size. */
function edgeLine(radius: number, grow: number): Point[] {
  return Array.from({ length: 96 }, (_, corner) => {
    const angle = (FULL * corner) / 96;
    return away(ORIGIN, angle, radius * grow * basketEdge(angle));
  });
}

/** An area of wicker: the withes lie along x, the ribs that they go around stand across them, `rib` apart. */
type Weave = { left: number; top: number; columns: number; rib: number; rows: number; row: number };

/**
 * Paints a woven area: each withe goes over a rib and under the next one, and the next withe the other way round. It
 * shows as rows of thick short bows, with the dark between them.
 */
function paintWicker(context: Context, random: () => number, look: Weave): void {
  const { left, top, columns, rib, rows, row } = look;
  context.fillStyle = toneColor(WICKER, -27);
  context.fillRect(left, top, columns * rib, rows * row);
  // The ribs show between the bows.
  stroke(context, toneColor(WICKER, -16), rib * 0.2, () => {
    for (let column = 0; column <= columns; column++) {
      context.moveTo(left + column * rib, top);
      context.lineTo(left + column * rib, top + rows * row);
    }
  });
  const lifts = [-7, -2, 2, 6];
  const bows: Point[][] = lifts.map(() => []);
  for (let line = 0; line < rows; line++) {
    // One withe keeps its color over a part of its way.
    let shade = Math.floor(random() * lifts.length);
    for (let column = line % 2; column <= columns; column += 2) {
      if (random() < 0.12) shade = Math.floor(random() * lifts.length);
      bows[shade]?.push({ x: left + column * rib, y: top + (line + 0.5) * row });
    }
  }
  const half = rib * 0.94;
  bows.forEach((places, index) => {
    const lift = lifts[index] ?? 0;
    for (const [by, high, long, color] of [
      [row * 0.16, 0.56, 1.02, SHADE(0.6)],
      [0, 0.5, 1, toneColor(WICKER, lift)],
      [-row * 0.15, 0.2, 0.7, toneColor(WICKER, lift + 15, 0.75)],
    ] as const) {
      fill(context, color, () => {
        for (const { x, y } of places) {
          traceOval(context, { x, y: y + by }, half * long, row * high, 0, 0);
        }
      });
    }
  });
}

/** The hatch in the lid: its middle and its size, in the picture of the top. */
export type Hatch = Point & { wide: number; high: number };

/**
 * The lid of the basket: woven wicker with a thick braided rim, and the open hatch. Its flap lies folded back on the
 * lid, with the cloth on its inner side. `radius` is the radius of the top, `reach` half the size of the picture.
 */
export function paintBasketLid(
  context: Context,
  random: () => number,
  radius: number,
  reach: number,
  hatch: Hatch,
): void {
  context.save();
  context.rotate(-0.1);
  paintWicker(context, random, {
    ...{ left: -reach * 1.15, top: -reach * 1.15 },
    ...{ columns: 34, rib: (reach * 2.3) / 34, rows: 56, row: (reach * 2.3) / 56 },
  });
  // Two slats of wood hold the lid together.
  for (const x of [-118, 8]) {
    stroke(context, SHADE(0.5), 15, () => {
      context.moveTo(x + 3, -reach);
      context.lineTo(x + 3, reach);
    });
    stroke(context, toneColor(WICKER, -8), 13, () => {
      context.moveTo(x, -reach);
      context.lineTo(x, reach);
    });
    stroke(context, toneColor(WICKER, 12, 0.6), 2.4, () => {
      context.moveTo(x - 4.4, -reach);
      context.lineTo(x - 4.4, reach);
    });
  }
  context.restore();
  // The lid bends down to its rim: lighter at the top left, darker at the bottom right.
  fill(
    context,
    glow(context, { x: -80, y: -80 }, 0, radius * 1.9, [
      hsl(34, 40, 72, 0.16),
      hsl(24, 40, 20, 0),
      hsl(20, 50, 4, 0.5),
    ]),
    () => {
      traceOval(context, ORIGIN, reach * 1.5, reach * 1.5, 0, 0);
    },
  );
  paintBraid(context, radius);
  paintStraps(context, radius);
  paintHatch(context, random, hatch);
}

/** The braided rim: thick strands that twist around the edge, over its whole way. */
function paintBraid(context: Context, radius: number): void {
  stroke(context, SHADE(0.55), 30, () => {
    traceLine(context, edgeLine(radius, 0.93), 0, true);
  });
  const strands = 92;
  for (let strand = 0; strand < strands; strand++) {
    const angle = (FULL * strand) / strands;
    const center = away(ORIGIN, angle, radius * 0.945 * basketEdge(angle));
    const next = away(ORIGIN, angle + 0.02, radius * 0.945 * basketEdge(angle + 0.02));
    const along = Math.atan2(next.y - center.y, next.x - center.x);
    // The light comes from the top left.
    const light = 7 * Math.cos(angle - 1.25 * Math.PI);
    for (const [by, wide, long, color] of [
      [1.6, 6.4, 15, SHADE(0.55)],
      [0, 5.6, 14.5, toneColor(WICKER, light - 1 + (strand % 3) * 2)],
      [-1.5, 1.7, 9, toneColor(WICKER, light + 16, 0.7)],
    ] as const) {
      fill(context, color, () => {
        const place = { x: center.x + by, y: center.y + by };
        traceOval(context, place, long, wide, along + 0.72, 0);
      });
    }
  }
}

/** The two straps of leather over the front of the lid, each with its buckle. */
function paintStraps(context: Context, radius: number): void {
  for (const angle of [1.17, 2.02]) {
    const end = away(ORIGIN, angle, radius * 1.1 * basketEdge(angle));
    at(context, end, Math.PI * 0.5 - 0.1, () => {
      for (const [by, grow, color] of [
        [3, 1, SHADE(0.55)],
        [0, 0, toneColor(LEATHER, 0)],
        [-1.2, -3, toneColor(LEATHER, 6)],
      ] as const) {
        fill(context, color, () => {
          context.roundRect(-64 + by - grow, -9 + by - grow, 90, 18 + grow * 2, 7);
        });
      }
      stroke(context, hsl(30, 26, 58, 0.5), 1, () => {
        for (const y of [-6, 6]) {
          for (let x = -56; x < 10; x += 6) {
            context.moveTo(x, y);
            context.lineTo(x + 3.2, y);
          }
        }
      });
      for (const [by, color] of [
        [1.6, SHADE(0.6)],
        [0, toneColor(STEEL, 0)],
      ] as const) {
        stroke(context, color, 3.4, () => {
          context.roundRect(-38 + by, -12.5 + by, 17, 25, 4);
          context.moveTo(-38 + by, by);
          context.lineTo(-18 + by, by);
        });
      }
    });
  }
}

/** The open hatch: the cloth of the lining bulges over its edge, and the warm light of the workshop comes out of it. */
function paintHatch(context: Context, random: () => number, hatch: Hatch): void {
  const { x, y } = hatch;
  const wide = hatch.wide + 5;
  const high = hatch.high + 5;
  // The flap, folded back to the right: its inner side shows the cloth, in a frame of wicker.
  const flap = { left: x + wide + 5, top: y - high - 2, wide: 66, high: high * 2 + 4 };
  const corners = (grow: number): Point[] => [
    { x: flap.left, y: flap.top - grow },
    { x: flap.left + flap.wide + grow, y: flap.top + 5 - grow },
    { x: flap.left + flap.wide + grow, y: flap.top + flap.high - 5 + grow },
    { x: flap.left, y: flap.top + flap.high + grow },
  ];
  outlineShade(context, corners(0), 12, 0.75);
  fill(context, toneColor(WICKER, 4), () => {
    traceLine(context, corners(0), 0, true);
  });
  stroke(context, toneColor(WICKER, -13, 0.8), 1.4, () => {
    for (let stick = 0; stick < 26; stick++) {
      const place = flap.top + 4 + (stick / 26) * (flap.high - 6);
      context.moveTo(flap.left, place);
      context.lineTo(flap.left + flap.wide, place + 3);
    }
  });
  const inner = () => {
    traceLine(context, corners(-7), 0, true);
  };
  within(context, inner, () => {
    const area = { left: flap.left - 4, top: flap.top, wide: flap.wide + 12, high: flap.high };
    paintStripes(context, area, CLOTH);
    paintWeave(context, random, area, 2.4, 0.8);
    fill(
      context,
      glow(context, { x: flap.left + 20, y: flap.top + 16 }, 0, 96, [
        hsl(212, 30, 90, 0.16),
        hsl(220, 40, 10, 0.06),
        hsl(222, 50, 5, 0.5),
      ]),
      () => {
        context.rect(area.left, area.top, area.wide, area.high);
      },
    );
  });
  // The hinges.
  for (const part of [0.25, 0.75]) {
    stroke(context, toneColor(STEEL, -12), 5, () => {
      const place = flap.top + flap.high * part;
      context.moveTo(flap.left - 9, place);
      context.lineTo(flap.left + 8, place);
    });
  }
  const opening = (grow: number, wave: number): Point[] =>
    Array.from({ length: 72 }, (_, corner) => {
      const angle = (FULL * corner) / 72;
      const round = (Math.abs(Math.cos(angle)) ** 3.4 + Math.abs(Math.sin(angle)) ** 3.4) ** -0.294;
      const far = round * (1 + wave * Math.sin(angle * 17 + 1));
      return {
        x: x + Math.cos(angle) * far * (wide + grow),
        y: y + Math.sin(angle) * far * (high + grow),
      };
    });
  const frill = opening(7, 0.035);
  outlineShade(context, frill, 4, 0.6);
  within(
    context,
    () => {
      traceLine(context, frill, 0, true);
    },
    () => {
      const area = { left: x - 70, top: y - 60, wide: 140, high: 120 };
      paintStripes(context, area, CLOTH);
      stroke(context, hsl(220, 46, 12, 0.4), 2.2, () => {
        for (let fold = 0; fold < 34; fold++) {
          const line = away(ORIGIN, (FULL * fold) / 34, 1);
          context.moveTo(x + line.x * wide * 0.8, y + line.y * high * 0.8);
          context.lineTo(x + line.x * wide * 1.6, y + line.y * high * 1.6);
        }
      });
    },
  );
  stroke(context, hsl(212, 30, 86, 0.5), 1.4, () => {
    traceLine(context, frill, 0, true);
  });
  const hole = () => {
    traceLine(context, opening(-6, 0.02), 0, true);
  };
  within(context, hole, () => {
    fill(context, hsl(22, 44, 6), hole);
    const lit = { x: x + 10, y: y + high * 0.5 };
    fill(
      context,
      glow(context, lit, 0, wide * 1.2, [
        hsl(32, 90, 62, 0.95),
        hsl(27, 78, 40, 0.65),
        hsl(22, 60, 12, 0),
      ]),
      hole,
    );
    // The shade of the top left edge in the hole.
    fill(
      context,
      glow(context, { x: x - wide * 0.5, y: y - high * 0.8 }, 0, wide * 1.15, [
        hsl(20, 40, 2, 0.95),
        hsl(20, 40, 2, 0.65),
        hsl(20, 40, 2, 0),
      ]),
      hole,
    );
  });
  const spill = { x: x - wide, y: y + 12 };
  fill(context, glow(context, spill, 0, 90, [hsl(32, 80, 60, 0.16), hsl(32, 70, 50, 0)]), () => {
    traceOval(context, spill, 90, 90, 0, 0);
  });
}

/**
 * The sides of the basket, for the way around it (x) from its foot (the bottom) to its rim (the top): woven wicker, with
 * a band of thicker withes at the foot and darker to the floor. The picture repeats around the basket: its left and
 * right edge fit.
 */
export function paintBasketSide(context: Context, width: number, height: number): void {
  const random = cosmeticRandom(9171);
  const columns = 26;
  const rows = 17;
  const look = { left: 0, top: 0, columns, rib: width / columns, rows, row: height / rows };
  paintWicker(context, random, look);
  const row = height / 9;
  stroke(context, SHADE(0.6), row * 1.5, () => {
    context.moveTo(0, height - row * 0.5);
    context.lineTo(width, height - row * 0.5);
  });
  for (let strand = 0; strand <= 52; strand++) {
    const place = { x: (strand * width) / 52, y: height - row * 0.55 };
    fill(context, toneColor(WICKER, -7), () => {
      traceOval(context, place, 14, 5.4, 0.6, 0);
    });
    fill(context, toneColor(WICKER, 8, 0.6), () => {
      traceOval(context, { x: place.x - 1, y: place.y - 1.6 }, 9, 1.6, 0.6, 0);
    });
  }
  const shade = context.createLinearGradient(0, height, 0, 0);
  shade.addColorStop(0, SHADE(0.66));
  shade.addColorStop(0.6, SHADE(0.2));
  shade.addColorStop(1, SHADE(0));
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);
}

/** The napkin under the basket: two of its corners show on the floor. `foot` is the radius of the foot of the basket. */
export function paintBasketNapkin(context: Context, foot: number): void {
  const random = cosmeticRandom(9172);
  const half = foot * 0.98;
  const bent = 10;
  const corners: Point[] = [
    ...[-1, -0.5, 0, 0.5].map((part) => ({ x: half * part, y: -half + bent * Math.sin(part * 5) })),
    ...[-1, -0.5, 0, 0.5].map((part) => ({ x: half + bent * Math.sin(part * 4), y: half * part })),
    ...[1, 0.5, 0, -0.5].map((part) => ({ x: half * part, y: half + bent * Math.sin(part * 6) })),
    ...[1, 0.5, 0, -0.5].map((part) => ({ x: -half + bent * Math.sin(part * 5), y: half * part })),
  ];
  at(context, { x: -14, y: 18 }, 0.62, () => {
    outlineShade(context, corners, 8, 0.6);
    const trace = () => {
      traceLine(context, corners, 0, true);
    };
    within(context, trace, () => {
      const area = { left: -half * 1.1, top: -half * 1.1, wide: half * 2.2, high: half * 2.2 };
      const wide = {
        ...CLOTH,
        period: 44,
        bands: CLOTH.bands.map((band) => ({ ...band, width: 22 })),
      };
      paintStripes(context, area, wide);
      paintWeave(context, random, area, 5, 0.9);
      stroke(context, hsl(212, 30, 80, 0.4), 3, () => {
        traceLine(
          context,
          corners.map((point) => ({ x: point.x * 0.95, y: point.y * 0.95 })),
          0,
          true,
        );
      });
      // The napkin is on the floor, far below the lid: it is in the shade of the basket.
      context.fillStyle = hsl(222, 40, 6, 0.46);
      context.fillRect(area.left, area.top, area.wide, area.high);
    });
  });
}

/** A corkscrew that she uses as a drill: its handle of wood, and its spiral of steel. The reach is 60. */
export function paintCorkscrew(context: Context, center: Point, turn: number): void {
  const spiral = Array.from({ length: 49 }, (_, step) => ({
    x: step * 1.25 - 4,
    y: Math.sin((step / 48) * FULL * 4.5) * 6.4 * Math.min(1, (49 - step) / 9),
  }));
  at(context, center, turn, () => {
    for (const [by, wide, color] of [
      [4, 4.6, SHADE(0.45)],
      [0, 3.8, toneColor(STEEL, -16)],
      [-0.7, 1.5, toneColor(STEEL, 22)],
    ] as const) {
      stroke(context, color, wide, () => {
        context.moveTo(-30, by);
        context.lineTo(-4, by);
        traceLine(
          context,
          spiral.map((point) => ({ x: point.x + by * 0.5, y: point.y + by })),
          0,
        );
      });
    }
    fill(context, SHADE(0.5), () => {
      context.roundRect(-38, -26, 16, 62, 8);
    });
    const wood = context.createLinearGradient(-42, 0, -26, 0);
    wood.addColorStop(0, hsl(18, 42, 44));
    wood.addColorStop(0.5, hsl(16, 44, 32));
    wood.addColorStop(1, hsl(14, 46, 18));
    fill(context, wood, () => {
      context.roundRect(-42, -31, 16, 62, 8);
    });
    stroke(context, hsl(14, 46, 12, 0.6), 1.4, () => {
      for (const y of [-22, -19, 19, 22]) {
        context.moveTo(-41, y);
        context.lineTo(-27, y);
      }
    });
  });
}

/**
 * The lid of a jam jar, upside down, as a tray for small parts: its rim with lugs, and in it screws, nuts, beads and a
 * cherry stone.
 */
export function paintJarLid(context: Context, center: Point, radius: number): void {
  const random = cosmeticRandom(9173);
  const tone: Tone = { hue: 152, saturation: 30, lightness: 32 };
  at(context, center, 0, () => {
    fill(context, SHADE(0.5), () => {
      traceOval(context, { x: 5, y: 7 }, radius * 1.02, radius * 1.02, 0, 0);
    });
    fill(context, toneColor(tone, 8), () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    });
    stroke(context, toneColor(tone, 26, 0.7), 1.6, () => {
      context.arc(0, 0, radius - 1.6, Math.PI * 0.95, Math.PI * 1.6);
    });
    fill(
      context,
      glow(context, { x: radius * 0.4, y: radius * 0.45 }, 0, radius * 1.6, [
        hsl(42, 10, 66),
        hsl(40, 10, 50),
        hsl(36, 12, 26),
      ]),
      () => {
        traceOval(context, ORIGIN, radius * 0.88, radius * 0.88, 0, 0);
      },
    );
    stroke(context, SHADE(0.5), 3, () => {
      context.arc(0.5, 0.5, radius * 0.86, Math.PI * 0.9, Math.PI * 1.65);
    });
    for (let part = 0; part < 11; part++) {
      const place = away(ORIGIN, part * 2.4, radius * (0.14 + 0.055 * part));
      const turn = random() * FULL;
      const kind = part % 4;
      at(context, place, turn, () => {
        fill(context, SHADE(0.4), () => {
          traceOval(context, { x: 1.4, y: 1.8 }, 5, 4, 0, 0);
        });
        if (kind === 0) {
          stroke(context, toneColor(STEEL, 4), 2.6, () => {
            context.moveTo(-6, 0);
            context.lineTo(6, 0);
          });
          fill(context, toneColor(STEEL, 20), () => {
            traceOval(context, { x: -7, y: 0 }, 3.2, 3.2, 0, 0);
          });
          return;
        }
        const bead = kind === 1 ? STEEL : pick(random, [LEATHER, tone, CLOTH.base], STEEL);
        fill(
          context,
          glow(context, { x: -1.5, y: -1.5 }, 0, 7, [toneColor(bead, 22), toneColor(bead, -8)]),
          () => {
            traceOval(context, ORIGIN, 4.4, 4.4, 0, 0);
          },
        );
        fill(context, SHADE(0.85), () => {
          traceOval(context, ORIGIN, 1.6, 1.6, 0, 0);
        });
      });
    }
  });
}

/** Two cubes of sugar, one half used: white, with grains that fell off. The reach is 26. */
export function paintSugar(context: Context, center: Point): void {
  const random = cosmeticRandom(9174);
  const tone: Tone = { hue: 210, saturation: 12, lightness: 74 };
  fill(context, toneColor(tone, 2, 0.8), () => {
    for (let grain = 0; grain < 46; grain++) {
      const place = away(center, random() * FULL, between(random, 12, 27));
      traceOval(context, place, between(random, 0.6, 1.4), 1, 0, 0);
    }
  });
  for (const [x, y, turn, size] of [
    [8, -5, 0.5, 10],
    [-8, 6, -0.2, 9],
  ] as const) {
    at(context, { x: center.x + x, y: center.y + y }, turn, () => {
      for (const [by, grow, color] of [
        [4, 0, SHADE(0.5)],
        [2.4, 0, toneColor(tone, -26)],
        [0, 0, toneColor(tone, 4)],
        [0, -2.5, toneColor(tone, 12)],
      ] as const) {
        fill(context, color, () => {
          const half = size + grow;
          context.roundRect(-half + by, -half + by, half * 2, half * 2, 2.5);
        });
      }
      fill(context, toneColor(tone, -16, 0.6), () => {
        for (let pore = 0; pore < 12; pore++) {
          const place = { x: between(random, -7, 7), y: between(random, -7, 7) };
          traceOval(context, place, 0.9, 0.7, 0, 0);
        }
      });
    });
  }
}

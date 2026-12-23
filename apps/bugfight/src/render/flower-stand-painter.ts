import { ORIGIN, type Context, type Random } from "./cellar-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  fill,
  FULL,
  glow,
  stroke,
  traceBlade,
  traceBlob,
  traceLine,
  traceOval,
} from "./paint-canvas.ts";
import {
  away,
  between,
  blade,
  blob,
  fan,
  heartLeaf,
  hsl,
  leafVeins,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { at, within } from "./picnic-form-kit.ts";
import { seedSpiral } from "./sunflower-shapes.ts";

/**
 * The pictures of the giant sunflower of the workshops in chapter 7 (the kind "flower" of `mound-painter.ts`), from above:
 * its disc of ripe seeds carries the bench of the mechanic, and two rings of petals lie around it, a little lower. Its
 * leaves are far under them. A small sack of seeds, a drop of honey, a feather and some loose seeds are on the disc, and
 * next to the sack is a patch of empty cells: there the seeds came from. The field has light from the morning to the
 * evening: the picture has only a soft light from the top left, and no color of a time of the day. The gold of the petals is
 * a dull ochre: only the pollen is a bright yellow.
 */

/** The petals, near the disc and at their tips. */
export const FLOWER_PETAL: Tone = { hue: 36, saturation: 62, lightness: 38 };
/** The seeds of the disc, and the pale empty cells. */
export const FLOWER_SEED: Tone = { hue: 26, saturation: 32, lightness: 15 };
export const FLOWER_CELL: Tone = { hue: 38, saturation: 32, lightness: 48 };
export const FLOWER_GREEN: Tone = { hue: 84, saturation: 34, lightness: 22 };
/** The linen of the sack. */
export const FLOWER_LINEN: Tone = { hue: 34, saturation: 24, lightness: 56 };
/** The honey: a deep amber, much darker than the pollen. */
export const FLOWER_HONEY: Tone = { hue: 28, saturation: 72, lightness: 32 };

const shade = (alpha: number) => hsl(24, 60, 4, alpha);

/** The picture of a ring of petals reaches this far from the middle of the flower. */
export const PETALS_REACH = 330;

/** The edge of the disc is nearly a circle, with small bumps: the outer seeds. `angle` is in the picture (y down). */
export function flowerEdge(angle: number): number {
  return 1 + 0.008 * Math.sin(3 * angle + 0.9) + 0.005 * Math.sin(34 * angle);
}

const ring = (context: Context, radius: number) => () => {
  const corners = 180;
  for (let corner = 0; corner <= corners; corner++) {
    const angle = (corner / corners) * FULL;
    const point = away(ORIGIN, angle, radius * flowerEdge(angle));
    if (corner === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
};

/** One ring of large petals with folds, for both rings of the flower. The disc (its `radius`) lies on their inner ends. */
export function paintFlowerPetals(context: Context, radius: number): void {
  const random = cosmeticRandom(9311);
  const petals = fan(random, 24, 0.45).map((angle) => {
    const long = between(random, 92, 128);
    const base = away(ORIGIN, angle, radius * 0.9);
    return {
      ...{ angle, long, base },
      shape: blade(base, angle, long, 24, between(random, 46, 58), between(random, -16, 16)),
    };
  });
  for (const { angle, long, base, shape } of petals) {
    // The petals at the top left are in the light.
    const lit = -5 * Math.sin(angle + Math.PI / 4);
    // The soft shade of the petal on the next one.
    for (const by of [3, 6, 9]) {
      fill(context, shade(0.09), () => {
        context.save();
        context.translate(by, by * 1.2);
        traceBlade(context, shape, 0);
        context.restore();
      });
    }
    const reach = radius * 0.9 + long;
    fill(
      context,
      glow(context, ORIGIN, 0, reach, [
        toneColor(FLOWER_PETAL, -20),
        toneColor(FLOWER_PETAL, -20),
        toneColor({ ...FLOWER_PETAL, hue: 28 }, -17 + lit),
        toneColor(FLOWER_PETAL, lit - 2),
        toneColor({ ...FLOWER_PETAL, hue: 40 }, 6 + lit),
      ]),
      () => {
        traceBlade(context, shape, 0);
      },
    );
    within(
      context,
      () => {
        traceBlade(context, shape, 0);
      },
      () => {
        // Long folds along the petal: a dark one and a light one, side by side.
        const side = { x: -Math.sin(angle), y: Math.cos(angle) };
        for (const off of [-13, -4, 5, 14]) {
          const from = { x: base.x + side.x * off * 0.7, y: base.y + side.y * off * 0.7 };
          const to = away(from, angle + off * 0.004, long * 0.86);
          stroke(context, hsl(26, 62, 18, 0.2), 4, () => {
            traceLine(context, [from, to], 0);
          });
          stroke(context, hsl(42, 58, 62, 0.13), 3, () => {
            traceLine(
              context,
              [from, to].map(({ x, y }) => ({ x: x - side.x * 4, y: y - side.y * 4 })),
              0,
            );
          });
        }
        // The side that faces the bottom right falls into the shade.
        const dark = context.createLinearGradient(
          ...([base.x - side.x * 28, base.y - side.y * 28] as const),
          ...([base.x + side.x * 28, base.y + side.y * 28] as const),
        );
        const right = side.x + side.y > 0;
        dark.addColorStop(right ? 1 : 0, shade(0.32));
        dark.addColorStop(0.45, shade(0));
        dark.addColorStop(right ? 0 : 1, shade(0));
        fill(context, dark, () => {
          traceBlade(context, shape, 0);
        });
      },
    );
  }
  // The shade of the thick disc on the petals: larger at its bottom right.
  for (let step = 0; step < 8; step++) {
    fill(context, shade(0.09), () => {
      const grow = radius * (1.02 + step * 0.022);
      traceOval(context, { x: 6 + step, y: 8 + step }, grow, grow, 0, 0);
    });
  }
}

/** The disc: a low dome of ripe seeds in their two sets of spirals. `patch`: the place of the empty cells. */
export function paintFlowerDisc(
  context: Context,
  random: Random,
  radius: number,
  reach: number,
  patch: Point,
): void {
  fill(context, toneColor(FLOWER_SEED, -4), () => {
    context.rect(-reach, -reach, reach * 2, reach * 2);
  });
  const edge = ring(context, radius);
  fill(
    context,
    glow(context, ORIGIN, 0, radius, [
      hsl(62, 26, 22),
      hsl(40, 26, 18),
      toneColor(FLOWER_SEED, -5),
      toneColor(FLOWER_SEED, -8),
    ]),
    edge,
  );
  within(context, edge, () => {
    const seeds = seedSpiral(ORIGIN, radius * 1.01, 1150, 0.7);
    for (const { center, angle, part } of seeds) {
      const long = 3.4 + 2.6 * part;
      const wide = 2 + 1.6 * part;
      const far = Math.hypot(center.x - patch.x, (center.y - patch.y) * 1.15);
      if (far < 44 + 8 * Math.sin(angle * 3)) {
        // An empty cell: pale, with a dark hollow.
        fill(context, toneColor(FLOWER_CELL, 8 + between(random, -5, 5)), () => {
          traceOval(context, center, long * 1.04, wide * 1.2, angle, 0);
        });
        fill(context, toneColor(FLOWER_CELL, -20), () => {
          traceOval(context, center, long * 0.66, wide * 0.76, angle, 0);
        });
        continue;
      }
      // The young seeds in the middle are green, the ripe ones dark, with a pale stripe.
      const young = Math.max(1 - part / 0.42, 0);
      fill(
        context,
        hsl(26 + 34 * young, 32, 18 + 7 * young + between(random, 0, 7) + 3 * part),
        () => {
          traceOval(context, center, long, wide, angle, 0);
        },
      );
      if (part < 0.3) continue;
      stroke(context, hsl(37, 40, 60, 0.6), 1, () => {
        traceLine(context, [away(center, angle, -long * 0.5), away(center, angle, long * 0.7)], 0);
      });
    }
    // The dome: a soft light at its top left, and shade at its edge at the bottom right.
    fill(
      context,
      glow(context, { x: -radius * 0.42, y: -radius * 0.46 }, 0, radius * 1.65, [
        hsl(40, 50, 76, 0.2),
        hsl(38, 40, 60, 0.08),
        shade(0.04),
        shade(0.42),
      ]),
      edge,
    );
    // The edge bends down to the petals.
    for (let step = 0; step < 4; step++) stroke(context, shade(0.12), 4 + step * 5, edge);
  });
}

/** The leaves of the flower far under it, and the shade of the flower on them. `foot` is the radius of the foot. */
export function paintFlowerFoot(context: Context, foot: number): void {
  const random = cosmeticRandom(9327);
  for (const angle of [0.45, 1.75, 2.9, 4.1, 5.35]) {
    const base = away(ORIGIN, angle, foot * 0.25);
    const long = foot * between(random, 0.98, 1.14);
    const wide = long * 0.78;
    const outline = heartLeaf(random, base, angle, long, wide, between(random, -18, 18), 44);
    for (const by of [6, 12, 18]) {
      fill(context, shade(0.12), () => {
        traceLine(
          context,
          outline.map(({ x, y }) => ({ x: x + by, y: y + by * 1.2 })),
          0,
          true,
        );
      });
    }
    fill(
      context,
      glow(context, ORIGIN, 0, foot * 1.35, [
        toneColor(FLOWER_GREEN, -14),
        toneColor(FLOWER_GREEN, -7),
        toneColor(FLOWER_GREEN, 5),
      ]),
      () => {
        traceLine(context, outline, 0, true);
      },
    );
    const veins = leafVeins(base, angle, long, wide, 0, 6);
    stroke(context, toneColor(FLOWER_GREEN, 14, 0.5), 5, () => {
      traceLine(context, veins.middle, 0);
    });
    stroke(context, toneColor(FLOWER_GREEN, 12, 0.32), 2.6, () => {
      for (const vein of veins.sides) traceLine(context, vein, 0);
    });
  }
  // The shade of the flower: dark in the middle, softer to its edge.
  fill(
    context,
    glow(context, { x: 26, y: 32 }, 0, foot * 1.12, [
      shade(0.8),
      shade(0.72),
      shade(0.45),
      shade(0),
    ]),
    () => {
      traceOval(context, { x: 26, y: 32 }, foot * 1.12, foot * 1.12, 0, 0);
    },
  );
}

/** One loose striped seed along +x, `size` long to each side, with its shade. */
export function paintLooseSeed(context: Context, size: number): void {
  const trace = () => {
    context.moveTo(size, 0);
    context.bezierCurveTo(
      size * 0.5,
      -size * 0.42,
      -size * 0.5,
      -size * 0.6,
      -size * 0.9,
      -size * 0.2,
    );
    context.bezierCurveTo(-size * 1.05, 0, -size * 1.05, 0, -size * 0.9, size * 0.2);
    context.bezierCurveTo(-size * 0.5, size * 0.6, size * 0.5, size * 0.42, size, 0);
    context.closePath();
  };
  for (const by of [1.4, 2.8]) {
    context.save();
    context.translate(by, by);
    fill(context, shade(0.26), trace);
    context.restore();
  }
  fill(context, toneColor(FLOWER_SEED, -3), trace);
  within(context, trace, () => {
    stroke(context, hsl(38, 40, 72, 0.9), size * 0.11, () => {
      for (const side of [-1, 0, 1]) {
        context.moveTo(-size, side * size * 0.24);
        context.quadraticCurveTo(0, side * size * 0.4, size, 0);
      }
    });
    fill(
      context,
      glow(context, { x: -size * 0.2, y: -size * 0.3 }, 0, size * 1.2, [
        hsl(40, 40, 86, 0.26),
        shade(0),
        shade(0.34),
      ]),
      trace,
    );
  });
}

/** A small open sack of linen, full of striped seeds, around its own middle. Its reach is about 32. */
export function paintSeedSack(context: Context, random: Random): void {
  const body = blob(random, ORIGIN, 29, 0.1, 11);
  for (const by of [3, 6, 9]) {
    fill(context, shade(0.16), () => {
      traceBlob(
        context,
        body.map(({ x, y }) => ({ x: x + by, y: y + by * 1.1 })),
        0,
      );
    });
  }
  fill(
    context,
    glow(context, { x: -10, y: -12 }, 0, 44, [
      toneColor(FLOWER_LINEN, 8),
      toneColor(FLOWER_LINEN, -4),
      toneColor(FLOWER_LINEN, -26),
    ]),
    () => {
      traceBlob(context, body, 0);
    },
  );
  // Folds from the opening to the edge.
  stroke(context, toneColor(FLOWER_LINEN, -24, 0.45), 1.8, () => {
    for (const angle of fan(random, 11, 0.6)) {
      traceLine(context, [away(ORIGIN, angle, 19), away(ORIGIN, angle + 0.12, 27)], 0);
    }
  });
  // The rolled rim, and the seeds in it.
  fill(context, toneColor(FLOWER_LINEN, -34), () => {
    traceOval(context, ORIGIN, 19, 18, 0, 0);
  });
  within(
    context,
    () => {
      traceOval(context, ORIGIN, 18, 17, 0, 0);
    },
    () => {
      for (let index = 0; index < 20; index++) {
        const place = away(ORIGIN, random() * FULL, 17 * Math.sqrt(random()));
        at(context, place, random() * FULL, () => {
          paintLooseSeed(context, 8);
        });
      }
    },
  );
  stroke(context, toneColor(FLOWER_LINEN, 10), 4.4, () => {
    traceOval(context, ORIGIN, 19.5, 18.5, 0, 0);
  });
  stroke(context, toneColor(FLOWER_LINEN, -20, 0.5), 1.4, () => {
    traceOval(context, { x: 0.8, y: 1 }, 21.6, 20.6, 0, 0);
  });
  // A cord hangs out of the hem.
  stroke(context, hsl(22, 34, 26), 2, () => {
    context.moveTo(-17, 12);
    context.quadraticCurveTo(-30, 14, -27, 25);
  });
}

/** A drop of honey: thick and deep amber, with a soft gleam. Around its own middle, `size` large. */
export function paintHoneyDrop(context: Context, size: number): void {
  fill(context, shade(0.3), () => {
    traceOval(context, { x: 2, y: 2.6 }, size * 1.05, size * 0.98, 0.3, 0);
  });
  fill(
    context,
    glow(context, { x: size * 0.4, y: size * 0.42 }, 0, size * 1.5, [
      toneColor(FLOWER_HONEY, 13),
      toneColor(FLOWER_HONEY, 0),
      toneColor(FLOWER_HONEY, -16),
    ]),
    () => {
      traceOval(context, ORIGIN, size, size * 0.92, 0.3, 0);
    },
  );
  fill(context, hsl(40, 40, 90, 0.72), () => {
    traceOval(context, { x: -size * 0.36, y: -size * 0.4 }, size * 0.27, size * 0.15, -0.7, 0);
  });
}

/** A small barred feather of a sparrow along +x, about 46 to each side. */
export function paintFeather(context: Context, random: Random): void {
  const vane = () => {
    context.moveTo(-26, 0);
    context.bezierCurveTo(-18, -17, 22, -18, 46, -3);
    context.bezierCurveTo(26, 13, -14, 13, -26, 0);
    context.closePath();
  };
  for (const by of [2, 4, 6]) {
    context.save();
    context.translate(by, by * 1.2);
    fill(context, shade(0.13), vane);
    context.restore();
  }
  fill(
    context,
    glow(context, { x: 0, y: -8 }, 0, 56, [hsl(32, 22, 66), hsl(28, 24, 46), hsl(24, 28, 30)]),
    vane,
  );
  within(context, vane, () => {
    stroke(context, hsl(24, 32, 22, 0.5), 5, () => {
      for (const x of [-12, 4, 20, 36]) {
        context.moveTo(x, 0);
        context.lineTo(x - 9, -18);
        context.moveTo(x, 0);
        context.lineTo(x - 9, 18);
      }
    });
    stroke(context, hsl(34, 24, 80, 0.3), 0.8, () => {
      for (let x = -24; x < 46; x += 2.6) {
        context.moveTo(x, 0);
        context.lineTo(x - 8 + random() * 2, -18);
        context.moveTo(x, 0);
        context.lineTo(x - 8 + random() * 2, 18);
      }
    });
  });
  stroke(context, hsl(36, 24, 80), 1.7, () => {
    context.moveTo(-44, 3);
    context.quadraticCurveTo(-8, 1, 44, -3);
  });
}

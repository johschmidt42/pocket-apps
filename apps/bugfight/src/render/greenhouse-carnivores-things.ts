import { pitcherMouth, ringPlaces, rosetteLeaves } from "./greenhouse-form-shapes.ts";
import { ORIGIN, shade, softShade, type Context, type Random } from "./greenhouse-form-kit.ts";
import { fill, FULL, glow, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The plants of the bench of the carnivorous plants, each painted from above around its own middle: tall pitcher plants
 * (open tubes with a hood), low pitchers that lie in a rosette, sundews with sticky drops, and small Venus fly traps (only
 * decor: the large fly traps of the fight are other figures). Their reds are a dull wine red, dark: never pink (the enemy
 * shots are pink).
 */

/** The green of the pitchers, a little yellow, and the dull wine red of their veins. */
const PITCHER: Tone = { hue: 82, saturation: 26, lightness: 34 };
const VEIN: Tone = { hue: 356, saturation: 34, lightness: 27 };

/** One tall pitcher, seen from above at `at`: the open tube, its rolled rim, the dark throat, the hood over its back. */
function paintTube(context: Context, at: Point, radius: number, angle: number, tone: Tone): void {
  const { rim, hood } = pitcherMouth(radius, angle);
  const moved = (points: Point[], by = 0) =>
    points.map(({ x, y }) => ({ x: at.x + x + by * 0.7, y: at.y + y + by }));
  fill(context, shade(0.35), () => {
    traceLine(context, moved(rim, radius * 0.5), 0, true);
  });
  // The wall of the tube: a ring of green around the mouth, lit at the top left.
  fill(
    context,
    glow(context, { x: at.x - radius * 0.5, y: at.y - radius * 0.5 }, 0, radius * 2.4, [
      toneColor(tone, 8),
      toneColor(tone, -6),
    ]),
    () => {
      traceLine(context, moved(rim.map(({ x, y }) => ({ x: x * 1.18, y: y * 1.18 }))), 0, true);
    },
  );
  // The throat: deep and dark.
  fill(
    context,
    glow(context, { x: at.x + radius * 0.15, y: at.y + radius * 0.15 }, 0, radius, [
      hsl(10, 40, 6),
      hsl(354, 32, 14),
      toneColor(VEIN, -4),
    ]),
    () => {
      traceLine(context, moved(rim.map(({ x, y }) => ({ x: x * 0.86, y: y * 0.86 }))), 0, true);
    },
  );
  // The rolled rim, with fine red stripes across it.
  stroke(context, toneColor(tone, 10, 0.8), radius * 0.16, () => {
    traceLine(context, moved(rim.map(({ x, y }) => ({ x: x * 1.02, y: y * 1.02 }))), 0, true);
  });
  stroke(context, toneColor(VEIN, 0, 0.7), radius * 0.04, () => {
    for (let stripe = 0; stripe < 20; stripe++) {
      const point = rim[(stripe * 6) % rim.length] ?? ORIGIN;
      const inner = { x: at.x + point.x * 0.92, y: at.y + point.y * 0.92 };
      const outer = { x: at.x + point.x * 1.1, y: at.y + point.y * 1.1 };
      context.moveTo(inner.x, inner.y);
      context.lineTo(outer.x, outer.y);
    }
  });
  // The hood: a wavy flap that stands over the back of the mouth, with a net of red veins.
  fill(context, shade(0.3), () => {
    traceLine(context, moved(hood, radius * 0.25), 0, true);
  });
  fill(
    context,
    glow(context, { x: at.x - radius * 0.6, y: at.y - radius * 0.6 }, 0, radius * 2, [
      toneColor(tone, 12),
      toneColor(tone, 0),
    ]),
    () => {
      traceLine(context, moved(hood), 0, true);
    },
  );
  stroke(context, toneColor(VEIN, 2, 0.75), radius * 0.05, () => {
    const back = {
      x: at.x - radius * 0.55 * Math.cos(angle),
      y: at.y - radius * 0.55 * Math.sin(angle),
    };
    for (const point of moved(hood).filter((_, index) => index % 2 === 0)) {
      context.moveTo(back.x, back.y);
      context.quadraticCurveTo(
        (back.x + point.x) / 2 + 2,
        (back.y + point.y) / 2 - 2,
        point.x,
        point.y,
      );
    }
  });
}

/** A clump of tall pitcher plants around (0, 0): `count` tubes of different sizes, the hoods all to one side. */
export function paintPitchers(
  context: Context,
  random: Random,
  size: number,
  count: number,
): Point[] {
  const tubes = Array.from({ length: count }, (_, index) => ({
    at: index === 0 ? ORIGIN : away(ORIGIN, random() * FULL, size * Math.sqrt(random())),
    radius: between(random, 16, 30),
  }));
  tubes.sort((one, other) => one.at.y - other.at.y);
  softShade(context, size * 1.1, size, size * 0.15, 0.4);
  const facing = between(random, 0.4, 1.2);
  for (const { at, radius } of tubes) {
    const tone = {
      ...PITCHER,
      hue: PITCHER.hue + between(random, -10, 10),
      lightness: PITCHER.lightness + between(random, -3, 3),
    };
    paintTube(context, at, radius, facing + between(random, -0.4, 0.4), tone);
  }
  return tubes.map(({ at }) => at);
}

/**
 * A rosette of low pitchers that lie on the moss around (0, 0), as the purple pitcher plant grows: fat curved tubes with a
 * wide mouth at their outer end and a ruffled hood, green with a net of wine red veins.
 */
export function paintLowPitchers(context: Context, random: Random, size: number): void {
  softShade(context, size, size, size * 0.12, 0.45);
  for (const { angle, length, width } of rosetteLeaves(random, 6, 1, size, size * 0.42)) {
    const mouth = away(ORIGIN, angle, length * 0.78);
    const tube = (by: number, grow: number) => () => {
      const left = away(ORIGIN, angle + 0.3, length * 0.4);
      const right = away(ORIGIN, angle - 0.3, length * 0.4);
      context.moveTo(left.x + by, left.y + by);
      context.quadraticCurveTo(mouth.x + by, mouth.y + by, right.x + by, right.y + by);
      context.lineTo(by, by);
      context.closePath();
      traceOval(
        context,
        { x: mouth.x + by, y: mouth.y + by },
        (width / 2) * grow,
        (width / 2.6) * grow,
        angle + Math.PI / 2,
        0,
      );
    };
    fill(context, shade(0.35), tube(6, 1.05));
    const sun = Math.cos(angle + 2.36);
    fill(context, toneColor(PITCHER, -2 + 4 * sun), tube(0, 1));
    stroke(context, toneColor(VEIN, 0, 0.7), 1.6, () => {
      for (let vein = 0; vein < 6; vein++) {
        const from = away(
          ORIGIN,
          angle + between(random, -0.2, 0.2),
          length * between(random, 0.1, 0.3),
        );
        const to = away(mouth, angle + Math.PI / 2 + between(random, -1.2, 1.2), width * 0.4);
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(
          (from.x + to.x) / 2 + between(random, -6, 6),
          (from.y + to.y) / 2,
          to.x,
          to.y,
        );
      }
    });
    fill(
      context,
      glow(context, mouth, 0, width * 0.4, [hsl(8, 40, 6), toneColor(VEIN, -6)]),
      () => {
        traceOval(context, mouth, width * 0.32, width * 0.24, angle + Math.PI / 2, 0);
      },
    );
    // The ruffled hood stands up at the outer side of the mouth.
    fill(context, toneColor(VEIN, 6, 0.9), () => {
      const hood = away(mouth, angle, width * 0.3);
      traceOval(context, hood, width * 0.42, width * 0.16, angle + Math.PI / 2, 0);
    });
  }
}

/** The leaves of the sundews: green at the stalk, red where the sticky hairs grow. */
const SUNDEW: Tone = { hue: 90, saturation: 24, lightness: 30 };
const TENTACLE: Tone = { hue: 2, saturation: 40, lightness: 32 };

/**
 * A sundew from above around (0, 0): a flat rosette of spoon shaped leaves, each covered with red hairs, and on each hair
 * a small drop of sticky dew. The drops are small and faint: they must not look like pollen.
 */
export function paintSundew(context: Context, random: Random, size: number): void {
  const leaves = rosetteLeaves(random, 10, 2, size, size * 0.3);
  fill(context, shade(0.3), () => {
    traceOval(context, { x: size * 0.1, y: size * 0.14 }, size * 1.05, size, 0, 0);
  });
  const blades: { at: Point; radius: number }[] = [];
  stroke(context, toneColor(SUNDEW, -4), size * 0.06, () => {
    for (const { angle, length } of leaves) {
      const tip = away(ORIGIN, angle, length * 0.72);
      context.moveTo(0, 0);
      context.lineTo(tip.x, tip.y);
      blades.push({
        at: away(ORIGIN, angle, length * 0.78),
        radius: size * between(random, 0.16, 0.22),
      });
    }
  });
  for (const { at, radius } of blades) {
    fill(
      context,
      glow(context, at, 0, radius * 1.2, [toneColor(TENTACLE, 4), toneColor(SUNDEW, -2)]),
      () => {
        traceOval(context, at, radius, radius * 0.9, 0, 0);
      },
    );
  }
  // The hairs at the edge of each blade, with the drops on them.
  const hairs = blades.flatMap(({ at, radius }) =>
    ringPlaces(random, 11, radius * 1.08, random() * FULL, 0.2).map((point) => ({
      x: at.x + point.x,
      y: at.y + point.y,
    })),
  );
  fill(context, toneColor(TENTACLE, 0), () => {
    for (const point of hairs) traceOval(context, point, size * 0.035, size * 0.035, 0, 0);
  });
  fill(context, hsl(70, 16, 78, 0.5), () => {
    for (const point of hairs)
      traceOval(
        context,
        { x: point.x - size * 0.012, y: point.y - size * 0.012 },
        size * 0.018,
        size * 0.018,
        0,
        0,
      );
  });
}

/**
 * A small Venus fly trap from above around (0, 0): flat green stalks in a rosette, each with an open trap at its end: two
 * lobes, dull red inside, with a fringe of stiff pale bristles. Only decor.
 */
export function paintFlyTrap(context: Context, random: Random, size: number): void {
  const leaves = rosetteLeaves(random, 6, 1, size, size * 0.28);
  fill(context, shade(0.3), () => {
    traceOval(context, { x: size * 0.1, y: size * 0.14 }, size * 1.1, size, 0, 0);
  });
  const green: Tone = { hue: 96, saturation: 30, lightness: 30 };
  for (const { angle, length, width } of leaves) {
    // The flat, winged stalk.
    fill(context, toneColor(green, -2), () => {
      const left = away(away(ORIGIN, angle, length * 0.5), angle + Math.PI / 2, width * 0.3);
      const right = away(away(ORIGIN, angle, length * 0.5), angle - Math.PI / 2, width * 0.3);
      const end = away(ORIGIN, angle, length * 0.58);
      context.moveTo(0, 0);
      context.quadraticCurveTo(left.x, left.y, end.x, end.y);
      context.quadraticCurveTo(right.x, right.y, 0, 0);
    });
    const hinge = away(ORIGIN, angle, length * 0.76);
    for (const sign of [-1, 1]) {
      const lobe = away(hinge, angle + (sign * Math.PI) / 2, width * 0.34);
      fill(context, toneColor(green, 4), () => {
        traceOval(context, lobe, length * 0.2, width * 0.36, angle, 0);
      });
      fill(
        context,
        glow(context, lobe, 0, width * 0.4, [toneColor(VEIN, 6), toneColor(VEIN, -2)]),
        () => {
          traceOval(
            context,
            { x: (lobe.x + hinge.x) / 2, y: (lobe.y + hinge.y) / 2 },
            length * 0.15,
            width * 0.22,
            angle,
            0,
          );
        },
      );
      stroke(context, hsl(70, 20, 58, 0.75), 1, () => {
        for (let bristle = 0; bristle < 9; bristle++) {
          const around = angle + (sign * Math.PI) / 2 + ((bristle - 4) / 4) * 1.2;
          const root = away(lobe, around, width * 0.34);
          const tip = away(root, around, size * 0.08);
          context.moveTo(root.x, root.y);
          context.lineTo(tip.x, tip.y);
        }
      });
    }
  }
}

/** The water tray: black plastic, with dark water in it, and the light of the glass in the water. */
export function paintWaterTray(context: Context, random: Random, wide: number, high: number): void {
  softShade(context, wide * 0.52, high * 0.52, 12, 0.5);
  fill(context, hsl(200, 8, 12), () => {
    context.roundRect(-wide / 2, -high / 2, wide, high, 14);
  });
  fill(
    context,
    glow(context, { x: -wide * 0.2, y: -high * 0.2 }, 0, wide, [hsl(170, 22, 16), hsl(180, 26, 9)]),
    () => {
      context.roundRect(-wide / 2 + 12, -high / 2 + 12, wide - 24, high - 24, 8);
    },
  );
  fill(context, hsl(150, 16, 70, 0.08), () => {
    traceOval(context, { x: -wide * 0.12, y: -high * 0.18 }, wide * 0.32, high * 0.06, -0.5, 0);
  });
  // Some moss that floats on the water.
  fill(context, hsl(92, 28, 26, 0.85), () => {
    for (let bit = 0; bit < 14; bit++) {
      const at = { x: between(random, -0.42, 0.42) * wide, y: between(random, -0.42, 0.42) * high };
      traceOval(context, at, between(random, 4, 9), between(random, 3, 6), random() * 3, 0);
    }
  });
  stroke(context, hsl(200, 8, 22, 0.6), 3, () => {
    context.moveTo(-wide / 2 + 3, high / 2 - 14);
    context.lineTo(-wide / 2 + 3, -high / 2 + 3);
    context.lineTo(wide / 2 - 14, -high / 2 + 3);
  });
}

/** A square pot of black plastic, full of moss, that stands in the water of the tray. */
export function paintSquarePot(context: Context, random: Random, size: number): void {
  fill(context, shade(0.45), () => {
    context.rect(-size / 2 + 6, -size / 2 + 8, size, size);
  });
  fill(context, hsl(200, 8, 14), () => {
    context.roundRect(-size / 2, -size / 2, size, size, 6);
  });
  fill(context, hsl(88, 26, 24), () => {
    context.roundRect(-size / 2 + 7, -size / 2 + 7, size - 14, size - 14, 4);
  });
  fill(context, hsl(92, 28, 32, 0.8), () => {
    for (let tuft = 0; tuft < 22; tuft++) {
      traceOval(
        context,
        { x: between(random, -0.38, 0.38) * size, y: between(random, -0.38, 0.38) * size },
        4,
        4,
        0,
        0,
      );
    }
  });
}

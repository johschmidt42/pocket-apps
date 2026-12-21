import {
  ribAngles,
  ribbedOutline,
  ringPlaces,
  rosetteLeaves,
  strapLeaf,
} from "./greenhouse-form-shapes.ts";
import { ORIGIN, shade, softShade, type Context, type Random } from "./greenhouse-form-kit.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";

/**
 * The plants of the cactus house, each painted from above around its own middle: round barrel cacti with their ribs and
 * rings of spines, agaves as large rosettes of thick leaves, prickly pears with flat pads, and small clusters of
 * pincushion cacti. Their colors are dull, a gray green and a blue gray green: nothing is bright blue. The spines are a
 * pale straw, not golden (the pollen is golden).
 */

/** The bodies of the barrel cacti: a dull gray green, some a little blue. */
export const CACTUS_GREENS: Tone[] = [
  { hue: 128, saturation: 20, lightness: 27 },
  { hue: 150, saturation: 18, lightness: 26 },
  { hue: 110, saturation: 20, lightness: 28 },
];
/** The spines: a pale straw, dull. */
const SPINE: Tone = { hue: 44, saturation: 28, lightness: 64 };

/** Paints the spines of one areole at `at`: a few thin lines that stand out in a star, and the woolly dot under them. */
function spinesAt(context: Context, places: Point[], size: number, turn: number): void {
  stroke(context, toneColor(SPINE, -6, 0.75), Math.max(size * 0.07, 0.8), () => {
    for (const at of places) {
      for (let spine = 0; spine < 5; spine++) {
        const angle = turn + (spine / 5) * FULL + at.x * 0.01;
        const tip = away(at, angle, size * (spine === 0 ? 1.3 : 0.8));
        context.moveTo(at.x, at.y);
        context.lineTo(tip.x, tip.y);
      }
    }
  });
  fill(context, hsl(40, 10, 70, 0.8), () => {
    for (const at of places) traceOval(context, at, size * 0.16, size * 0.16, 0, 0);
  });
}

/**
 * Paints a barrel cactus around (0, 0): its round, ribbed body (lit at the top left, the grooves dark), the areoles with
 * their spines along each rib, and the pale wool at its crown. With `flowers`, a ring of small flowers sits on the crown.
 */
export function paintBarrel(
  context: Context,
  random: Random,
  radius: number,
  tone: Tone,
  flowers: boolean,
): void {
  const ribs = Math.round(between(random, 16, 24));
  const turn = random() * FULL;
  const outline = ribbedOutline(radius, ribs, 0.1, turn);
  softShade(context, radius, radius, radius * 0.3, 0.55);
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.9, [
      toneColor(tone, 10),
      toneColor(tone, 2),
      toneColor(tone, -9),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  // The grooves between the ribs: dark lines from the crown to the edge.
  stroke(context, toneColor(tone, -12, 0.55), Math.max(radius * 0.025, 1.2), () => {
    for (const angle of ribAngles(ribs, turn + Math.PI / ribs)) {
      context.moveTo(Math.cos(angle) * radius * 0.12, Math.sin(angle) * radius * 0.12);
      context.lineTo(Math.cos(angle) * radius * 0.92, Math.sin(angle) * radius * 0.92);
    }
  });
  // The ridges of the ribs catch the light at the side of the sun.
  stroke(context, toneColor(tone, 12, 0.35), Math.max(radius * 0.02, 1), () => {
    for (const angle of ribAngles(ribs, turn)) {
      if (Math.cos(angle + 2.36) < -0.2) continue;
      context.moveTo(Math.cos(angle) * radius * 0.15, Math.sin(angle) * radius * 0.15);
      context.lineTo(Math.cos(angle) * radius * 0.95, Math.sin(angle) * radius * 0.95);
    }
  });
  const areoles = ribAngles(ribs, turn).flatMap((angle) =>
    [0.32, 0.52, 0.72, 0.9].map((part) => away(ORIGIN, angle, radius * part)),
  );
  spinesAt(context, areoles, radius * 0.11, turn);
  // The wool of the crown, where the new spines grow.
  fill(
    context,
    glow(context, ORIGIN, 0, radius * 0.22, [hsl(40, 14, 70), hsl(40, 12, 56, 0)]),
    () => {
      traceOval(context, ORIGIN, radius * 0.22, radius * 0.22, 0, 0);
    },
  );
  if (!flowers) return;
  const petal: Tone = { hue: between(random, 14, 24), saturation: 42, lightness: 48 };
  for (const at of ringPlaces(random, 7, radius * 0.2, random() * FULL, 0.2)) {
    fill(context, toneColor(petal, -8), () => {
      for (let leaf = 0; leaf < 6; leaf++) {
        traceOval(
          context,
          away(at, (leaf / 6) * FULL, radius * 0.05),
          radius * 0.06,
          radius * 0.03,
          (leaf / 6) * FULL,
          0,
        );
      }
    });
    fill(context, toneColor(petal, 6), () => {
      traceOval(context, at, radius * 0.04, radius * 0.04, 0, 0);
    });
  }
}

/** The leaves of the agaves: a dull blue gray green with pale edges. */
const AGAVE: Tone = { hue: 168, saturation: 12, lightness: 36 };

/**
 * Paints an agave around (0, 0): two rings of thick pointed leaves. Each leaf is lighter at the side of the sun, has a
 * pale edge with small dark teeth, a dark spine at its tip, and the faint print of the leaf that was folded on it.
 */
export function paintAgave(context: Context, random: Random, radius: number): void {
  softShade(context, radius * 0.9, radius * 0.9, radius * 0.18, 0.5);
  for (const { angle, length, width } of rosetteLeaves(random, 9, 3, radius, radius * 0.3)) {
    const outline = strapLeaf(away(ORIGIN, angle, radius * 0.06), angle, length, width, 0.3);
    const sun = Math.cos(angle + 2.36);
    const tone = { ...AGAVE, lightness: AGAVE.lightness + (length / radius - 0.7) * 10 };
    fill(context, shade(0.3), () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x + 6, y: y + 9 })),
        0,
        true,
      );
    });
    fill(context, toneColor(tone, 1 + 4 * sun), () => {
      traceLine(context, outline, 0, true);
    });
    // The groove along the middle of the leaf: the side away from the sun is darker.
    fill(context, toneColor(tone, -6 + 3 * sun, 0.7), () => {
      traceLine(
        context,
        strapLeaf(away(ORIGIN, angle, radius * 0.06), angle, length * 0.9, width * 0.4, 0.3),
        0,
        true,
      );
    });
    stroke(context, toneColor(tone, 18, 0.55), 2.2, () => {
      traceLine(context, outline, 0, true);
    });
    // The print of the folded leaf: a faint pale line along the side.
    stroke(context, toneColor(tone, 12, 0.3), 2, () => {
      const from = away(away(ORIGIN, angle, length * 0.25), angle + Math.PI / 2, width * 0.22);
      const to = away(away(ORIGIN, angle, length * 0.75), angle + Math.PI / 2, width * 0.12);
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    });
    const teeth = outline.filter(
      (_, index) => index % 2 === 1 && index !== (outline.length - 1) / 2,
    );
    fill(context, hsl(24, 26, 18), () => {
      for (const at of teeth) traceOval(context, at, 2.6, 2.6, 0, 0);
      traceOval(context, away(ORIGIN, angle, length + radius * 0.05), 4, 2.5, angle, 0);
    });
  }
}

/** The pads of the prickly pears: an olive green. */
const PAD: Tone = { hue: 92, saturation: 22, lightness: 30 };

/**
 * Paints a prickly pear around (0, 0): flat oval pads that grow from each other, each with rows of woolly areoles. Some
 * pads carry a dull wine red fruit at their top.
 */
export function paintPricklyPear(context: Context, random: Random, size: number): void {
  const pads: { center: Point; long: number; angle: number }[] = [
    { center: ORIGIN, long: size, angle: random() * FULL },
  ];
  for (let pad = 1; pad < 6; pad++) {
    const parent = pads[Math.floor(random() * pads.length)] ??
      pads[0] ?? { center: ORIGIN, long: size, angle: 0 };
    const angle = parent.angle + between(random, -0.9, 0.9);
    const long = parent.long * between(random, 0.72, 0.92);
    pads.push({ center: away(parent.center, angle, parent.long * 0.6 + long * 0.5), long, angle });
  }
  for (const { center, long, angle } of pads) {
    const wide = long * 0.62;
    fill(context, shade(0.28), () => {
      traceOval(context, { x: center.x + 8, y: center.y + 11 }, long * 0.55, wide * 0.55, angle, 0);
    });
    fill(
      context,
      glow(context, { x: center.x - long * 0.2, y: center.y - long * 0.22 }, 0, long, [
        toneColor(PAD, 8),
        toneColor(PAD, 0),
        toneColor(PAD, -9),
      ]),
      () => {
        traceOval(context, center, long * 0.5, wide * 0.5, angle, 0);
      },
    );
    stroke(context, toneColor(PAD, 10, 0.4), 2, () => {
      context.ellipse(
        center.x,
        center.y,
        long * 0.47,
        wide * 0.47,
        angle,
        Math.PI * 0.9,
        Math.PI * 1.6,
      );
    });
    const areoles: Point[] = [];
    for (let row = -2; row <= 2; row++) {
      for (let column = -3; column <= 3; column++) {
        const local = { x: column * long * 0.12 + (row % 2) * long * 0.06, y: row * wide * 0.16 };
        if ((local.x / (long * 0.45)) ** 2 + (local.y / (wide * 0.42)) ** 2 > 1) continue;
        areoles.push({
          x: center.x + local.x * Math.cos(angle) - local.y * Math.sin(angle),
          y: center.y + local.x * Math.sin(angle) + local.y * Math.cos(angle),
        });
      }
    }
    fill(context, hsl(44, 18, 62, 0.85), () => {
      for (const at of areoles) traceOval(context, at, 2.6, 2.6, 0, 0);
    });
    if (random() < 0.35) {
      const fruit = away(center, angle, long * 0.52);
      fill(
        context,
        glow(context, { x: fruit.x - 4, y: fruit.y - 4 }, 0, long * 0.18, [
          hsl(352, 30, 34),
          hsl(350, 32, 22),
        ]),
        () => {
          traceOval(context, fruit, long * 0.13, long * 0.1, angle, 0);
        },
      );
    }
  }
}

/** Paints a cluster of small pincushion cacti around (0, 0): round heads in a dense coat of pale spines. */
export function paintPincushions(context: Context, random: Random, size: number): void {
  const heads = Array.from({ length: Math.floor(between(random, 4, 9)) }, (_, head) => ({
    center: head === 0 ? ORIGIN : away(ORIGIN, random() * FULL, size * between(random, 0.6, 1.3)),
    radius: size * between(random, 0.45, 0.7),
  }));
  heads.sort((one, other) => one.center.y - other.center.y);
  for (const { center, radius } of heads) {
    fill(context, shade(0.35), () => {
      traceOval(
        context,
        { x: center.x + radius * 0.25, y: center.y + radius * 0.32 },
        radius * 1.05,
        radius,
        0,
        0,
      );
    });
    fill(
      context,
      glow(context, { x: center.x - radius * 0.4, y: center.y - radius * 0.4 }, 0, radius * 1.8, [
        hsl(120, 14, 40),
        hsl(124, 16, 30),
        hsl(130, 18, 20),
      ]),
      () => {
        traceOval(context, center, radius, radius, 0, 0);
      },
    );
    // The coat of spines: many small pale dots in rings, thicker at the top left.
    fill(context, hsl(50, 8, 72, 0.55), () => {
      for (let ring = 1; ring <= 4; ring++) {
        const count = ring * 7;
        for (const at of ringPlaces(random, count, (radius * ring) / 4.6, ring * 0.4, 0.3)) {
          traceOval(
            context,
            { x: center.x + at.x, y: center.y + at.y },
            radius * 0.07,
            radius * 0.07,
            0,
            0,
          );
        }
      }
    });
  }
}

/** Paints a flat stone that lies in the sand around (0, 0): a little sunk in, with a dull light at its top. */
export function paintFlatStone(context: Context, random: Random, size: number, tone: Tone): void {
  const shape = blob(random, ORIGIN, size, 0.16, 11, between(random, 0.55, 0.8), random() * FULL);
  fill(context, shade(0.3), () => {
    traceBlob(
      context,
      shape.map(({ x, y }) => ({ x: x * 1.04 + size * 0.06, y: y * 1.04 + size * 0.09 })),
      0,
    );
  });
  fill(
    context,
    glow(context, { x: -size * 0.4, y: -size * 0.4 }, 0, size * 1.8, [
      toneColor(tone, 6),
      toneColor(tone, -6),
    ]),
    () => {
      traceBlob(context, shape, 0);
    },
  );
  fill(context, toneColor(tone, -10, 0.4), () => {
    for (let speck = 0; speck < 10; speck++) {
      traceOval(
        context,
        away(ORIGIN, random() * FULL, size * 0.6 * random()),
        size * 0.05,
        size * 0.04,
        0,
        0,
      );
    }
  });
}

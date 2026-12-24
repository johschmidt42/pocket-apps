import { ORIGIN, paintBar, type Context, type Random } from "./cellar-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, fan, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, outlineShade, within } from "./picnic-form-kit.ts";

/**
 * The pictures of the geode of the workshops in chapter 8 (the kind "geode" of `mound-painter.ts`), from above: a large
 * round stone in the cave, broken open. Its rough shell goes around a crown of dull violet and smoky crystals, and their
 * tips point to the middle. The floor in it is dark agate with rings, polished by the feet of the mechanic. His bench stands
 * there. A small glass with glowing fungi gives a pale green light, and the crystals near it shine softly. A tray with sorted
 * stones, a small pick and some loose crystals are on the floor. Shards of the shell lie at the foot of the stone.
 */

/** The rough shell of the stone: a pale, cool gray, lighter than the floor of the cave, so that the stand is clear to see. */
export const GEODE_SHELL: Tone = { hue: 250, saturation: 5, lightness: 51 };
/** The crystals: dull violet gray, smoky brown and gray. */
export const GEODE_VIOLET: Tone = { hue: 262, saturation: 17, lightness: 43 };
export const GEODE_SMOKE: Tone = { hue: 26, saturation: 10, lightness: 34 };
export const GEODE_GRAY: Tone = { hue: 250, saturation: 7, lightness: 52 };
/** The polished agate of the floor. */
export const GEODE_AGATE: Tone = { hue: 256, saturation: 11, lightness: 17 };
/** The light of the fungi: a pale, soft green. */
export const GEODE_LIGHT: Tone = { hue: 128, saturation: 34, lightness: 72 };
const HANDLE: Tone = { hue: 26, saturation: 28, lightness: 30 };
const PICK_STEEL: Tone = { hue: 34, saturation: 5, lightness: 48 };

const shade = (alpha: number) => hsl(256, 34, 3, alpha);

/** The direction of the light, from a thing to the light: the top left. */
const TO_LIGHT = -0.75 * Math.PI;

/** The parts of the top, as parts of its radius: the inner edge of the shell, and the edge of the floor. */
export const GEODE_PARTS = { shell: 0.94, floor: 0.77 };

/**
 * How far the edge of the stone is from its middle in the direction `angle`, as a part of its radius: a broken edge with
 * some flat sides, not a circle. `angle` is in the picture (y down).
 */
export function geodeEdge(angle: number): number {
  return (
    1 +
    0.022 * Math.sin(2 * angle + 0.8) +
    0.016 * Math.sin(5 * angle + 2.2) +
    0.011 * Math.sin(9 * angle + 0.5)
  );
}

/** The stone is lumpy: how far its side goes out or in at the part `height` (0 at the foot, 1 at the top). */
export function geodeLump(angle: number, height: number): number {
  return (
    Math.sin(Math.PI * height) *
    (0.045 * Math.sin(4 * angle + 5 * height) + 0.03 * Math.sin(9 * angle - 6 * height + 1))
  );
}

/** How near a direction is to the bottle cap where Seven lands (0 to 1): the crystals are short there. */
function atCap(angle: number): number {
  return Math.max(Math.cos(angle - 2.8), 0) ** 6;
}

const ring =
  (context: Context, radius: number, wave = 0) =>
  () => {
    const corners = 120;
    for (let corner = 0; corner <= corners; corner++) {
      const angle = (corner / corners) * FULL;
      const uneven =
        1 +
        wave *
          (0.5 * Math.sin(3 * angle + 0.7) +
            0.3 * Math.sin(5 * angle + 2.4) +
            0.2 * Math.sin(11 * angle));
      const point = away(ORIGIN, angle, radius * geodeEdge(angle) * uneven);
      if (corner === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
  };

/** A crystal with its foot at `from`: its direction, its length, half its width and its color. */
export type Crystal = { from: Point; angle: number; long: number; wide: number; tone: Tone };

/**
 * Paints a crystal of quartz: three long faces and the three faces of its tip. Each face is as light as it looks to the
 * light at the top left. The foot is dark: it goes into the stone.
 */
export function paintCrystal(context: Context, crystal: Crystal): void {
  const { from, angle, long, wide, tone } = crystal;
  const tip = { x: long, y: wide * 0.12 };
  const cut = long - Math.min(wide * 1.5, long * 0.5);
  const rows = [-1, -0.34, 0.42, 1].map((part) => part * wide);
  const facing = (turn: number) => Math.cos(angle + turn - TO_LIGHT);
  const lights = [11 * facing(-Math.PI / 2), 3, 11 * facing(Math.PI / 2)];
  at(context, from, angle, () => {
    lights.forEach((light, face) => {
      const [low = 0, high = 0] = rows.slice(face, face + 2);
      // The edges of the tip start a little farther out in the middle.
      const ends = [low, high].map((y) => ({ x: cut + (Math.abs(y) < wide ? wide * 0.3 : 0), y }));
      const along = context.createLinearGradient(0, 0, cut, 0);
      along.addColorStop(0, toneColor(tone, light - 19));
      along.addColorStop(0.6, toneColor(tone, light - 3));
      along.addColorStop(1, toneColor(tone, light + 4));
      fill(context, along, () => {
        traceLine(context, [{ x: 0, y: low }, ...ends, { x: 0, y: high }], 0, true);
      });
      const lit = light + 7 * facing(0) + 6;
      const point = context.createLinearGradient(cut, 0, long, 0);
      point.addColorStop(0, toneColor(tone, lit - 3));
      point.addColorStop(1, toneColor(tone, lit + 9));
      fill(context, point, () => {
        traceLine(context, [...ends, tip], 0, true);
      });
    });
    // A soft gleam along the edge between two faces, and a cloud in the stone.
    stroke(context, toneColor(tone, 30, 0.34), 0.9, () => {
      for (const y of rows.slice(1, 3)) {
        context.moveTo(long * 0.3, y);
        context.lineTo(cut + wide * 0.3, y);
        context.lineTo(tip.x, tip.y);
      }
    });
    fill(context, toneColor(tone, 24, 0.13), () => {
      traceOval(context, { x: long * 0.45, y: 0 }, long * 0.2, wide * 0.5, 0, 0);
    });
  });
}

function crystalTone(random: Random): Tone {
  const part = random();
  const base = part < 0.56 ? GEODE_VIOLET : part < 0.8 ? GEODE_SMOKE : GEODE_GRAY;
  return { ...base, lightness: base.lightness + between(random, -5, 5) };
}

/**
 * The crown: three rows of crystals along the shell, with their tips to the middle. The inner row is painted first: the
 * outer crystals stand higher and lie over the feet of the inner ones.
 */
function paintCrown(context: Context, random: Random, radius: number): void {
  for (const { count, base, long, wide } of [
    { count: 62, base: 0.86, long: [15, 27], wide: [5, 8] },
    { count: 46, base: 0.92, long: [22, 38], wide: [7, 11] },
    { count: 34, base: 0.965, long: [22, 46], wide: [8, 14] },
  ] as const) {
    const crystals = fan(random, count, 0.8).map((angle): Crystal => {
      const short = 1 - 0.55 * atCap(angle);
      return {
        from: away(ORIGIN, angle, radius * geodeEdge(angle) * base),
        angle: angle + Math.PI + between(random, -0.42, 0.42),
        long: between(random, long[0], long[1]) * short,
        wide: between(random, wide[0], wide[1]) * (0.5 + 0.5 * short),
        tone: crystalTone(random),
      };
    });
    // The shade of the row on all under it: soft, to the bottom right.
    for (const by of [3, 6]) {
      fill(context, shade(0.3), () => {
        for (const { from, angle, long: reach, wide: half } of crystals) {
          const tip = away(from, angle, reach);
          const side = { x: -Math.sin(angle) * half, y: Math.cos(angle) * half };
          traceLine(
            context,
            [
              { x: from.x - side.x + by, y: from.y - side.y + by },
              { x: tip.x + by, y: tip.y + by },
              { x: from.x + side.x + by, y: from.y + side.y + by },
            ],
            0,
            true,
          );
        }
      });
    }
    for (const crystal of crystals) paintCrystal(context, crystal);
  }
  // Five groups of large crystals break the even row, where nothing lies on the floor.
  for (const middle of [0.12, 0.86, 1.72, 3.62, 5.2]) {
    const group = [-0.15, 0.14, -0.02].map((by, index): Crystal => {
      const angle = middle + by + between(random, -0.02, 0.02);
      return {
        from: away(ORIGIN, angle, radius * geodeEdge(angle) * 0.968),
        angle: angle + Math.PI - by * 2.4 + between(random, -0.08, 0.08),
        long: index === 2 ? between(random, 52, 60) : between(random, 34, 44),
        wide: index === 2 ? between(random, 13, 15.5) : between(random, 9, 12),
        tone: index === 2 ? GEODE_VIOLET : crystalTone(random),
      };
    });
    for (const crystal of group) {
      for (const by of [3, 6, 9]) {
        stroke(context, shade(0.16), crystal.wide * 1.6, () => {
          const tip = away(crystal.from, crystal.angle, crystal.long - crystal.wide);
          traceLine(
            context,
            [crystal.from, tip].map(({ x, y }) => ({ x: x + by, y: y + by })),
            0,
          );
        });
      }
      paintCrystal(context, crystal);
    }
  }
}

/**
 * The top of the stone: the broken shell, thin bands of agate under it, the floor and the crown of crystals. `light` is the
 * place of the glass with the fungi. `reach` is half the size of the picture.
 */
export function paintGeodeTop(
  context: Context,
  random: Random,
  radius: number,
  reach: number,
  light: Point,
): void {
  fill(context, toneColor(GEODE_SHELL, -8), () => {
    context.rect(-reach, -reach, reach * 2, reach * 2);
  });
  // The broken shell: rough, light at the top left.
  fill(
    context,
    glow(context, { x: -radius * 0.6, y: -radius * 0.65 }, 0, radius * 2.2, [
      toneColor(GEODE_SHELL, 14),
      toneColor(GEODE_SHELL, 4),
      toneColor(GEODE_SHELL, -8),
    ]),
    ring(context, radius),
  );
  // The bands of agate between the shell and the crystals.
  for (const [part, color] of [
    [0.972, hsl(250, 7, 60)],
    [0.96, hsl(262, 12, 34)],
    [0.952, hsl(28, 14, 46)],
    [GEODE_PARTS.shell, hsl(258, 16, 20)],
  ] as const) {
    fill(context, color, ring(context, radius * part, 0.008));
  }
  paintAgate(context, random, radius);
  paintCrown(context, random, radius);
  paintShellGrain(context, random, radius);
  paintFungusLight(context, radius, light);
}

/** The rough edge of the shell over the feet of the outer crystals: small broken lumps, each lit at its top left. */
function paintShellGrain(context: Context, random: Random, radius: number): void {
  const lumps = fan(random, 92, 0.9).map((angle) => {
    const place = away(ORIGIN, angle, radius * geodeEdge(angle) * between(random, 0.968, 0.995));
    return {
      angle,
      outline: blob(random, place, between(random, 4, 9), 0.4, 6, 0.6, angle + 1.57),
    };
  });
  fill(context, shade(0.3), () => {
    for (const { outline } of lumps) {
      traceBlob(
        context,
        outline.map(({ x, y }) => ({ x: x + 1.6, y: y + 2 })),
        0,
      );
    }
  });
  for (const { angle, outline } of lumps) {
    const lit = 5 * Math.cos(angle - TO_LIGHT) + between(random, -4, 7);
    fill(context, toneColor(GEODE_SHELL, lit), () => {
      traceBlob(context, outline, 0);
    });
  }
}

/** The floor: dark agate with uneven rings around a pale eye, polished, with a soft gleam of the light at its top left. */
function paintAgate(context: Context, random: Random, radius: number): void {
  const edge = ring(context, radius * 0.88);
  within(context, edge, () => {
    const rings = 30;
    for (let step = 0; step < rings; step++) {
      const part = 1 - step / rings;
      const wide = radius * 0.9 * part;
      // The rings are wavy at the edge and calmer near the eye. Each third ring is brown.
      const tone = step % 3 === 1 ? { ...GEODE_AGATE, hue: 24, saturation: 13 } : GEODE_AGATE;
      const lift = between(random, -7, 8) + 6 * (1 - part);
      at(context, { x: 8 * (1 - part), y: -6 * (1 - part) }, 0.25 * (1 - part), () => {
        fill(context, toneColor(tone, lift), ring(context, wide, 0.09 * (0.4 + part)));
        // A thin pale line between two rings.
        if (step % 2 === 0) {
          stroke(
            context,
            hsl(step % 4 === 0 ? 262 : 30, 12, 64, between(random, 0.2, 0.52)),
            between(random, 0.7, 1.8),
            ring(context, wide, 0.09 * (0.4 + part)),
          );
        }
      });
    }
    // The polish: a broad soft light at the top left, and the dim edge under the crystals.
    fill(
      context,
      glow(context, { x: -radius * 0.34, y: -radius * 0.36 }, 0, radius * 0.75, [
        hsl(250, 10, 78, 0.2),
        hsl(250, 10, 70, 0.08),
        hsl(250, 10, 70, 0),
      ]),
      edge,
    );
    for (let step = 0; step < 7; step++) stroke(context, shade(0.1), 8 + step * 9, edge);
    // Two faint cracks, healed with pale quartz.
    stroke(context, hsl(250, 9, 66, 0.26), 1.3, () => {
      for (const [from, turn] of [
        [2.2, 0.5],
        [5.4, 2.5],
      ] as const) {
        let place = away(ORIGIN, from, radius * 0.74);
        context.moveTo(place.x, place.y);
        for (let bend = 0; bend < 6; bend++) {
          place = away(place, from + Math.PI + turn * 0.4 + between(random, -0.6, 0.6), 13);
          context.lineTo(place.x, place.y);
        }
      }
    });
  });
}

/** The light of the fungi on the floor and on the crystals near it: soft, pale and green. It fades out over the stone. */
function paintFungusLight(context: Context, radius: number, light: Point): void {
  context.save();
  context.globalCompositeOperation = "screen";
  fill(
    context,
    glow(context, light, 0, radius * 1.15, [
      toneColor(GEODE_LIGHT, -22, 0.42),
      toneColor(GEODE_LIGHT, -30, 0.24),
      toneColor(GEODE_LIGHT, -40, 0.09),
      toneColor(GEODE_LIGHT, -40, 0),
    ]),
    () => {
      traceOval(context, light, radius * 1.15, radius * 1.15, 0, 0);
    },
  );
  context.restore();
}

/** Small fungi that glow: round caps from above, pale green at their middle. `places` are around their own middle. */
function paintGlowCaps(context: Context, places: (Point & { size: number })[]): void {
  for (const { x, y, size } of places) {
    fill(context, shade(0.4), () => {
      traceOval(context, { x: x + size * 0.3, y: y + size * 0.4 }, size * 1.05, size, 0, 0);
    });
    fill(
      context,
      glow(context, { x: x - size * 0.2, y: y - size * 0.25 }, 0, size * 1.25, [
        toneColor(GEODE_LIGHT, 12),
        toneColor(GEODE_LIGHT, -6),
        toneColor(GEODE_LIGHT, -34),
      ]),
      () => {
        traceOval(context, { x, y }, size, size * 0.92, 0.4, 0);
      },
    );
  }
}

/** Fungi between the crystals, around their own middle. The reach is 14. */
export function paintWildFungi(context: Context): void {
  paintGlowCaps(context, [
    { x: -4, y: -5, size: 6 },
    { x: 6, y: 0, size: 4.6 },
    { x: -2, y: 7, size: 3.6 },
  ]);
}

/**
 * The lamp of the workshop: a small glass with glowing fungi on moss, with a wire around its rim and a bent handle. Around
 * its own middle, `size` is the radius of the glass.
 */
export function paintFungusLamp(context: Context, size: number): void {
  for (const by of [3, 6, 9]) {
    fill(context, shade(0.2), () => {
      traceOval(context, { x: by * 0.8, y: by }, size * 1.04, size * 1.04, 0, 0);
    });
  }
  // Its light on the floor around it.
  fill(
    context,
    glow(context, ORIGIN, 0, size * 2.4, [
      toneColor(GEODE_LIGHT, -10, 0.5),
      toneColor(GEODE_LIGHT, -16, 0.2),
      toneColor(GEODE_LIGHT, -20, 0),
    ]),
    () => {
      traceOval(context, ORIGIN, size * 2.4, size * 2.4, 0, 0);
    },
  );
  fill(
    context,
    glow(context, ORIGIN, 0, size, [hsl(110, 24, 40), hsl(120, 24, 26), hsl(130, 20, 16)]),
    () => {
      traceOval(context, ORIGIN, size, size, 0, 0);
    },
  );
  paintGlowCaps(context, [
    { x: -size * 0.3, y: -size * 0.2, size: size * 0.4 },
    { x: size * 0.36, y: -size * 0.34, size: size * 0.27 },
    { x: size * 0.22, y: size * 0.32, size: size * 0.34 },
    { x: -size * 0.38, y: size * 0.46, size: size * 0.2 },
  ]);
  // The thick rim of the glass, the wire around it, and the handle that lies to the side.
  stroke(context, hsl(120, 14, 70, 0.42), size * 0.15, () => {
    traceOval(context, ORIGIN, size * 0.93, size * 0.93, 0, 0);
  });
  stroke(context, hsl(100, 20, 90, 0.7), size * 0.09, () => {
    context.arc(0, 0, size * 0.93, 3.3, 4.6);
  });
  stroke(context, toneColor(PICK_STEEL, -20), 1.8, () => {
    traceOval(context, ORIGIN, size * 1.05, size * 1.05, 0, 0);
    context.moveTo(size, -size * 0.3);
    context.quadraticCurveTo(size * 1.7, size * 0.7, size * 0.4, size * 0.98);
  });
}

/** A flat tray of wood with four fields of sorted stones. Around its own middle. The reach is 29. */
export function paintStoneTray(context: Context, random: Random): void {
  const [wide, high] = [24, 17];
  const box = [
    { x: -wide, y: -high },
    { x: wide, y: -high },
    { x: wide, y: high },
    { x: -wide, y: high },
  ];
  outlineShade(context, box, 5, 0.6);
  fill(
    context,
    glow(context, { x: -wide, y: -high }, 0, 62, [hsl(30, 26, 44), hsl(26, 28, 28)]),
    () => {
      context.roundRect(-wide, -high, wide * 2, high * 2, 2.5);
    },
  );
  const tones = [GEODE_VIOLET, GEODE_SMOKE, { hue: 96, saturation: 14, lightness: 40 }, GEODE_GRAY];
  tones.forEach((tone, index) => {
    const left = index % 2 === 0 ? -wide + 3 : 1.5;
    const top = index < 2 ? -high + 3 : 1.5;
    const field = { wide: wide - 4.5, high: high - 4.5 };
    fill(context, hsl(24, 30, 10), () => {
      context.rect(left, top, field.wide, field.high);
    });
    for (let stone = 0; stone < 6; stone++) {
      const place = {
        x: left + 4 + (stone % 3) * 5.6 + between(random, -0.8, 0.8),
        y: top + 3.6 + Math.floor(stone / 3) * 5.4,
      };
      const outline = blob(random, place, between(random, 2.3, 3.3), 0.3, 5);
      fill(
        context,
        glow(context, { x: place.x - 1, y: place.y - 1.2 }, 0, 4.4, [
          toneColor(tone, 22),
          toneColor(tone, 0),
          toneColor(tone, -16),
        ]),
        () => {
          traceLine(context, outline, 0, true);
        },
      );
    }
  });
  stroke(context, hsl(32, 28, 58, 0.6), 1.2, () => {
    context.moveTo(-wide + 1, high - 1);
    context.lineTo(-wide + 1, -high + 1);
    context.lineTo(wide - 1, -high + 1);
  });
}

/** A small pick: a bent pin of steel, tied to a twig. The handle points to -x. Around its own middle. The reach is 39. */
export function paintPick(context: Context): void {
  const handle = [
    { x: -37, y: 2 },
    { x: -10, y: -1 },
    { x: 22, y: 0 },
  ];
  paintBar(context, handle, 6.4, HANDLE, 4);
  const head = [
    { x: 15, y: -23 },
    { x: 21, y: -11 },
    { x: 22, y: 0 },
    { x: 21, y: 11 },
    { x: 15, y: 23 },
  ];
  paintBar(context, head, 4.6, PICK_STEEL, 5);
  // The points of the head are thin.
  for (const side of [-1, 1]) {
    fill(context, toneColor(PICK_STEEL, side < 0 ? 12 : -8), () => {
      traceLine(
        context,
        [
          { x: 13, y: side * 21 },
          { x: 17.4, y: side * 22 },
          { x: 9, y: side * 31 },
        ],
        0,
        true,
      );
    });
  }
  // The thread that ties them.
  stroke(context, hsl(34, 16, 56), 1.7, () => {
    for (const x of [18, 21, 24]) {
      context.moveTo(x - 1, -4.4);
      context.lineTo(x + 1, 4.4);
    }
  });
}

/** Three loose crystals and some chips on the floor, around their own middle. The reach is 25. */
export function paintLooseCrystals(context: Context, random: Random): void {
  const crystals: Crystal[] = [
    { from: { x: -17, y: 9 }, angle: -0.55, long: 36, wide: 7, tone: GEODE_VIOLET },
    { from: { x: 10, y: 17 }, angle: -2.6, long: 24, wide: 5, tone: GEODE_SMOKE },
    { from: { x: -12, y: -14 }, angle: 0.4, long: 19, wide: 4.4, tone: GEODE_GRAY },
  ];
  for (const { from, angle, long, wide } of crystals) {
    for (const by of [2, 4]) {
      stroke(context, shade(0.3), wide * 1.7, () => {
        traceLine(
          context,
          [away(from, angle, wide), away(from, angle, long - wide)].map(({ x, y }) => ({
            x: x + by,
            y: y + by * 1.2,
          })),
          0,
        );
      });
    }
  }
  for (const crystal of crystals) paintCrystal(context, crystal);
  for (let chip = 0; chip < 9; chip++) {
    const place = away(ORIGIN, random() * FULL, between(random, 12, 23));
    fill(context, toneColor(GEODE_GRAY, between(random, -10, 12)), () => {
      traceLine(context, blob(random, place, between(random, 1, 2.2), 0.4, 4), 0, true);
    });
  }
}

/** The sides of the stone, for a third of the way around it (x) from its foot (the bottom) to its edge (the top). */
export function paintGeodeSide(context: Context, width: number, height: number): void {
  const random = cosmeticRandom(9401);
  const body = context.createLinearGradient(0, height, 0, 0);
  body.addColorStop(0, toneColor(GEODE_SHELL, -24));
  body.addColorStop(0.5, toneColor(GEODE_SHELL, -7));
  body.addColorStop(1, toneColor(GEODE_SHELL, 2));
  context.fillStyle = body;
  context.fillRect(0, 0, width, height);
  // A spot near an edge shows at the other edge too: the picture repeats around the stone.
  const wrapped = (place: Point, reach: number): Point[] =>
    [-width, 0, width]
      .map((by) => ({ x: place.x + by, y: place.y }))
      .filter(({ x }) => x > -reach && x < width + reach);
  // Broad lumps, each with its light side up (to the top edge) and its shade below.
  for (let lump = 0; lump < 46; lump++) {
    const size = between(random, 14, 40);
    const outline = blob(random, ORIGIN, size, 0.3, 9, 0.5);
    const lift = between(random, -9, 10);
    for (const place of wrapped({ x: random() * width, y: random() * height }, size * 1.4)) {
      at(context, place, 0, () => {
        fill(
          context,
          glow(context, { x: -size * 0.3, y: -size * 0.3 }, 0, size * 1.2, [
            toneColor(GEODE_SHELL, lift + 6, 0.75),
            toneColor(GEODE_SHELL, lift - 8, 0.55),
            toneColor(GEODE_SHELL, -18, 0),
          ]),
          () => {
            traceBlob(context, outline, 0);
          },
        );
      });
    }
  }
  // Dull patches of lime and of gray-green algae: the stone lies in the cave for a long time.
  for (let patch = 0; patch < 26; patch++) {
    const size = between(random, 7, 20);
    const color = patch % 3 === 0 ? hsl(100, 12, 34, 0.32) : hsl(44, 9, 66, 0.2);
    const place = { x: random() * width, y: height * between(random, 0.05, 0.85) };
    for (const spot of wrapped(place, size * 1.4)) {
      fill(context, color, () => {
        traceBlob(context, blob(random, spot, size, 0.45, 9, 0.55), 0);
      });
    }
  }
  // Pits of the shell, dark, with a light lower lip.
  for (let pit = 0; pit < 80; pit++) {
    const size = between(random, 1.6, 5.5);
    const place = { x: random() * width, y: random() * height };
    fill(context, toneColor(GEODE_SHELL, 10, 0.4), () => {
      traceOval(context, { x: place.x + 0.6, y: place.y + size * 0.3 }, size, size * 0.6, 0, 0);
    });
    fill(context, shade(0.42), () => {
      traceOval(context, place, size, size * 0.55, 0, 0);
    });
  }
  // Cracks from the broken edge down, with a faint violet of the crystals in them.
  for (let crack = 0; crack < 5; crack++) {
    const from = { x: width * ((crack + 0.5) / 5) + between(random, -12, 12), y: -2 };
    const line = Array.from({ length: 6 }, (_, step) => ({
      x: from.x + between(random, -7, 7) * step * 0.6,
      y: from.y + step * height * between(random, 0.07, 0.1),
    }));
    stroke(context, shade(0.6), 3, () => {
      traceLine(context, line, 0);
    });
    stroke(context, toneColor(GEODE_VIOLET, 4, 0.7), 1.2, () => {
      traceLine(context, line, 0);
    });
  }
}

/** A shard of the shell that broke off: a bent piece with its rough outer side and crystals on its inner side. */
function paintShard(context: Context, random: Random, size: number): void {
  const inner = { x: 0, y: size * 0.55 };
  const arc = (radius: number, from: number, to: number, wobble: number) =>
    Array.from({ length: 13 }, (_, step) =>
      away(
        inner,
        from + ((to - from) * step) / 12,
        radius * (1 + between(random, -wobble, wobble)),
      ),
    );
  const outside = arc(size, Math.PI + 0.25, FULL - 0.25, 0.03);
  const inside = arc(size * 0.66, FULL - 0.4, Math.PI + 0.4, 0.03);
  const outline = [...outside, ...inside];
  outlineShade(context, outline, 9, 0.65);
  fill(
    context,
    glow(context, { x: -size * 0.6, y: -size * 0.4 }, 0, size * 1.9, [
      toneColor(GEODE_SHELL, 6),
      toneColor(GEODE_SHELL, -8),
      toneColor(GEODE_SHELL, -20),
    ]),
    () => {
      traceLine(context, outline, 0, true);
    },
  );
  stroke(context, hsl(250, 7, 52, 0.55), 3, () => {
    traceLine(context, arc(size * 0.86, Math.PI + 0.34, FULL - 0.34, 0.008), 0);
  });
  for (let step = 0; step < 15; step++) {
    const angle = Math.PI + 0.42 + ((Math.PI - 0.84) * (step + 0.5)) / 15;
    const tone = crystalTone(random);
    paintCrystal(context, {
      from: away(inner, angle, size * 0.8),
      angle: angle + Math.PI + between(random, -0.35, 0.35),
      long: between(random, 0.2, 0.36) * size,
      wide: size * between(random, 0.06, 0.09),
      tone: { ...tone, lightness: tone.lightness - 7 },
    });
  }
}

/** The things on the floor at the foot of the stone: two shards of its shell, broken crystals and chips. */
export function paintGeodeFoot(context: Context, foot: number): void {
  const random = cosmeticRandom(9402);
  at(context, away(ORIGIN, 2.5, foot * 1.24), -2.1, () => {
    paintShard(context, random, 78);
  });
  at(context, away(ORIGIN, 3.65, foot * 1.2), 2.5, () => {
    paintShard(context, random, 50);
  });
  const chips = Array.from({ length: 46 }, () => ({
    place: away(ORIGIN, between(random, 1.2, 4.4), foot * between(random, 0.98, 1.45)),
    size: 2 + 7 * random() ** 3,
    tone: random() < 0.6 ? GEODE_SHELL : crystalTone(random),
  }));
  for (const { place, size, tone } of chips) {
    const outline = blob(random, place, size, 0.35, 6);
    outlineShade(context, outline, size * 0.35, 0.5);
    fill(
      context,
      glow(context, { x: place.x - size * 0.4, y: place.y - size * 0.4 }, 0, size * 1.6, [
        toneColor(tone, 6),
        toneColor(tone, -16),
      ]),
      () => {
        traceLine(context, outline, 0, true);
      },
    );
  }
  at(context, away(ORIGIN, 1.95, foot * 1.2), 0.5, () => {
    paintLooseCrystals(context, random);
  });
}

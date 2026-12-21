import { ORIGIN, paintBar, type Context, type Random } from "./cellar-form-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, within } from "./picnic-form-kit.ts";

/**
 * The pictures of the clay pot of the workshops in chapter 6 (the kind "pot" of `mound-painter.ts`): a large terracotta pot
 * in the greenhouse, seen from above. Its thick rim goes around dark, moist potting soil, and the bench of the mechanic
 * stands on the soil. A seed packet, a plant label, a small trowel, a ring of moss and a drop of water are on it. A saucer
 * is under the pot, and small pots stand at its foot. The sun shines through the glass roof from the top left: a warm light,
 * and the soft shade of a bar of the roof across the pot. The colors are dull, as in the painted greenhouse: soft volume and
 * no outlines.
 */

/** The clay of the pot: a dull terracotta, a little lighter than the pots of the greenhouse, as it is near the camera. */
export const POT_CLAY: Tone = { hue: 18, saturation: 34, lightness: 37 };
/** The potting soil: a very dark, moist brown. */
export const POT_SOIL: Tone = { hue: 24, saturation: 26, lightness: 12 };
/** The moss: a deep, dull green. */
export const POT_MOSS: Tone = { hue: 92, saturation: 30, lightness: 24 };
/** The wood of the plant label and of the handle of the trowel. */
const LABEL_WOOD: Tone = { hue: 34, saturation: 26, lightness: 58 };
const HANDLE_WOOD: Tone = { hue: 22, saturation: 34, lightness: 30 };
/** The steel of the trowel: a warm, dull gray (nothing is bright blue). */
const TROWEL_STEEL: Tone = { hue: 30, saturation: 6, lightness: 50 };
/** The paper of the seed packet, and the red of the tomato on it. */
export const PACKET_PAPER: Tone = { hue: 40, saturation: 20, lightness: 70 };
export const PACKET_TOMATO: Tone = { hue: 10, saturation: 46, lightness: 40 };

/** The shade of the greenhouse: a very dark green. */
const shade = (alpha: number) => hsl(150, 40, 3, alpha);

/** The parts of the top, as parts of its radius: the inner edge of the rim, and the edge of the soil in the pot. */
export const POT_RIM = { inner: 0.86, soil: 0.8 };

/**
 * How far the edge of the pot is from its middle in the direction `angle`, as a part of its radius: nearly a circle, a
 * little uneven, as a pot that is made by hand. `angle` is in the picture (y down).
 */
export function potEdge(angle: number): number {
  return 1 + 0.006 * Math.sin(3 * angle + 0.4) + 0.004 * Math.sin(5 * angle + 1.9);
}

const ring = (context: Context, radius: number, grow: number) => () => {
  const corners = 96;
  for (let corner = 0; corner <= corners; corner++) {
    const angle = (corner / corners) * FULL;
    const point = away(ORIGIN, angle, radius * grow * potEdge(angle));
    if (corner === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
};

/**
 * The top of the pot: its rim, lit at the top left, the inner wall under it (in shade at the top left, lit at the bottom
 * right), and the potting soil with the shade of the rim on it. `reach` is half the size of the picture.
 */
export function paintPotTop(context: Context, random: Random, radius: number, reach: number): void {
  fill(context, toneColor(POT_CLAY, -14), () => {
    context.rect(-reach, -reach, reach * 2, reach * 2);
  });
  // The top of the rim: round, thus light at the top left and darker at the bottom right.
  fill(
    context,
    glow(context, { x: -radius * 0.55, y: -radius * 0.6 }, 0, radius * 2.1, [
      toneColor(POT_CLAY, 9),
      toneColor(POT_CLAY, 2),
      toneColor(POT_CLAY, -9),
    ]),
    ring(context, radius, 1),
  );
  // The ridge of the rolled rim: a soft light line on the side of the sun.
  stroke(context, toneColor(POT_CLAY, 16, 0.5), radius * 0.035, () => {
    context.arc(0, 0, radius * 0.93, 2.75, 5.1);
  });
  paintClayGrain(context, random, radius);
  // Old pots have a white crust of salt on the rim: dull, uneven patches.
  for (const [from, length] of [
    [0.3, 0.9],
    [3.6, 0.5],
  ] as const) {
    fill(context, hsl(40, 10, 70, 0.1), () => {
      for (let patch = 0; patch < 14; patch++) {
        const place = away(
          ORIGIN,
          from + length * random(),
          radius * between(random, POT_RIM.inner + 0.03, 0.97),
        );
        traceBlob(context, blob(random, place, between(random, 3, 8), 0.4, 6), 0);
      }
    });
  }
  // The inner wall of the pot, between the rim and the soil.
  fill(
    context,
    glow(context, { x: radius * 0.42, y: radius * 0.42 }, 0, radius * 1.25, [
      toneColor(POT_CLAY, -4),
      toneColor(POT_CLAY, -14),
      toneColor(POT_CLAY, -24),
    ]),
    ring(context, radius, POT_RIM.inner),
  );
  const soil = ring(context, radius, POT_RIM.soil);
  within(context, soil, () => {
    paintSoil(context, random, radius);
    // The soil lies lower than the rim: the rim throws its shade on it from the top left.
    for (let step = 0; step < 9; step++) {
      stroke(context, shade(0.07), 4 + step * 5, () => {
        traceOval(context, { x: 5, y: 7 }, radius * 0.82, radius * 0.82, 0, 0);
      });
    }
  });
  // The soft edge where the soil meets the wall: crumbs on the wall, no hard line.
  stroke(context, toneColor(POT_SOIL, 2, 0.5), 3, soil);
  paintMossArc(context, random, radius);
}

/** Fine marks of the clay on the rim: small pits and lighter grains of sand. */
function paintClayGrain(context: Context, random: Random, radius: number): void {
  for (const [color, count, size] of [
    [toneColor(POT_CLAY, -10, 0.4), 140, 1.4],
    [toneColor(POT_CLAY, 12, 0.35), 110, 1.1],
  ] as const) {
    fill(context, color, () => {
      for (let grain = 0; grain < count; grain++) {
        const place = away(
          ORIGIN,
          random() * FULL,
          radius * between(random, POT_RIM.inner + 0.01, 0.99),
        );
        traceOval(context, place, size, size * 0.8, 0, 0);
      }
    });
  }
}

/**
 * The potting soil: dark and moist, lit a little at the top left, with wet patches, crumbs, fibers of peat, bits of bark
 * and small white grains of perlite.
 */
function paintSoil(context: Context, random: Random, radius: number): void {
  fill(
    context,
    glow(context, { x: -radius * 0.4, y: -radius * 0.45 }, 0, radius * 1.4, [
      toneColor(POT_SOIL, 6),
      toneColor(POT_SOIL, 1),
      toneColor(POT_SOIL, -4),
    ]),
    () => {
      context.rect(-radius, -radius, radius * 2, radius * 2);
    },
  );
  const inside = () => away(ORIGIN, random() * FULL, radius * 0.8 * Math.sqrt(random()));
  // Wet patches: darker, soft.
  for (let patch = 0; patch < 14; patch++) {
    const outline = blob(random, inside(), between(random, 14, 34), 0.35, 8);
    fill(context, toneColor(POT_SOIL, -5, 0.35), () => {
      traceBlob(context, outline, 0);
    });
  }
  // Crumbs: each with a shade at its bottom right and a lighter top. One path for each color.
  const crumbs = Array.from({ length: 420 }, () => ({
    place: inside(),
    size: between(random, 1, 3.4),
  }));
  fill(context, shade(0.45), () => {
    for (const { place, size } of crumbs) {
      traceOval(
        context,
        { x: place.x + size * 0.5, y: place.y + size * 0.6 },
        size,
        size * 0.8,
        0,
        0,
      );
    }
  });
  for (const lighter of [3, 7, 11]) {
    fill(context, toneColor(POT_SOIL, lighter), () => {
      for (const { place, size } of crumbs.filter((_, index) => index % 3 === lighter % 3)) {
        traceOval(context, place, size, size * 0.8, 0, 0);
      }
    });
  }
  // Fibers of peat: short, thin, curved strokes.
  stroke(context, hsl(26, 32, 22, 0.55), 0.9, () => {
    for (let fiber = 0; fiber < 70; fiber++) {
      const from = inside();
      const turn = random() * FULL;
      const length = between(random, 4, 11);
      const to = away(from, turn, length);
      const bend = away(from, turn + 0.6, length * 0.6);
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(bend.x, bend.y, to.x, to.y);
    }
  });
  // Bits of bark: small, flat, red-brown.
  for (let bit = 0; bit < 26; bit++) {
    const outline = blob(random, inside(), between(random, 2.5, 5), 0.3, 6, 0.6, random() * FULL);
    fill(context, shade(0.4), () => {
      traceBlob(
        context,
        outline.map(({ x, y }) => ({ x: x + 1.2, y: y + 1.5 })),
        0,
      );
    });
    fill(context, hsl(20, 36, between(random, 18, 26)), () => {
      traceBlob(context, outline, 0);
    });
  }
  // Perlite: small white grains, a little gray.
  fill(context, hsl(40, 8, 66, 0.8), () => {
    for (let grain = 0; grain < 60; grain++) {
      const place = inside();
      const size = between(random, 0.9, 2.2);
      traceOval(context, place, size, size * 0.85, 0, 0);
    }
  });
}

/** Moss in the shade of the rim, on the side away from the sun: a band of small green cushions along the inner wall. */
function paintMossArc(context: Context, random: Random, radius: number): void {
  // Five clumps, the largest in the middle of the shaded side.
  const cushions = [0.25, 0.55, 0.85, 1.15, 1.45].flatMap((middle) => {
    const grow = 1 - Math.abs(middle - 0.85) * 0.6;
    return Array.from({ length: 9 }, () => ({
      place: away(
        ORIGIN,
        middle + between(random, -0.09, 0.09) * grow,
        radius * between(random, 0.79, 0.85),
      ),
      size: between(random, 3.5, 6.5) * grow,
    }));
  });
  paintCushions(context, random, cushions);
}

/**
 * Small cushions of moss: each one dark at its bottom right, lighter at its top left, with a fine light tip. One path for
 * each tone.
 */
function paintCushions(
  context: Context,
  random: Random,
  cushions: { place: Point; size: number }[],
): void {
  const outlines = cushions.map(({ place, size }) => ({
    outline: blob(random, place, size, 0.3, 7),
    place,
    size,
  }));
  fill(context, shade(0.4), () => {
    for (const { outline, size } of outlines) {
      traceBlob(
        context,
        outline.map(({ x, y }) => ({ x: x + size * 0.35, y: y + size * 0.45 })),
        0,
      );
    }
  });
  fill(context, toneColor(POT_MOSS, -4), () => {
    for (const { outline } of outlines) traceBlob(context, outline, 0);
  });
  fill(context, toneColor(POT_MOSS, 6), () => {
    for (const { place, size } of outlines) {
      traceOval(
        context,
        { x: place.x - size * 0.25, y: place.y - size * 0.3 },
        size * 0.55,
        size * 0.45,
        0,
        0,
      );
    }
  });
  fill(context, toneColor(POT_MOSS, 18, 0.7), () => {
    for (const { place, size } of outlines) {
      for (let tip = 0; tip < 3; tip++) {
        const spot = away(place, random() * FULL, size * 0.5 * random());
        traceOval(context, spot, 0.8, 0.8, 0, 0);
      }
    }
  });
}

/**
 * A ring of moss on the soil, with a small seedling in its middle: two round seed leaves. Around its own middle. The
 * reach is 24.
 */
export function paintMossRing(context: Context, random: Random): void {
  const cushions = Array.from({ length: 18 }, (_, index) => ({
    place: away(
      ORIGIN,
      (index / 18) * FULL + between(random, -0.12, 0.12),
      between(random, 15, 19),
    ),
    size: between(random, 4, 6.5),
  }));
  paintCushions(context, random, cushions);
  // The seedling: a thin stalk, and two seed leaves that lean to the light.
  for (const turn of [-2.4, 0.5]) {
    const leaf = away({ x: -1, y: -1 }, turn, 5.5);
    fill(context, shade(0.4), () => {
      traceOval(context, { x: leaf.x + 2.5, y: leaf.y + 3 }, 5.5, 3.4, turn, 0);
    });
    fill(
      context,
      glow(context, { x: leaf.x - 2, y: leaf.y - 2 }, 0, 8, [hsl(96, 34, 46), hsl(104, 34, 26)]),
      () => {
        traceOval(context, leaf, 5.5, 3.4, turn, 0);
      },
    );
  }
  fill(context, hsl(96, 30, 52), () => {
    traceOval(context, { x: -1, y: -1 }, 1.4, 1.4, 0, 0);
  });
}

/**
 * The seed packet: a sheet of dull paper with a folded flap at its top, the picture of a tomato and lines of print. Some
 * pale seeds lie next to its open end. Around its own middle. The reach is 30.
 */
export function paintSeedPacket(context: Context, random: Random): void {
  const [wide, high] = [19, 26];
  const sheet = [
    { x: -wide, y: -high },
    { x: wide, y: -high + 1 },
    { x: wide - 0.5, y: high },
    { x: -wide + 0.5, y: high - 0.5 },
  ];
  fill(context, shade(0.18), () => {
    traceLine(
      context,
      sheet.map(({ x, y }) => ({ x: x + 3, y: y + 4 })),
      0,
      true,
    );
  });
  fill(
    context,
    glow(context, { x: -wide * 0.6, y: -high * 0.6 }, 0, high * 2.2, [
      toneColor(PACKET_PAPER, 4),
      toneColor(PACKET_PAPER, -8),
    ]),
    () => {
      traceLine(context, sheet, 0, true);
    },
  );
  // The flap: folded down over the top, a little darker under its edge.
  fill(context, toneColor(PACKET_PAPER, -12, 0.6), () => {
    context.rect(-wide, -high + 7, wide * 2, 2);
  });
  fill(context, toneColor(PACKET_PAPER, 5), () => {
    context.rect(-wide, -high + 1, wide * 2, 6);
  });
  // The picture: a green panel with a red tomato and its leaves.
  fill(context, hsl(104, 18, 40), () => {
    context.roundRect(-wide + 4, -high + 12, wide * 2 - 8, 22, 2);
  });
  fill(
    context,
    glow(context, { x: -3, y: -3 }, 0, 12, [
      toneColor(PACKET_TOMATO, 10),
      toneColor(PACKET_TOMATO, 0),
      toneColor(PACKET_TOMATO, -12),
    ]),
    () => {
      traceOval(context, { x: 0, y: 1 }, 8, 7.4, 0, 0);
    },
  );
  fill(context, hsl(108, 30, 28), () => {
    for (let sepal = 0; sepal < 5; sepal++) {
      traceOval(
        context,
        away({ x: 0, y: -5 }, (sepal / 5) * FULL, 2),
        2.6,
        1,
        (sepal / 5) * FULL,
        0,
      );
    }
  });
  // The print: the name and some lines of text.
  stroke(context, hsl(20, 20, 26, 0.75), 1.6, () => {
    context.moveTo(-wide + 4, high - 11);
    context.lineTo(wide - 6, high - 11);
  });
  stroke(context, hsl(20, 12, 34, 0.45), 0.9, () => {
    for (const y of [high - 7, high - 4]) {
      context.moveTo(-wide + 4, y);
      context.lineTo(wide - 4 - random() * 8, y);
    }
  });
  // Seeds that fell out: small, flat, pale discs.
  for (let seed = 0; seed < 6; seed++) {
    const place = { x: between(random, -wide, wide), y: high + between(random, 4, 12) };
    fill(context, shade(0.35), () => {
      traceOval(context, { x: place.x + 1, y: place.y + 1.3 }, 2.2, 1.6, seed, 0);
    });
    fill(context, hsl(44, 26, 70), () => {
      traceOval(context, place, 2.2, 1.6, seed, 0);
    });
  }
}

/**
 * The plant label: a narrow strip of wood with a round top and pencil marks on it, stuck in the soil and leaning to the
 * top. Its shade is long, as it stands up. Around the place where it goes into the soil. The reach is 22 to the top.
 */
export function paintPlantLabel(context: Context): void {
  const [length, half] = [42, 6];
  const strip = () => {
    context.moveTo(-half, 0);
    context.lineTo(-half, -length + half);
    context.arc(0, -length + half, half, Math.PI, 0);
    context.lineTo(half, 0);
    context.closePath();
  };
  // It stands up: its shade starts at its foot and falls to the bottom right on the soil, soft at its end.
  for (const [long, alpha] of [
    [1.1, 0.1],
    [0.95, 0.12],
    [0.8, 0.14],
  ] as const) {
    at(context, ORIGIN, 0.75 * Math.PI, () => {
      context.scale(1.15, long);
      fill(context, shade(alpha), strip);
    });
  }
  const light = context.createLinearGradient(-half, 0, half, 0);
  light.addColorStop(0, toneColor(LABEL_WOOD, 8));
  light.addColorStop(1, toneColor(LABEL_WOOD, -10));
  fill(context, light, strip);
  stroke(context, hsl(20, 10, 30, 0.7), 1, () => {
    for (const y of [-32, -26, -20, -14]) {
      context.moveTo(-half + 2, y);
      context.lineTo(half - 2.5, y + 0.5);
    }
  });
  // Soil at its foot: it is pushed into the soil.
  fill(context, toneColor(POT_SOIL, 6), () => {
    traceOval(context, { x: 0, y: 0.5 }, half + 2.5, 2.6, 0, 0);
  });
}

/**
 * A small trowel: a blade of dull steel in the shape of a scoop with a ridge in its middle and soil on it, and a round
 * handle of wood with a hole. Its blade points along x. Around its own middle. The reach is 42.
 */
export function paintTrowel(context: Context, random: Random): void {
  paintBar(
    context,
    [
      { x: -38, y: 0 },
      { x: -10, y: 0 },
    ],
    7.5,
    HANDLE_WOOD,
    4,
  );
  fill(context, hsl(20, 30, 8), () => {
    traceOval(context, { x: -33, y: -0.5 }, 1.6, 1.6, 0, 0);
  });
  paintBar(
    context,
    [
      { x: -11, y: 0 },
      { x: -1, y: 0 },
    ],
    3,
    TROWEL_STEEL,
    4,
  );
  const blade = [
    { x: -2, y: -9 },
    { x: 14, y: -10.5 },
    { x: 30, y: -6 },
    { x: 40, y: 0 },
    { x: 30, y: 6 },
    { x: 14, y: 10.5 },
    { x: -2, y: 9 },
  ];
  fill(context, shade(0.4), () => {
    traceLine(
      context,
      blade.map(({ x, y }) => ({ x: x + 3, y: y + 4 })),
      0,
      true,
    );
  });
  fill(
    context,
    glow(context, { x: 8, y: -7 }, 0, 36, [
      toneColor(TROWEL_STEEL, 16),
      toneColor(TROWEL_STEEL, 0),
      toneColor(TROWEL_STEEL, -16),
    ]),
    () => {
      traceLine(context, blade, 0, true);
    },
  );
  // The scoop: the middle lies lower, its ridge catches the light.
  stroke(context, toneColor(TROWEL_STEEL, -14, 0.6), 2, () => {
    context.moveTo(0, 2);
    context.quadraticCurveTo(20, 4, 36, 1);
  });
  stroke(context, toneColor(TROWEL_STEEL, 26, 0.6), 1.2, () => {
    context.moveTo(0, -1);
    context.quadraticCurveTo(20, 0, 36, -1);
  });
  fill(context, toneColor(POT_SOIL, 4, 0.85), () => {
    for (let crumb = 0; crumb < 9; crumb++) {
      traceOval(
        context,
        { x: between(random, 16, 34), y: between(random, 0, 6) },
        between(random, 1.2, 2.6),
        between(random, 1, 2),
        0,
        0,
      );
    }
  });
}

/**
 * A drop of water on the clay: a darker wet spot under it, the clear drop that shows the clay darker at the side of the sun
 * and lighter at the other side, and a small soft gleam. Around its own middle. The reach is `size` + 3.
 */
export function paintWaterDrop(context: Context, size: number): void {
  fill(context, toneColor(POT_CLAY, -10, 0.5), () => {
    traceOval(context, { x: 0.5, y: 0.5 }, size + 3, size + 2.4, 0.3, 0);
  });
  fill(
    context,
    glow(context, { x: size * 0.35, y: size * 0.4 }, 0, size * 1.3, [
      toneColor(POT_CLAY, 6, 0.9),
      toneColor(POT_CLAY, -8, 0.9),
      toneColor(POT_CLAY, -16, 0.9),
    ]),
    () => {
      traceOval(context, ORIGIN, size, size * 0.9, 0.3, 0);
    },
  );
  fill(context, hsl(40, 30, 92, 0.8), () => {
    traceOval(context, { x: -size * 0.35, y: -size * 0.38 }, size * 0.26, size * 0.18, -0.6, 0);
  });
}

/**
 * The sun through the glass roof, over all of the top: a warm light from the top left that fades to the bottom right,
 * and the soft, faint shade of a bar of the roof across the pot (the bars of the greenhouse go across it too).
 */
export function paintSunlight(context: Context, radius: number, reach: number): void {
  fill(
    context,
    glow(context, { x: -radius * 0.7, y: -radius * 0.75 }, 0, radius * 1.9, [
      hsl(40, 60, 80, 0.26),
      hsl(38, 50, 70, 0.1),
      hsl(36, 40, 60, 0),
    ]),
    () => {
      context.rect(-reach, -reach, reach * 2, reach * 2);
    },
  );
  for (const [high, alpha] of [
    [46, 0.09],
    [32, 0.1],
    [20, 0.1],
  ] as const) {
    fill(context, shade(alpha), () => {
      context.rect(-reach, radius * 0.38 - high / 2, reach * 2, high);
    });
  }
}

/** The part of the picture of the sides that is the rim: its top third (see `paintPotSide`). */
export const POT_SIDE_RIM = 3 / 9;

/**
 * The sides of the pot, for a third of the way around it (x) from its foot (the bottom) to its rim (the top). The shape
 * (`PROFILES.pot` in `mound-view.ts`) has ten points, and each point has its row of the picture: the top third is the
 * thick rim (`POT_SIDE_RIM`), then the dark lower edge of the rim, then the body down to the foot. The left and the right
 * edge fit.
 */
export function paintPotSide(context: Context, width: number, height: number): void {
  const random = cosmeticRandom(9201);
  const body = context.createLinearGradient(0, height, 0, 0);
  body.addColorStop(0, toneColor(POT_CLAY, -14));
  body.addColorStop(0.55, toneColor(POT_CLAY, -4));
  body.addColorStop(1, toneColor(POT_CLAY, 2));
  context.fillStyle = body;
  context.fillRect(0, 0, width, height);
  // The rings of the potter's wheel: faint lines across.
  for (let line = 0; line < 22; line++) {
    const y = height * between(random, POT_SIDE_RIM + 0.12, 0.98);
    stroke(
      context,
      toneColor(POT_CLAY, line % 2 === 0 ? -8 : 6, 0.3),
      between(random, 1, 2.4),
      () => {
        context.moveTo(0, y);
        context.lineTo(width, y);
      },
    );
  }
  // The rim: round, light at its top and dark at its lower edge.
  const rim = height * POT_SIDE_RIM;
  const round = context.createLinearGradient(0, 0, 0, rim);
  round.addColorStop(0, toneColor(POT_CLAY, 8));
  round.addColorStop(0.45, toneColor(POT_CLAY, 3));
  round.addColorStop(1, toneColor(POT_CLAY, -12));
  context.fillStyle = round;
  context.fillRect(0, 0, width, rim);
  // Under the rim: in its own shade.
  const under = context.createLinearGradient(0, rim, 0, rim + height / 9);
  under.addColorStop(0, shade(0.7));
  under.addColorStop(1, shade(0.15));
  context.fillStyle = under;
  context.fillRect(0, rim, width, height / 9);
  // A white crust of salt under the rim, and green algae near the foot, where the pot is wet.
  for (let spot = 0; spot < 14; spot++) {
    const place = { x: random() * width, y: height * between(random, 0.45, 0.62) };
    fill(context, hsl(40, 10, 68, 0.08), () => {
      traceOval(context, place, between(random, 8, 22), between(random, 3, 6), 0, 0);
    });
  }
  for (let spot = 0; spot < 18; spot++) {
    const place = { x: random() * width, y: height * between(random, 0.82, 1) };
    fill(context, toneColor(POT_MOSS, -6, 0.3), () => {
      traceOval(context, place, between(random, 8, 24), between(random, 4, 10), 0, 0);
    });
  }
  // Specks of the clay.
  fill(context, toneColor(POT_CLAY, -12, 0.35), () => {
    for (let speck = 0; speck < 160; speck++) {
      traceOval(context, { x: random() * width, y: random() * height }, 1.2, 1, 0, 0);
    }
  });
}

/**
 * The things on the floor around the foot of the pot: a wide saucer of clay with water in it under the pot, a stack of
 * small empty pots, a fallen leaf and some spilt soil. `foot` is the radius of the foot of the mound.
 */
export function paintPotFoot(context: Context, foot: number): void {
  const random = cosmeticRandom(9202);
  paintSaucer(context, foot * 0.92);
  at(context, away(ORIGIN, 3.75, foot * 1.18), 0, () => {
    paintSmallPot(context, random, 46);
    at(context, { x: -3, y: -3 }, 0, () => {
      paintSmallPot(context, random, 38);
    });
  });
  at(context, away(ORIGIN, 0.75, foot * 1.12), 0.9, () => {
    paintFallenLeaf(context);
  });
  at(context, away(ORIGIN, 2.45, foot * 1.08), 0, () => {
    paintSpill(context, random);
  });
}

/** The saucer under the pot: a low rim of clay around a little water. */
function paintSaucer(context: Context, radius: number): void {
  fill(
    context,
    glow(context, { x: -radius * 0.5, y: -radius * 0.55 }, 0, radius * 2.1, [
      toneColor(POT_CLAY, 2),
      toneColor(POT_CLAY, -6),
      toneColor(POT_CLAY, -16),
    ]),
    () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    },
  );
  stroke(context, toneColor(POT_CLAY, 12, 0.5), radius * 0.03, () => {
    context.arc(0, 0, radius * 0.96, 2.8, 5);
  });
  // The bottom of the saucer: wet clay under a thin film of water, with the faint light of the glass roof on it.
  fill(context, toneColor(POT_CLAY, -15), () => {
    traceOval(context, ORIGIN, radius * 0.9, radius * 0.9, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -radius * 0.3, y: -radius * 0.35 }, 0, radius, [
      hsl(150, 10, 34, 0.35),
      hsl(160, 14, 14, 0.5),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 0.9, radius * 0.9, 0, 0);
    },
  );
  stroke(context, hsl(40, 20, 80, 0.14), radius * 0.02, () => {
    context.arc(0, 0, radius * 0.84, 3.3, 4.4);
  });
}

/** A small empty clay pot from above: its rim, its inner wall, and its dark bottom with the hole in it. */
function paintSmallPot(context: Context, random: Random, radius: number): void {
  const tone = { ...POT_CLAY, hue: POT_CLAY.hue + between(random, -2, 2), lightness: 33 };
  fill(context, shade(0.3), () => {
    traceOval(context, { x: radius * 0.25, y: radius * 0.32 }, radius * 1.05, radius * 1.05, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -radius * 0.45, y: -radius * 0.45 }, 0, radius * 2, [
      toneColor(tone, 6),
      toneColor(tone, -8),
    ]),
    () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    },
  );
  fill(
    context,
    glow(context, { x: radius * 0.3, y: radius * 0.3 }, 0, radius, [
      toneColor(tone, -6),
      toneColor(tone, -20),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 0.82, radius * 0.82, 0, 0);
    },
  );
  fill(context, toneColor(tone, -22), () => {
    traceOval(context, { x: radius * 0.06, y: radius * 0.06 }, radius * 0.45, radius * 0.45, 0, 0);
  });
  fill(context, hsl(150, 30, 4), () => {
    traceOval(context, { x: radius * 0.06, y: radius * 0.06 }, radius * 0.1, radius * 0.1, 0, 0);
  });
}

/** A fallen leaf of a tomato plant: dull green, a little dry at its edge, with its middle vein. */
function paintFallenLeaf(context: Context): void {
  const leaf = () => {
    context.moveTo(-34, 0);
    context.quadraticCurveTo(-6, -22, 34, 0);
    context.quadraticCurveTo(-6, 22, -34, 0);
  };
  context.save();
  context.translate(3, 4);
  fill(context, shade(0.35), leaf);
  context.restore();
  fill(context, glow(context, { x: -8, y: -8 }, 0, 40, [hsl(84, 26, 30), hsl(70, 24, 20)]), leaf);
  stroke(context, hsl(70, 20, 40, 0.6), 1.2, () => {
    context.moveTo(-40, 1);
    context.quadraticCurveTo(0, -2, 30, 0);
  });
}

/** Spilt potting soil on the floor: a soft heap with crumbs around it. */
function paintSpill(context: Context, random: Random): void {
  const outline = blob(random, ORIGIN, 26, 0.4, 9, 0.6, 0.4);
  fill(context, toneColor(POT_SOIL, -2, 0.85), () => {
    traceBlob(context, outline, 0);
  });
  fill(context, toneColor(POT_SOIL, 6), () => {
    for (let crumb = 0; crumb < 30; crumb++) {
      const place = away(ORIGIN, random() * FULL, between(random, 4, 42));
      const size = between(random, 1, 3);
      traceOval(context, place, size, size * 0.8, 0, 0);
    }
  });
}

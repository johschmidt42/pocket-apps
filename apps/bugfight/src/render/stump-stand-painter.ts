import { paintCap, type CapLook } from "./forest-caps.ts";
import { branch, crack, trunkEdge, winding, yearRing } from "./forest-form-shapes.ts";
import { paintMossOnWood, paintWood, type Context } from "./forest-kit.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintCrumbs } from "./hall-painter.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import {
  away,
  between,
  blob,
  hsl,
  pick,
  toneColor,
  type Point,
  type Tone,
} from "./paint-shapes.ts";
import { paintYears } from "./sap-stump-painter.ts";

/**
 * The pictures of the stump of the workshops in the forest (the kind "stump" of `mound-painter.ts`): the cut disc of
 * wood on its top with the hollow in it, the bark on its sides, the roots on the floor, and the small things that only
 * this workshop has. All is seen from above. The light comes from the top left.
 */

const WOOD: Tone = { hue: 29, saturation: 30, lightness: 35 };
const BARK: Tone = { hue: 24, saturation: 20, lightness: 24 };
const MOSS: Tone[] = [
  { hue: 88, saturation: 34, lightness: 25 },
  { hue: 98, saturation: 32, lightness: 21 },
  { hue: 76, saturation: 34, lightness: 29 },
];
const SHADE = (alpha: number) => hsl(20, 36, 3, alpha);

/** The directions of the roots, as angles in the picture (y down). The foot of the stump is wider there. */
const ROOTS = [0.35, 1.2, 2.05, 2.95, 3.7, 4.55, 5.5];

/**
 * How far the side of the stump goes out at a height (0: the foot, 1: the top) in a direction, as a part of its radius:
 * the trunk is wider at its foot where a root begins.
 */
export function flareAt(angle: number, height: number): number {
  const near = ROOTS.reduce((most, one) => {
    const off = Math.atan2(Math.sin(angle - one), Math.cos(angle - one));
    return Math.max(most, Math.exp(-((off / 0.26) ** 2)));
  }, 0);
  return 0.2 * near * (1 - height) ** 2.4;
}

/** The hollow in the wood: its middle and its size, in the picture of the top. */
export type Hollow = Point & { wide: number; high: number };

/**
 * The top of the stump: a rim of bark, the cut wood with year rings and cracks, some moss at the edge, and the hollow
 * with the warm light of the workshop in it. `radius` is the radius of the top, `reach` half the size of the picture.
 */
export function paintStumpWood(
  context: Context,
  random: () => number,
  radius: number,
  reach: number,
  hollow: Hollow,
): void {
  fill(context, toneColor(BARK, -4), () => {
    traceOval(context, { x: 0, y: 0 }, reach * 1.1, reach * 1.1, 0, 0);
  });
  paintRim(context, random, radius);
  const wood = radius - 17;
  const heart = { x: -16, y: 12 };
  const edge = yearRing(wood, radius, heart, 96);
  const trace = () => {
    traceLine(context, edge, 0, true);
  };
  stroke(context, SHADE(0.7), 4, trace);
  fill(
    context,
    glow(context, { x: -70, y: -70 }, 0, radius * 1.75, [
      toneColor(WOOD, 9),
      toneColor(WOOD, 3),
      toneColor(WOOD, -5),
    ]),
    trace,
  );
  context.save();
  context.beginPath();
  trace();
  context.clip();
  // Stains, and worn places where she walks.
  for (let stain = 0; stain < 26; stain++) {
    const at = away({ x: 0, y: 0 }, random() * FULL, wood * Math.sqrt(random()));
    const size = between(random, 16, 56);
    const color = (alpha: number) =>
      stain % 3 === 0 ? hsl(34, 34, 58, alpha) : hsl(22, 36, 12, alpha);
    fill(context, glow(context, at, 0, size, [color(0.24), color(0)]), () => {
      traceOval(context, at, size, size, 0, 0);
    });
  }
  // The marks of the saw.
  stroke(context, hsl(24, 30, 10, 0.13), 1, () => {
    for (let line = -wood; line < wood; line += between(random, 4, 10)) {
      context.moveTo(-wood, line - 40);
      context.quadraticCurveTo(0, line + 10, wood, line + 34);
    }
  });
  paintYears(context, random, { wood, edge: radius, heart, tone: WOOD, scale: 0.42 });
  for (const [angle, from, wide] of [
    [0.06, 44, 9],
    [2.5, 26, 7],
    [4.62, 40, 8],
  ] as const) {
    const outline = crack(random, away(heart, angle, from), angle, wood - from + 20, wide);
    fill(context, toneColor(WOOD, 20, 0.5), () => {
      traceLine(
        context,
        outline.map((point) => ({ x: point.x + 1, y: point.y + 1.2 })),
        0,
        true,
      );
    });
    fill(context, hsl(20, 44, 6, 0.95), () => {
      traceLine(context, outline, 0, true);
    });
  }
  stroke(context, SHADE(0.28), 14, trace);
  context.restore();
  paintRimMoss(context, random, radius);
  paintHollow(context, random, hollow);
}

/** The rim of bark around the cut wood: its thin layers, and furrows that go into it from the outside. */
function paintRim(context: Context, random: () => number, radius: number): void {
  const edge = yearRing(radius * 1.02, radius, { x: 0, y: 0 }, 120);
  const light = context.createLinearGradient(-radius, -radius, radius, radius);
  light.addColorStop(0, toneColor(BARK, 12));
  light.addColorStop(0.5, toneColor(BARK, 4));
  light.addColorStop(1, toneColor(BARK, -5));
  fill(context, light, () => {
    traceLine(context, edge, 0, true);
  });
  const at = (angle: number, far: number) => away({ x: 0, y: 0 }, angle, far * trunkEdge(angle));
  for (const [lift, alpha] of [
    [-9, 0.7],
    [14, 0.4],
  ] as const) {
    stroke(context, toneColor(BARK, lift, alpha), 1.1, () => {
      for (let layer = 0; layer < 150; layer++) {
        const from = random() * FULL;
        const far = radius - between(random, 0, 17);
        traceLine(
          context,
          [0, 0.05, 0.1].map((turn) => at(from + turn, far + between(random, -1, 1))),
          0,
        );
      }
    });
  }
  for (let furrow = 0; furrow < 74; furrow++) {
    const angle = ((furrow + between(random, 0.1, 0.9)) / 74) * FULL;
    const deep = between(random, 5, 15);
    fill(context, SHADE(0.8), () => {
      traceLine(
        context,
        [
          at(angle - 0.014, radius * 1.04),
          at(angle, radius - deep),
          at(angle + 0.014, radius * 1.04),
        ],
        0,
        true,
      );
    });
  }
}

/** Soft moss that grows over the rim of the stump, mostly at its top right and at its bottom. */
function paintRimMoss(context: Context, random: () => number, radius: number): void {
  for (let patch = 0; patch < 22; patch++) {
    const angle = patch < 13 ? between(random, 0.9, 2.2) : between(random, 5, 6);
    const at = away({ x: 0, y: 0 }, angle, trunkEdge(angle) * (radius - between(random, -2, 12)));
    paintMossPatch(context, random, at, between(random, 7, 15), angle + Math.PI / 2);
  }
}

/** Paints one cushion of moss: a dark foot, and many fine dots that are lighter at the top left. */
function paintMossPatch(
  context: Context,
  random: () => number,
  at: Point,
  size: number,
  turn: number,
): void {
  const tone = pick(random, MOSS, BARK);
  fill(context, SHADE(0.4), () => {
    traceBlob(context, blob(random, { x: at.x + 2, y: at.y + 3 }, size, 0.3, 9, 0.65, turn), 0);
  });
  fill(context, toneColor(tone, -6), () => {
    traceBlob(context, blob(random, at, size, 0.3, 9, 0.65, turn), 0);
  });
  for (const [lift, by] of [
    [1, 0.4],
    [11, -0.8],
  ] as const) {
    fill(context, toneColor(tone, lift, 0.9), () => {
      for (let dot = 0; dot < size * 3; dot++) {
        const place = away(at, random() * FULL, size * 0.85 * Math.sqrt(random()));
        traceOval(context, { x: place.x + by, y: place.y + by }, 1.2, 1, 0, 0);
      }
    });
  }
}

/**
 * The hollow in the wood, the entrance of the workshop: a hole with a worn, thick lip. It is dark inside, and the warm
 * light of the workshop under it shines on its lower inner wall.
 */
function paintHollow(context: Context, random: () => number, hollow: Hollow): void {
  const { wide, high } = hollow;
  const outline = blob(random, { x: 0, y: 0 }, 1, 0.1, 13).map((point) => ({
    x: hollow.x + point.x * wide,
    y: hollow.y + point.y * high,
  }));
  const grown = (by: number) => () => {
    traceBlob(
      context,
      outline.map((point) => ({
        x: hollow.x + (point.x - hollow.x) * by,
        y: hollow.y + (point.y - hollow.y) * by,
      })),
      0,
    );
  };
  // The lip: the tree grew a thick ring around the hole, round and lit at its top left.
  fill(context, SHADE(0.35), () => {
    traceOval(context, { x: hollow.x + 4, y: hollow.y + 5 }, wide * 1.36, high * 1.38, 0, 0);
  });
  for (const [by, lift] of [
    [1.33, -7],
    [1.28, 1],
    [1.2, 7],
    [1.12, 3],
    [1.05, -6],
  ] as const) {
    fill(context, toneColor(WOOD, lift), grown(by));
  }
  stroke(context, toneColor(WOOD, 20, 0.5), 2, () => {
    context.arc(hollow.x, hollow.y, wide * 1.18, 1.02 * Math.PI, 1.62 * Math.PI);
  });
  stroke(context, toneColor(WOOD, -14, 0.5), 1, () => {
    for (let line = 0; line < 46; line++) {
      const angle = (line / 46) * FULL + between(random, -0.05, 0.05);
      const from = {
        x: hollow.x + Math.cos(angle) * wide * 1.05,
        y: hollow.y + Math.sin(angle) * high * 1.05,
      };
      const far = between(random, 1.14, 1.28);
      context.moveTo(from.x, from.y);
      context.lineTo(
        hollow.x + Math.cos(angle) * wide * far,
        hollow.y + Math.sin(angle) * high * far,
      );
    }
  });
  context.save();
  context.beginPath();
  grown(1)();
  context.clip();
  fill(context, hsl(22, 40, 5), grown(1.1));
  const lit = { x: hollow.x + wide * 0.25, y: hollow.y + high * 0.55 };
  fill(
    context,
    glow(context, lit, 0, wide * 1.15, [
      hsl(34, 90, 62, 0.95),
      hsl(28, 80, 40, 0.6),
      hsl(22, 60, 12, 0),
    ]),
    grown(1.1),
  );
  // The fibers of the wood run down its inner wall.
  stroke(context, hsl(22, 44, 10, 0.6), 1.2, () => {
    for (let fiber = 0; fiber < 34; fiber++) {
      const angle = (fiber / 34) * FULL + between(random, -0.06, 0.06);
      const inner = between(random, 0.6, 0.82);
      context.moveTo(hollow.x + Math.cos(angle) * wide, hollow.y + Math.sin(angle) * high);
      context.lineTo(
        hollow.x + Math.cos(angle) * wide * inner + 3,
        hollow.y + Math.sin(angle) * high * inner + 3,
      );
    }
  });
  fill(
    context,
    glow(context, { x: hollow.x - wide * 0.35, y: hollow.y - high * 0.7 }, 0, wide * 1.1, [
      hsl(20, 40, 2, 0.95),
      hsl(20, 40, 2, 0.7),
      hsl(20, 40, 2, 0),
    ]),
    grown(1.1),
  );
  context.restore();
  // A little of the light falls out over the wood.
  fill(
    context,
    glow(context, { x: hollow.x - wide, y: hollow.y + 10 }, 0, 90, [
      hsl(34, 80, 60, 0.16),
      hsl(32, 70, 50, 0),
    ]),
    () => {
      traceOval(context, { x: hollow.x - wide, y: hollow.y + 10 }, 90, 90, 0, 0);
    },
  );
}

/**
 * The bark on the sides of the stump, for the way around it (x) from its foot (the bottom) to its cut edge (the top): long
 * plates with deep dark furrows between them, and moss that climbs up from the foot. The picture repeats around the
 * stump: its left and right edge fit.
 */
export function paintStumpBark(context: Context, width: number, height: number): void {
  const random = cosmeticRandom(9161);
  const base = context.createLinearGradient(0, height, 0, 0);
  base.addColorStop(0, toneColor(BARK, -15));
  base.addColorStop(1, toneColor(BARK, -10));
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);
  /** Draws a thing at its place, and again at the other edge: the picture goes around. */
  const around = (draw: () => void) => {
    for (const shift of [-width, 0, width]) {
      context.save();
      context.translate(shift, 0);
      draw();
      context.restore();
    }
  };
  const columns = 30;
  for (let column = 0; column < columns; column++) {
    const x = ((column + 0.5) * width) / columns;
    let y = -between(random, 0, 50);
    while (y < height) {
      const long = between(random, 36, 92);
      const half = (width / columns) * between(random, 0.36, 0.5);
      const lean = between(random, -4, 4);
      const edge = (side: number) =>
        Array.from({ length: 6 }, (_, step) => {
          const part = step / 5;
          const round = step === 0 || step === 5 ? 0.5 : between(random, 0.82, 1.06);
          return { x: x + lean * part + side * half * round, y: y + long * part };
        });
      const left = edge(-1);
      const right = edge(1);
      const lift = between(random, -3, 6) + 5 * (1 - y / height);
      const fine = Array.from({ length: 4 }, () => {
        const across = between(random, -0.6, 0.6) * half;
        return [0.08, 0.36, 0.64, 0.92].map((part) => ({
          x: x + lean * part + across + between(random, -1.5, 1.5),
          y: y + long * part,
        }));
      });
      around(() => {
        fill(context, toneColor(BARK, lift), () => {
          traceLine(context, [...left, ...right.toReversed()], 0, true);
        });
        stroke(context, toneColor(BARK, lift - 10, 0.75), 1.3, () => {
          for (const line of fine) traceLine(context, line, 0);
        });
        stroke(context, toneColor(BARK, lift + 13, 0.6), 1.5, () => {
          traceLine(context, left, 0);
        });
        stroke(context, SHADE(0.55), 2, () => {
          traceLine(context, right, 0);
        });
      });
      y += long + between(random, 1, 5);
    }
  }
  for (let patch = 0; patch < 46; patch++) {
    const at = { x: random() * width, y: height * (1 - random() ** 1.5 * 0.95) };
    const size = between(random, 7, 18);
    const seed = Math.floor(random() * 2 ** 31);
    around(() => {
      paintMossPatch(context, cosmeticRandom(seed), at, size, Math.PI / 2);
    });
  }
}

/** The roots of the stump on the floor: they begin at its foot, bend, fork, and go under. `foot` is its radius. */
export function paintStumpRoots(context: Context, foot: number): void {
  const random = cosmeticRandom(9162);
  for (const angle of ROOTS) {
    const start = away({ x: 0, y: 0 }, angle, foot * 0.72);
    const points = winding(random, start, angle, foot * between(random, 0.6, 0.72), 4, 0.4);
    const thick = between(random, 66, 90);
    const fork = winding(
      random,
      points[2] ?? start,
      angle + pick(random, [-0.7, 0.7], 0.7),
      74,
      3,
      0.4,
    );
    for (const one of [
      branch(random, fork, thick * 0.42, 3, 0.3),
      branch(random, points, thick, 4, 0.3),
    ]) {
      paintWood(context, random, one, { ...BARK, lightness: 20 }, 6);
      paintMossOnWood(context, random, one, MOSS, 5);
    }
  }
}

/** The cap of an acorn, upside down, as a cup full of nails: its scaly wall from above, and the nails in it. */
export function paintAcornCup(context: Context, center: Point): void {
  const random = cosmeticRandom(9163);
  const radius = 18;
  fill(context, SHADE(0.5), () => {
    traceOval(context, { x: center.x + 4, y: center.y + 5 }, radius * 1.05, radius * 1.05, 0, 0);
  });
  fill(
    context,
    glow(context, { x: center.x - 6, y: center.y - 6 }, 0, radius * 1.7, [
      hsl(32, 34, 48),
      hsl(28, 32, 32),
      hsl(24, 32, 18),
    ]),
    () => {
      traceOval(context, center, radius, radius, 0, 0);
    },
  );
  // The scales of its wall, in two rings.
  for (const [far, count] of [
    [0.93, 22],
    [0.8, 19],
  ] as const) {
    stroke(context, hsl(24, 34, 14, 0.7), 1, () => {
      for (let scale = 0; scale < count; scale++) {
        const at = away(center, ((scale + far * 4) / count) * FULL, radius * far);
        context.moveTo(at.x + 2.2, at.y);
        context.arc(at.x, at.y, 2.2, 0, Math.PI);
      }
    });
  }
  fill(context, hsl(22, 40, 7), () => {
    traceOval(context, center, radius * 0.68, radius * 0.68, 0, 0);
  });
  // The nails lie in it crosswise; some lean over its wall.
  for (let nail = 0; nail < 8; nail++) {
    const angle = nail * 2.4 + between(random, -0.3, 0.3);
    const head = away(center, angle, radius * between(random, 0.5, 1.12));
    const foot = away(center, angle + Math.PI + between(random, -0.5, 0.5), radius * 0.45);
    stroke(context, SHADE(0.5), 2.2, () => {
      traceLine(context, [foot, head], 1.8);
    });
    stroke(context, hsl(212, 8, between(random, 48, 68)), 1.7, () => {
      traceLine(context, [foot, head], 0);
    });
    fill(context, hsl(210, 10, 76), () => {
      traceOval(context, head, 2.8, 2.8, 0, 0);
    });
    fill(context, hsl(210, 10, 46), () => {
      traceOval(context, { x: head.x + 0.6, y: head.y + 0.6 }, 1.5, 1.5, 0, 0);
    });
  }
}

/** The drawer of the matchbox: half its length and half its width, and the radius of the room that it takes. */
export const DRAWER_SIZE = { long: 31, wide: 19, reach: 37 };

/**
 * The drawer of a matchbox as a box for tools, from above: its thin walls of card, and in it a screw, a nut, a button and
 * two matches. `turn` is its direction in the picture.
 */
export function paintDrawer(context: Context, center: Point, turn: number): void {
  const { long, wide } = DRAWER_SIZE;
  context.save();
  context.translate(center.x, center.y);
  const box = (grow: number) => () => {
    context.rect(-long - grow, -wide - grow, 2 * (long + grow), 2 * (wide + grow));
  };
  // The shade falls to the bottom right in the picture, not in the box.
  context.save();
  context.translate(6, 8);
  context.rotate(turn);
  fill(context, SHADE(0.5), box(1));
  context.restore();
  context.rotate(turn);
  fill(context, hsl(36, 34, 60), box(0));
  fill(context, hsl(32, 30, 30), box(-3.5));
  fill(context, hsl(34, 32, 42), () => {
    context.rect(-long + 8, -wide + 8, 2 * long - 11.5, 2 * wide - 11.5);
  });
  stroke(context, hsl(38, 40, 76, 0.8), 1.2, () => {
    context.moveTo(-long, wide);
    context.lineTo(-long, -wide);
    context.lineTo(long, -wide);
  });
  // Two matches with dark blue heads.
  for (const [y, lean] of [
    [8, 1.5],
    [12, -0.5],
  ] as const) {
    stroke(context, SHADE(0.4), 3.4, () => {
      context.moveTo(-22, y + 1.8);
      context.lineTo(17, y + lean + 1.8);
    });
    stroke(context, hsl(36, 40, 66), 2.8, () => {
      context.moveTo(-22, y);
      context.lineTo(17, y + lean);
    });
    fill(context, hsl(214, 40, 30), () => {
      traceOval(context, { x: 18, y: y + lean }, 4, 2.8, 0, 0);
    });
  }
  // A screw with its thread.
  stroke(context, hsl(210, 8, 62), 3.2, () => {
    context.moveTo(-18, -8);
    context.lineTo(0, -3);
  });
  stroke(context, hsl(210, 10, 30, 0.8), 0.9, () => {
    for (let thread = 0; thread < 6; thread++) {
      const x = -13 + thread * 2.4;
      const y = -8 + (x + 18) * 0.28;
      context.moveTo(x - 0.6, y - 2.2);
      context.lineTo(x + 0.6, y + 2.2);
    }
  });
  fill(context, hsl(210, 10, 74), () => {
    traceOval(context, { x: -19, y: -8.3 }, 4.2, 4.2, 0, 0);
  });
  stroke(context, hsl(210, 10, 28), 1.2, () => {
    context.moveTo(-21.5, -10);
    context.lineTo(-16.5, -6.6);
  });
  // A button of green horn with four holes.
  const button = { x: 15, y: -6 };
  fill(context, SHADE(0.45), () => {
    traceOval(context, { x: button.x + 1.5, y: button.y + 2 }, 8.5, 8.5, 0, 0);
  });
  fill(
    context,
    glow(context, { x: button.x - 3, y: button.y - 3 }, 0, 13, [
      hsl(168, 34, 52),
      hsl(172, 40, 26),
    ]),
    () => {
      traceOval(context, button, 8.5, 8.5, 0, 0);
    },
  );
  fill(context, hsl(172, 40, 9), () => {
    for (const [x, y] of [
      [-2, -2],
      [2, -2],
      [-2, 2],
      [2, 2],
    ] as const) {
      traceOval(context, { x: button.x + x, y: button.y + y }, 1.1, 1.1, 0, 0);
    }
  });
  context.restore();
}

/** The caps of the small mushrooms at the rim of the stump. */
const STUMP_CAP: CapLook = {
  cap: { hue: 24, saturation: 42, lightness: 38 },
  middle: { hue: 20, saturation: 46, lightness: 25 },
  rim: { hue: 32, saturation: 30, lightness: 56 },
  skin: "stripes",
};

/** A group of small brown mushrooms that grow at the rim of the stump, with crumbs of wood around them. */
export function paintRimMushrooms(context: Context, center: Point, random: () => number): void {
  paintCrumbs(context, random, center, 24, 26, [0.7, 1.8]);
  for (const [x, y, radius] of [
    [12, 9, 5],
    [-13, 7, 6.5],
    [10, -9, 7.5],
    [-9, -11, 8],
    [0, 2, 11],
  ] as const) {
    context.save();
    context.translate(center.x + x, center.y + y);
    paintCap(context, random, STUMP_CAP, radius, radius * 0.7 + 2);
    context.restore();
  }
}

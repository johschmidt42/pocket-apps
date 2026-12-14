import {
  hewnBox,
  ORIGIN,
  paintBar,
  paintRivets,
  paintShade,
  shade,
  type Context,
  type Random,
} from "./cellar-form-kit.ts";
import { paintCork } from "./cellar-wine-things.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, hsl, toneColor, type Point, type Tone } from "./paint-shapes.ts";
import { at, within } from "./picnic-form-kit.ts";

/**
 * The pictures of the wine barrel of the workshops in chapter 5 (the kind "barrel" of `mound-painter.ts`): the head of a large
 * barrel that stands on the floor of the cellar, its staves with their iron hoops, and the crates and small barrels at its
 * foot. On the head stands the bench of the mechanic under a hanging lamp. All is seen from above, with the light from the
 * top left.
 */

const OAK: Tone = { hue: 26, saturation: 34, lightness: 33 };
const CRATE: Tone = { hue: 30, saturation: 26, lightness: 30 };
const IRON: Tone = { hue: 214, saturation: 8, lightness: 27 };
const STEEL: Tone = { hue: 210, saturation: 10, lightness: 52 };
/** The staves of the barrel: the same number on its sides (the picture of the sides goes around three times). */
const STAVES = 27;

/**
 * How far the edge of the barrel is from its middle in the direction `angle`, as a part of its radius: nearly a circle, but
 * each stave is a little flat. `angle` is in the picture (y down).
 */
export function barrelEdge(angle: number): number {
  const half = Math.PI / STAVES;
  const part = (((angle % (2 * half)) + 2 * half) % (2 * half)) - half;
  return (Math.cos(half) / Math.cos(part)) * (1 + 0.008 * Math.sin(2 * angle + 0.7));
}

const edgeLine = (radius: number, grow: number): Point[] =>
  Array.from({ length: STAVES * 4 }, (_, corner) => {
    const angle = (corner / (STAVES * 4)) * FULL;
    return away(ORIGIN, angle, radius * grow * barrelEdge(angle));
  });

/**
 * The head of the barrel: its boards lie a little deep in the ring of the staves, with an iron hoop around them, the stains
 * of glasses, and the burned sign of the wine maker. `reach` is half the size of the picture.
 */
export function paintBarrelHead(
  context: Context,
  random: Random,
  radius: number,
  reach: number,
): void {
  const ring = (grow: number) => () => {
    traceLine(context, edgeLine(radius, grow), 0, true);
  };
  fill(context, toneColor(IRON, -6), () => {
    context.rect(-reach, -reach, reach * 2, reach * 2);
  });
  // The ends of the staves: each shows its own wood.
  for (let stave = 0; stave < STAVES; stave++) {
    const [from, to] = [(stave / STAVES) * FULL, ((stave + 1) / STAVES) * FULL];
    const light = 9 * Math.cos((from + to) / 2 - 1.25 * Math.PI);
    const lift = light + 6 + between(random, -4, 4);
    const corners = [
      away(ORIGIN, from, radius * 0.86),
      away(ORIGIN, from, radius * 0.975 * barrelEdge(from)),
      away(ORIGIN, (from + to) / 2, radius * 0.975),
      away(ORIGIN, to, radius * 0.975 * barrelEdge(to)),
      away(ORIGIN, to, radius * 0.86),
    ];
    fill(context, toneColor(OAK, lift), () => {
      traceLine(context, corners, 0, true);
    });
    stroke(context, toneColor(OAK, lift - 18), 2.2, () => {
      traceLine(context, corners.slice(0, 2), 0);
    });
    stroke(context, toneColor(OAK, lift - 9, 0.6), 1, () => {
      for (const part of [0.3, 0.55, 0.8]) {
        const angle = from + (to - from) * part;
        const [near, far] = [
          away(ORIGIN, angle, radius * 0.88),
          away(ORIGIN, angle, radius * 0.96),
        ];
        context.moveTo(near.x, near.y);
        context.lineTo(far.x, far.y);
      }
    });
  }
  stroke(context, toneColor(IRON, -8), 11, ring(0.985));
  stroke(context, toneColor(IRON, 9), 5.5, ring(0.98));
  stroke(context, toneColor(IRON, 34, 0.7), 1.8, () => {
    context.arc(0, 0, radius * 0.975, 3.2, 4.8);
  });
  within(context, ring(0.87), () => {
    paintBoards(context, random, radius);
    // The head lies lower than the staves: their shade falls on it from the top left.
    for (let step = 0; step < 9; step++) {
      stroke(context, shade(0.09), 4 + step * 5, () => {
        traceOval(context, { x: 4, y: 6 }, radius * 0.885, radius * 0.885, 0, 0);
      });
    }
  });
  stroke(context, shade(0.6), 2.4, ring(0.868));
}

/** The boards of the head with their grain, the rings of wet glasses, and the burned sign: a bunch of grapes. */
function paintBoards(context: Context, random: Random, radius: number): void {
  context.save();
  context.rotate(0.22);
  const boards = 7;
  for (let board = 0; board < boards; board++) {
    const high = (radius * 1.8) / boards;
    const top = -radius * 0.9 + board * high;
    const tone = {
      ...OAK,
      hue: OAK.hue + between(random, -3, 3),
      lightness: 35 + between(random, -4, 4),
    };
    context.fillStyle = toneColor(tone, 0);
    context.fillRect(-radius, top, radius * 2, high);
    for (let line = 0; line < 9; line++) {
      const y = top + high * between(random, 0.06, 0.94);
      stroke(
        context,
        toneColor(tone, line % 2 === 0 ? -9 : 8, 0.4),
        between(random, 0.8, 2),
        () => {
          context.moveTo(-radius, y);
          context.bezierCurveTo(-radius * 0.3, y + 5, radius * 0.3, y - 5, radius, y + 2);
        },
      );
    }
    stroke(context, toneColor(tone, -24, 0.9), 2.6, () => {
      context.moveTo(-radius, top);
      context.lineTo(radius, top);
    });
    stroke(context, toneColor(tone, 14, 0.5), 1.4, () => {
      context.moveTo(-radius, top + 2.6);
      context.lineTo(radius, top + 2.6);
    });
  }
  context.restore();
  fill(
    context,
    glow(context, { x: -60, y: -60 }, 0, radius * 1.7, [
      hsl(34, 40, 78, 0.2),
      hsl(28, 40, 30, 0),
      hsl(20, 50, 4, 0.42),
    ]),
    () => {
      traceOval(context, ORIGIN, radius, radius, 0, 0);
    },
  );
  for (const [x, y, size, alpha] of [
    [-64, -44, 27, 0.34],
    [-38, -66, 25, 0.22],
    [60, 118, 24, 0.26],
  ] as const) {
    stroke(context, hsl(356, 42, 15, alpha), 4, () => {
      context.arc(x, y, size, 0.4, 5.7);
    });
    stroke(context, hsl(356, 42, 12, alpha), 1.4, () => {
      context.arc(x, y, size + 2, 1, 6);
    });
  }
  // The burned sign at the bottom left.
  const burn = hsl(20, 46, 10, 0.5);
  fill(context, burn, () => {
    [4, 3, 2, 1].forEach((count, row) => {
      for (let grape = 0; grape < count; grape++) {
        const place = { x: -92 + (grape - (count - 1) / 2) * 12, y: 92 + row * 10.5 };
        traceOval(context, place, 5, 5, 0, 0);
      }
    });
  });
  stroke(context, burn, 3, () => {
    context.moveTo(-92, 86);
    context.quadraticCurveTo(-90, 76, -82, 72);
  });
}

/** Half the size of the bench (its length goes along x). */
export const BENCH = { long: 62, high: 31 };

/**
 * The bench of the mechanic: a thick board on four corks, with his things on it: a vice with a thorn in it, a hammer, a nut
 * as an anvil, some nails and a drawing. Around its own middle.
 */
export function paintBench(context: Context, random: Random): void {
  const { long, high } = BENCH;
  const board = hewnBox(random, { left: -long, top: -high, right: long, bottom: high }, 1.2, 30);
  const trace = () => {
    traceLine(context, board, 0, true);
  };
  paintShade(context, board, 22, 0.95);
  const wood: Tone = { hue: 31, saturation: 32, lightness: 44 };
  fill(context, toneColor(wood, 0), trace);
  within(context, trace, () => {
    for (let line = 0; line < 13; line++) {
      const y = between(random, -high, high);
      stroke(
        context,
        toneColor(wood, line % 2 === 0 ? -11 : 9, 0.4),
        between(random, 0.7, 1.8),
        () => {
          context.moveTo(-long, y);
          context.bezierCurveTo(-long * 0.3, y + 4, long * 0.3, y - 4, long, y);
        },
      );
    }
    stroke(context, toneColor(wood, -24, 0.8), 2, () => {
      context.moveTo(-long, high * 0.2);
      context.lineTo(long, high * 0.22);
    });
    stroke(context, toneColor(wood, 18, 0.7), 3, () => {
      context.moveTo(-long, high);
      context.lineTo(-long + 1, -high + 1);
      context.lineTo(long, -high + 1);
    });
    stroke(context, shade(0.4), 4, () => {
      context.moveTo(long, -high);
      context.lineTo(long, high);
      context.lineTo(-long, high);
    });
  });
  // The drawing: a blue sheet with white lines.
  at(context, { x: -16, y: -6 }, -0.14, () => {
    fill(context, shade(0.4), () => {
      context.rect(-18, -13, 39, 30);
    });
    fill(context, hsl(212, 40, 34), () => {
      context.rect(-20, -15, 39, 30);
    });
    stroke(context, hsl(206, 40, 80, 0.8), 1.1, () => {
      traceOval(context, { x: -3, y: 0 }, 9, 9, 0, 0);
      traceOval(context, { x: -3, y: 0 }, 4, 4, 0, 0);
      for (let spoke = 0; spoke < 6; spoke++) {
        const [from, to] = [
          away({ x: -3, y: 0 }, (spoke / 6) * FULL, 4),
          away({ x: -3, y: 0 }, (spoke / 6) * FULL, 12),
        ];
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      }
      context.moveTo(11, -9);
      context.lineTo(16, -9);
      context.moveTo(11, -5);
      context.lineTo(16, -5);
    });
  });
  paintVice(context);
  // The hammer, and the nut that is an anvil.
  at(context, { x: 24, y: 17 }, 0.32, () => {
    paintBar(
      context,
      [
        { x: -20, y: 0 },
        { x: 15, y: 0 },
      ],
      4.6,
      { hue: 24, saturation: 36, lightness: 34 },
      4,
    );
    paintBar(
      context,
      [
        { x: 17, y: -8 },
        { x: 17, y: 8 },
      ],
      8.4,
      STEEL,
      4,
    );
  });
  const nut = Array.from({ length: 6 }, (_, corner) =>
    away({ x: 33, y: -13 }, (corner / 6) * FULL, 11),
  );
  fill(context, shade(0.5), () => {
    traceLine(
      context,
      nut.map(({ x, y }) => ({ x: x + 3, y: y + 4 })),
      0,
      true,
    );
  });
  fill(context, toneColor(STEEL, 2), () => {
    traceLine(context, nut, 0, true);
  });
  stroke(context, toneColor(STEEL, 26, 0.8), 1.4, () => {
    traceLine(context, nut.slice(2, 6), 0);
  });
  fill(context, hsl(20, 30, 8), () => {
    traceOval(context, { x: 33, y: -13 }, 5, 5, 0, 0);
  });
  for (const [x, y, turn] of [
    [-40, 20, 0.5],
    [-32, 23, -0.3],
    [-25, 18, 1.1],
  ] as const) {
    at(context, { x, y }, turn, () => {
      stroke(context, shade(0.45), 2.4, () => {
        context.moveTo(-6, 2);
        context.lineTo(6, 2);
      });
      stroke(context, toneColor(STEEL, 12), 1.8, () => {
        context.moveTo(-6, 0);
        context.lineTo(6, 0);
      });
      fill(context, toneColor(STEEL, 24), () => {
        traceOval(context, { x: -6, y: 0 }, 2.6, 2.6, 0, 0);
      });
    });
  }
}

/** The vice at the left end of the bench: two iron jaws on a screw, with a thorn between them. */
function paintVice(context: Context): void {
  at(context, { x: -51, y: -10 }, 0, () => {
    const red: Tone = { hue: 8, saturation: 40, lightness: 30 };
    paintBar(
      context,
      [
        { x: -23, y: 0 },
        { x: 8, y: 0 },
      ],
      5,
      STEEL,
      4,
    );
    paintBar(
      context,
      [
        { x: -22, y: -8 },
        { x: -22, y: 8 },
      ],
      3,
      STEEL,
      4,
    );
    for (const x of [-10, 2]) {
      fill(context, shade(0.5), () => {
        context.roundRect(x - 3, -10, 9, 26, 2);
      });
      fill(context, toneColor(red, -4), () => {
        context.roundRect(x - 5, -13, 9, 26, 2);
      });
      fill(context, toneColor(red, 12), () => {
        context.roundRect(x - 4, -12, 4, 23, 1.5);
      });
    }
  });
}

/**
 * The hanging lamp, from above: a shade of green tin with the cord in its middle. Its light comes out under the rim all
 * around it.
 */
export function paintHangingLamp(context: Context, radius: number): void {
  const tin: Tone = { hue: 160, saturation: 36, lightness: 19 };
  fill(
    context,
    glow(context, ORIGIN, 0, radius * 3.1, [
      hsl(38, 92, 72, 0.62),
      hsl(36, 88, 64, 0.42),
      hsl(32, 80, 54, 0.14),
      hsl(30, 80, 50, 0),
    ]),
    () => {
      traceOval(context, ORIGIN, radius * 3.1, radius * 3.1, 0, 0);
    },
  );
  const disc =
    (part: number, by = 0) =>
    () => {
      traceOval(context, { x: by, y: by }, radius * part, radius * part, 0, 0);
    };
  fill(context, hsl(40, 96, 80, 0.8), disc(1.12));
  fill(context, toneColor(tin, -16), disc(1.02));
  fill(
    context,
    glow(context, { x: -radius * 0.45, y: -radius * 0.5 }, 0, radius * 1.8, [
      toneColor(tin, 22),
      toneColor(tin, 3),
      toneColor(tin, -13),
    ]),
    disc(0.97),
  );
  stroke(context, toneColor(tin, -12, 0.6), radius * 0.05, disc(0.62));
  stroke(context, hsl(150, 30, 86, 0.5), radius * 0.07, () => {
    context.arc(0, 0, radius * 0.84, 3.4, 4.6);
  });
  fill(context, shade(0.5), disc(0.28, radius * 0.06));
  fill(context, toneColor(IRON, 2), disc(0.25));
  fill(context, toneColor(IRON, 24, 0.9), disc(0.13, -radius * 0.05));
  // The cord goes up to the vault, over our head.
  stroke(context, hsl(20, 22, 10), radius * 0.13, () => {
    context.moveTo(0, 0);
    context.quadraticCurveTo(radius * 0.06, -radius * 0.2, radius * 0.16, -radius * 0.34);
  });
}

/** A tin can with tools in it: a brush, a file, two sticks and a pencil look out of it. The reach is 30. */
export function paintToolCan(context: Context): void {
  const tools: [number, number, string, number][] = [
    [0.4, 27, hsl(24, 36, 38), 5],
    [1.7, 24, toneColor(STEEL, 6), 4],
    [2.9, 28, hsl(8, 40, 36), 4.6],
    [4.2, 23, hsl(204, 36, 40), 4.4],
    [5.3, 26, hsl(30, 30, 52), 4],
  ];
  fill(context, shade(0.45), () => {
    traceOval(context, { x: 5, y: 7 }, 21, 21, 0, 0);
  });
  fill(
    context,
    glow(context, { x: -8, y: -9 }, 0, 34, [toneColor(STEEL, 26), toneColor(STEEL, -8)]),
    () => {
      traceOval(context, ORIGIN, 20, 20, 0, 0);
    },
  );
  fill(context, hsl(216, 18, 9), () => {
    traceOval(context, ORIGIN, 17, 17, 0, 0);
  });
  for (const [angle, far, color, width] of tools) {
    const [from, to] = [away(ORIGIN, angle, 5), away(ORIGIN, angle, far)];
    stroke(context, shade(0.4), width, () => {
      context.moveTo(from.x + 3, from.y + 4);
      context.lineTo(to.x + 3, to.y + 4);
    });
    stroke(context, color, width, () => {
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    });
    stroke(context, hsl(36, 30, 84, 0.4), width * 0.3, () => {
      context.moveTo(from.x - 1, from.y - 1);
      context.lineTo(to.x - 1, to.y - 1);
    });
  }
}

/** Three old corks, the seats of the workshop. The reach is 32. */
export function paintCorks(context: Context, random: Random): void {
  for (const [x, y, turn] of [
    [-12, -13, 0.3],
    [15, 0, 1.6],
    [-9, 16, -0.5],
  ] as const) {
    at(context, { x, y }, turn, () => {
      paintCork(context, random, 15);
    });
  }
}

/**
 * The sides of the barrel, for a third of the way around it (x) from its foot (the bottom) to its rim (the top): the staves
 * with their joints and four iron hoops. The left and the right edge fit.
 */
export function paintBarrelSide(context: Context, width: number, height: number): void {
  const random = cosmeticRandom(9190);
  const staves = STAVES / 3;
  const wide = width / staves;
  for (let stave = 0; stave < staves; stave++) {
    const left = stave * wide;
    const tone = {
      ...OAK,
      hue: OAK.hue + between(random, -3, 3),
      lightness: 31 + between(random, -4, 4),
    };
    const light = context.createLinearGradient(left, 0, left + wide, 0);
    light.addColorStop(0, toneColor(tone, -8));
    light.addColorStop(0.35, toneColor(tone, 5));
    light.addColorStop(1, toneColor(tone, -6));
    context.fillStyle = light;
    context.fillRect(left, 0, wide + 1, height);
    for (let line = 0; line < 7; line++) {
      const x = left + wide * between(random, 0.1, 0.9);
      stroke(
        context,
        toneColor(tone, line % 2 === 0 ? -11 : 9, 0.35),
        between(random, 0.8, 2),
        () => {
          context.moveTo(x, 0);
          context.bezierCurveTo(x + 3, height * 0.3, x - 3, height * 0.7, x, height);
        },
      );
    }
    stroke(context, hsl(20, 40, 5, 0.9), 2.6, () => {
      context.moveTo(left, 0);
      context.lineTo(left, height);
    });
  }
  for (const [part, high] of [
    [0.04, 0.07],
    [0.22, 0.06],
    [0.62, 0.06],
    [0.9, 0.07],
  ] as const) {
    const [top, thick] = [part * height, high * height];
    context.fillStyle = shade(0.5);
    context.fillRect(0, top + thick, width, thick * 0.45);
    const light = context.createLinearGradient(0, top, 0, top + thick);
    light.addColorStop(0, toneColor(IRON, 22));
    light.addColorStop(0.3, toneColor(IRON, 4));
    light.addColorStop(1, toneColor(IRON, -13));
    context.fillStyle = light;
    context.fillRect(0, top, width, thick);
    for (let rust = 0; rust < 9; rust++) {
      const place = { x: between(random, 0.04, 0.96) * width, y: top + thick * random() };
      fill(context, hsl(18, 46, 24, 0.4), () => {
        traceOval(context, place, between(random, 6, 20), thick * 0.25, 0, 0);
      });
    }
    paintRivets(context, [{ x: width * 0.5, y: top + thick / 2 }], thick * 0.22, IRON);
  }
  const dark = context.createLinearGradient(0, height, 0, 0);
  dark.addColorStop(0, shade(0.72));
  dark.addColorStop(0.6, shade(0.22));
  dark.addColorStop(1, shade(0));
  context.fillStyle = dark;
  context.fillRect(0, 0, width, height);
}

/** The things on the floor around the foot of the barrel: two crates and two small barrels, deep in its shade. */
export function paintBarrelFoot(context: Context, foot: number): void {
  const random = cosmeticRandom(9191);
  for (const [angle, far, turn, size] of [
    [3.75, 0.93, 0.2, 84],
    [0.62, 0.97, -0.35, 92],
  ] as const) {
    at(context, away(ORIGIN, angle, foot * far), turn, () => {
      paintCrate(context, random, size);
    });
  }
  for (const [angle, far, size] of [
    [2.5, 0.98, 62],
    [5.55, 1, 70],
    [5.98, 1.14, 46],
  ] as const) {
    at(context, away(ORIGIN, angle, foot * far), random() * FULL, () => {
      paintKeg(context, random, size);
    });
  }
}

/** A crate of boards from above, with straw and the necks of three bottles in it. */
function paintCrate(context: Context, random: Random, half: number): void {
  const box = { left: -half, top: -half * 0.74, right: half, bottom: half * 0.74 };
  const outline = hewnBox(random, box, 1.5, 60);
  paintShade(context, outline, 26, 0.9);
  fill(context, toneColor(CRATE, -22), () => {
    traceLine(context, outline, 0, true);
  });
  stroke(context, hsl(36, 24, 36, 0.8), 2, () => {
    for (let straw = 0; straw < 60; straw++) {
      const from = {
        x: between(random, -0.82, 0.82) * half,
        y: between(random, -0.56, 0.56) * half,
      };
      const to = away(from, random() * FULL, 20);
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    }
  });
  for (const x of [-0.45, 0.05, 0.5]) {
    const place = { x: x * half, y: between(random, -0.2, 0.2) * half };
    for (const [color, size] of [
      [shade(0.5), 0.2],
      [hsl(140, 26, 13), 0.17],
      [hsl(142, 24, 24), 0.1],
      [hsl(28, 30, 38), 0.06],
    ] as const) {
      fill(context, color, () => {
        traceOval(context, place, half * size, half * size, 0, 0);
      });
    }
  }
  for (const [color, width, by] of [
    [shade(0.5), 17, 4],
    [toneColor(CRATE, -8), 15, 0],
    [toneColor(CRATE, 7), 6, -3],
  ] as const) {
    stroke(context, color, width, () => {
      traceLine(
        context,
        outline.map(({ x, y }) => ({ x: x * 0.93 + by * 0.6, y: y * 0.93 + by })),
        0,
        true,
      );
    });
  }
  paintRivets(
    context,
    [-1, 1].flatMap((x) => [-1, 1].map((y) => ({ x: x * half * 0.92, y: y * half * 0.68 }))),
    3.4,
    IRON,
  );
}

/** A small barrel that stands, from above: its boards in the ring of its staves and its hoop. */
function paintKeg(context: Context, random: Random, radius: number): void {
  const round = blob(random, ORIGIN, radius, 0.012, 26);
  paintShade(context, round, 24, 0.9);
  const tone: Tone = { ...OAK, lightness: 24 };
  fill(context, toneColor(IRON, -8), () => {
    traceBlob(context, round, 0);
  });
  fill(context, toneColor(tone, 8), () => {
    traceOval(context, ORIGIN, radius * 0.92, radius * 0.92, 0, 0);
  });
  within(
    context,
    () => {
      traceOval(context, ORIGIN, radius * 0.78, radius * 0.78, 0, 0);
    },
    () => {
      fill(context, toneColor(tone, -2), () => {
        context.rect(-radius, -radius, radius * 2, radius * 2);
      });
      stroke(context, toneColor(tone, -15), 2.4, () => {
        for (let board = -3; board <= 3; board++) {
          context.moveTo(-radius, board * radius * 0.27);
          context.lineTo(radius, board * radius * 0.27);
        }
      });
      stroke(context, shade(0.45), radius * 0.16, () => {
        traceOval(context, { x: 3, y: 4 }, radius * 0.8, radius * 0.8, 0, 0);
      });
    },
  );
}

import type { CanvasTexture } from "three";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, blob, FULL, hsl, type Point } from "./paint-shapes.ts";

/**
 * The painted pictures of the Thorn King (`models/thornking.ts`): his fur, his face with the old scars, his belly, the apple
 * and the leaves on his back, and the leaves of his heap. Also the things of his arena (`render/thornking-marks-view.ts`):
 * his chestnut husks and the rake. All are seen from above. The pictures of his body are in the units of the figure: y goes
 * up, and his head is at -y. The light comes from the top left.
 */

type Context = CanvasRenderingContext2D;

const CENTER: Point = { x: 0, y: 0 };

/** The sizes of the pictures of his body, in units of the figure. */
export const THORN_SKIRT = { width: 104, height: 122 } as const;
export const THORN_FACE = { width: 46, height: 66 } as const;
export const THORN_BELLY = { width: 78, height: 104 } as const;

/** Paints with y up, as the figure. */
function upright(
  size: { width: number; height: number },
  scale: number,
  paint: (context: Context) => void,
): HTMLCanvasElement {
  return canvasOf(size.width, size.height, scale, (context) => {
    context.scale(1, -1);
    paint(context);
  });
}

const fur = (lightness: number, alpha = 1) => hsl(28, 27, lightness, alpha);

/** One hair: a short line that bends. */
function hair(context: Context, at: Point, angle: number, long: number, bend: number): void {
  const middle = away(at, angle + bend, long * 0.55);
  const tip = away(at, angle, long);
  context.moveTo(at.x, at.y);
  context.quadraticCurveTo(middle.x, middle.y, tip.x, tip.y);
}

/** How much light a place of a round body gets: 1 at the top left, 0 at the bottom right. */
const litAt = ({ x, y }: Point, reach: number) =>
  Math.min(Math.max(0.5 + (-x + y) / (reach * 2.8), 0), 1);

/** The coarse fur around his body: it shows under the edge of his spines. */
export function paintThornSkirt(): HTMLCanvasElement {
  return upright(THORN_SKIRT, 4, (context) => {
    const random = cosmeticRandom(9201);
    const rim = (part: number, angle: number): Point => ({
      x: Math.cos(angle) * 42 * part,
      y: Math.sin(angle) * 51 * part,
    });
    fill(context, fur(11), () => {
      traceOval(context, CENTER, 42, 51, 0, 0);
    });
    for (let ring = 0; ring < 5; ring++) {
      for (let index = 0; index < 190; index++) {
        const angle = ((index + random()) / 190) * FULL;
        const at = rim(1.02 - ring * 0.06, angle);
        const light = 10 + 24 * litAt(at, 50) + between(random, -5, 7);
        stroke(context, fur(light), between(random, 0.7, 1.5), () => {
          // His hairs lie to his tail.
          const back = Math.sin(angle) < 0 ? (Math.cos(angle) > 0 ? 0.4 : -0.4) : 0;
          hair(
            context,
            at,
            angle + back + between(random, -0.35, 0.35),
            between(random, 5, 10),
            0.3,
          );
        });
      }
    }
  });
}

/** The outline of his face, his right half: broad at his forehead, with a long snout. */
const FACE_HALF: readonly (readonly [number, number])[] = [
  [6, 28],
  [15, 24],
  [19.5, 14],
  [19, 3],
  [14.5, -7],
  [8.6, -15],
  [5.4, -22],
  [4.4, -28],
  [2, -30.5],
];

const FACE_OUTLINE: Point[] = [
  ...FACE_HALF.map(([x, y]) => ({ x, y })),
  ...[...FACE_HALF].reverse().map(([x, y]) => ({ x: -x, y })),
];

/** An old scar: a pale line without fur, with a dark edge and the marks of its healing across it. */
function paintScar(context: Context, from: Point, to: Point): void {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  stroke(context, hsl(14, 30, 11, 0.9), 2.1, () => {
    traceLine(context, [from, to], 0);
  });
  stroke(context, hsl(14, 26, 46), 1, () => {
    traceLine(context, [from, to], 0.2);
  });
  stroke(context, hsl(14, 28, 38, 0.95), 0.6, () => {
    for (let step = 1; step < 5; step++) {
      const at = away(from, angle, (long * step) / 5);
      const one = away(at, angle + Math.PI / 2 - 0.2, 1.7);
      const two = away(at, angle - Math.PI / 2 - 0.2, 1.7);
      context.moveTo(one.x, one.y);
      context.lineTo(two.x, two.y);
    }
  });
}

/**
 * His face from above: coarse fur that lies from his nose to his forehead, a dark mask over his eyes, a gray snout, and
 * three scars of old fights. His eyes, his brows, his teeth and his nose are parts of the figure.
 */
export function paintThornFace(): HTMLCanvasElement {
  return upright(THORN_FACE, 9, (context) => {
    const random = cosmeticRandom(9227);
    fill(context, fur(15), () => {
      traceBlob(context, FACE_OUTLINE, 0);
    });
    const places: Point[] = [];
    while (places.length < 1500) {
      const at = { x: between(random, -21, 21), y: between(random, -31, 29) };
      const half = halfWidthAt(at.y);
      if (Math.abs(at.x) < half) places.push(at);
    }
    // From his forehead to his nose: each hair lies over the root of the one behind it.
    places.sort((one, two) => two.y - one.y);
    for (const at of places) {
      const edge = Math.abs(at.x) / halfWidthAt(at.y);
      // The dark mask runs from his eyes along his snout. Between it, his snout and his cheeks are lighter.
      const mask = Math.max(0, 1 - Math.hypot((Math.abs(at.x) - 9) / 6.5, (at.y - 1) / 9));
      const snout = at.y < -8 ? 0.7 : 0;
      const light =
        15 +
        17 * litAt(at, 24) +
        7 * snout * (1 - edge) -
        16 * mask -
        8 * edge ** 3 +
        between(random, -4, 6);
      const out = (at.x / 20) * 0.95;
      stroke(context, fur(Math.max(light, 5)), between(random, 0.35, 0.95), () => {
        hair(
          context,
          at,
          Math.PI / 2 - out + between(random, -0.25, 0.25),
          between(random, 3, 6.5) * (at.y < -12 ? 0.6 : 1),
          between(random, -0.3, 0.3),
        );
      });
    }
    // The deep line between his brows, and the wrinkles of his snout: he shows his teeth.
    stroke(context, fur(6, 0.8), 1.2, () => {
      context.moveTo(-0.6, 9);
      context.quadraticCurveTo(0.5, 3, 0, -4);
    });
    for (const [index, y] of [-11, -14.4, -17.6].entries())
      for (const [color, width, by] of [
        [fur(7, 0.85), 1, 0],
        [fur(44, 0.5), 0.45, 0.9],
      ] as const)
        stroke(context, color, width, () => {
          const half = 6.4 - index * 1.1;
          context.moveTo(-half, y + by + 2.2);
          context.quadraticCurveTo(0, y + by - 1.6, half, y + by + 2.2);
        });
    paintScar(context, { x: -15.5, y: 13 }, { x: -5.5, y: -8.5 });
    paintScar(context, { x: 3, y: -7 }, { x: 8.4, y: -13 });
    paintScar(context, { x: 12, y: 17 }, { x: 16, y: 8 });
  });
}

/** The half of the width of his face at a height. */
function halfWidthAt(y: number): number {
  let last = FACE_HALF[0] ?? [6, 28];
  for (const corner of FACE_HALF) {
    if (y >= corner[1]) {
      const part = (last[1] - y) / Math.max(last[1] - corner[1], 0.01);
      return Math.max(last[0] + (corner[0] - last[0]) * Math.min(Math.max(part, 0), 1), 0.5);
    }
    last = corner;
  }
  return 0.5;
}

/** His belly while he lies on his back: a fat dome of dull fur, thin in the middle, with the fold of his skin. */
export function paintThornBelly(): HTMLCanvasElement {
  return upright(THORN_BELLY, 6, (context) => {
    const random = cosmeticRandom(9241);
    const shape = blob(random, CENTER, 35, 0.05, 14, 1.34);
    fill(context, hsl(26, 30, 12), () => {
      traceBlob(context, shape, 0);
    });
    fill(
      context,
      glow(context, { x: -9, y: 14 }, 0, 58, [
        hsl(26, 27, 47),
        hsl(25, 28, 37),
        hsl(24, 30, 22),
        hsl(24, 32, 12),
      ]),
      () => {
        traceBlob(
          context,
          shape.map(({ x, y }) => ({ x: x * 0.95, y: y * 0.95 })),
          0,
        );
      },
    );
    for (let index = 0; index < 1500; index++) {
      const angle = random() * FULL;
      const far = Math.sqrt(random());
      // The middle of his belly has almost no hair.
      if (far < 0.42 && random() < 0.75) continue;
      const at = { x: Math.cos(angle) * 33 * far, y: Math.sin(angle) * 45 * far };
      const light = 14 + 27 * litAt(at, 42) + between(random, -6, 9);
      stroke(context, hsl(27, 26, light, 0.75), between(random, 0.35, 0.95), () => {
        hair(context, at, angle + between(random, -0.5, 0.5), between(random, 3, 7), 0.3);
      });
    }
    // Folds of fat, and a scar.
    for (const [y, half] of [
      [16, 17],
      [-4, 21],
      [-22, 16],
    ] as const)
      for (const [color, width, by] of [
        [hsl(22, 34, 15, 0.6), 1.6, 0],
        [hsl(28, 28, 56, 0.35), 0.9, 1.7],
      ] as const)
        stroke(context, color, width, () => {
          context.moveTo(-half, y + by + 3);
          context.quadraticCurveTo(0, y + by - 5, half, y + by + 3);
        });
    paintScar(context, { x: 9, y: 9 }, { x: 17, y: -9 });
  });
}

/** An apple that lay in the grass for a long time: dull dark red, with a brown bad place, a hole of a worm and its stem. */
export function paintThornApple(): HTMLCanvasElement {
  return canvasOf(40, 40, 6, (context) => {
    paintApple(context, 17);
  });
}

function paintApple(context: Context, radius: number): void {
  const random = cosmeticRandom(9257);
  const shape = blob(random, CENTER, radius, 0.05, 11);
  fill(context, hsl(8, 60, 11), () => {
    traceBlob(context, shape, 0);
  });
  fill(
    context,
    glow(context, { x: -radius * 0.36, y: -radius * 0.4 }, 0, radius * 1.6, [
      hsl(12, 58, 43),
      hsl(8, 60, 30),
      hsl(4, 60, 17),
      hsl(2, 55, 9),
    ]),
    () => {
      traceBlob(
        context,
        shape.map(({ x, y }) => ({ x: x * 0.96, y: y * 0.96 })),
        0,
      );
    },
  );
  for (let line = 0; line < 40; line++) {
    const angle = random() * FULL;
    stroke(context, hsl(24, 58, between(random, 26, 44), 0.28), radius * 0.035, () => {
      const from = away(CENTER, angle, radius * between(random, 0.2, 0.4));
      const to = away(CENTER, angle + 0.1, radius * between(random, 0.55, 0.92));
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
    });
  }
  // The bad place.
  const bad = { x: radius * 0.38, y: radius * 0.3 };
  for (const [size, color] of [
    [0.42, hsl(24, 48, 18, 0.9)],
    [0.3, hsl(26, 44, 25)],
    [0.14, hsl(20, 50, 10)],
  ] as const)
    fill(context, color, () => {
      traceBlob(context, blob(random, bad, radius * size, 0.16, 9), 0);
    });
  // The hollow of its stem, and the stem.
  fill(
    context,
    glow(context, CENTER, 0, radius * 0.34, [hsl(20, 60, 6, 0.95), hsl(10, 60, 12, 0)]),
    () => {
      traceOval(context, CENTER, radius * 0.34, radius * 0.3, 0, 0);
    },
  );
  stroke(context, hsl(26, 36, 16), radius * 0.14, () => {
    context.moveTo(0, 0);
    context.quadraticCurveTo(radius * 0.06, -radius * 0.3, radius * 0.24, -radius * 0.52);
  });
}

/** The leaves of the garden: of the oak, of the beech, of the birch and of the maple. */
const LEAVES = ["oak", "beech", "birch", "maple"] as const;
type LeafKind = (typeof LEAVES)[number];

/** The colors of each one: dull rust, brown and old ochre. Nothing is as bright as pollen. */
const LEAF_TONES: Record<LeafKind, { hue: number; saturation: number; lightness: number }> = {
  oak: { hue: 24, saturation: 50, lightness: 40 },
  beech: { hue: 17, saturation: 58, lightness: 40 },
  birch: { hue: 33, saturation: 50, lightness: 43 },
  maple: { hue: 11, saturation: 60, lightness: 37 },
};

/** The lobes of the leaf of a maple: their angle from the tip, and how far they reach. */
const MAPLE: readonly (readonly [number, number])[] = [
  [0, 1],
  [0.2, 0.66],
  [0.32, 0.7],
  [0.52, 0.42],
  [0.88, 0.92],
  [1.06, 0.62],
  [1.2, 0.64],
  [1.5, 0.4],
  [1.95, 0.62],
  [2.35, 0.34],
  [2.9, 0.3],
];

/** The outline of a leaf with the length 2: its tip is at (0, -1), its stem at (0, 0.8). */
function leafOutline(kind: LeafKind): Point[] {
  if (kind === "maple") {
    const right = MAPLE.map(([angle, far]) => ({
      x: Math.sin(angle) * far,
      y: -Math.cos(angle) * far + 0.06,
    }));
    return [...right, ...[...right].reverse().map(({ x, y }) => ({ x: -x, y }))];
  }
  const steps = 26;
  const right = Array.from({ length: steps + 1 }, (_, index) => {
    const part = index / steps;
    const round = Math.sin(Math.PI * part);
    const half = {
      oak: 0.44 * round ** 0.6 * (1 + 0.32 * Math.sin(part * Math.PI * 9 - 1)),
      beech: 0.46 * round ** 0.8 * (1 + 0.04 * (index % 2)),
      birch: 0.56 * Math.sin(Math.PI * part ** 1.6) ** 0.9 * (1 + 0.1 * (index % 2)),
    }[kind];
    return { x: half, y: -1 + 1.8 * part };
  });
  return [...right, ...[...right].reverse().map(({ x, y }) => ({ x: -x, y }))];
}

/** Paints a dry leaf around (0, 0). `size`: the half of its length. */
function paintLeafOf(context: Context, kind: LeafKind, size: number, seed: number): void {
  const random = cosmeticRandom(seed);
  const { hue, saturation, lightness } = LEAF_TONES[kind];
  const tone = (by: number, alpha = 1) => hsl(hue, saturation, lightness + by, alpha);
  const outline = leafOutline(kind).map(({ x, y }) => ({ x: x * size, y: y * size }));
  const trace = () => {
    traceLine(context, outline, 0, true);
  };
  stroke(context, tone(-22), size * 0.07, () => {
    context.moveTo(0, size * 0.6);
    context.quadraticCurveTo(size * 0.04, size * 0.86, size * 0.12, size * 0.98);
  });
  fill(context, tone(0), trace);
  context.save();
  context.beginPath();
  trace();
  context.clip();
  // One half of the leaf is in the light: it is bent along its middle vein.
  const across = context.createLinearGradient(-size * 0.5, -size * 0.2, size * 0.5, size * 0.2);
  across.addColorStop(0, tone(9));
  across.addColorStop(0.49, tone(2));
  across.addColorStop(0.51, tone(-8));
  across.addColorStop(1, tone(-17));
  context.fillStyle = across;
  context.fillRect(-size, -size, size * 2, size * 2);
  for (let spot = 0; spot < 16; spot++) {
    const at = { x: between(random, -0.7, 0.7) * size, y: between(random, -0.9, 0.8) * size };
    fill(context, hsl(hue - 6, saturation, between(random, 13, 27), 0.4), () => {
      traceBlob(context, blob(random, at, size * between(random, 0.03, 0.13), 0.3, 7), 0);
    });
  }
  // The dry edge.
  stroke(context, tone(-22, 0.75), size * 0.07, trace);
  const veins: [Point, Point][] =
    kind === "maple"
      ? [0, 0.88, -0.88, 1.95, -1.95].map((angle) => [
          { x: 0, y: size * 0.28 },
          { x: Math.sin(angle) * size * 0.8, y: -Math.cos(angle) * size * 0.8 },
        ])
      : [-0.55, -0.25, 0.05, 0.35].flatMap((y) =>
          [-1, 1].map((side): [Point, Point] => [
            { x: 0, y: (y + 0.16) * size },
            { x: side * size * 0.48, y: (y - 0.14) * size },
          ]),
        );
  for (const [color, width, by] of [
    [tone(-19, 0.75), 0.05, 0.012],
    [tone(16, 0.6), 0.024, -0.012],
  ] as const)
    stroke(context, color, size * width, () => {
      context.moveTo(size * by, size * 0.8);
      context.lineTo(size * by, -size * 0.9);
      for (const [from, to] of veins) {
        context.moveTo(from.x + size * by, from.y);
        context.lineTo(to.x + size * by, to.y);
      }
    });
  context.restore();
}

/** A leaf that sticks on his back: 0 of the maple, 1 of the oak. It has its shade on his spines. */
export function paintThornLeaf(kind: 0 | 1): HTMLCanvasElement {
  return canvasOf(44, 44, 5, (context) => {
    context.save();
    context.shadowColor = "rgba(8, 5, 4, 0.75)";
    context.shadowBlur = 9;
    context.shadowOffsetX = 5;
    context.shadowOffsetY = 7;
    fill(context, "#201008", () => {
      traceOval(context, CENTER, 9, 13, 0, 0);
    });
    context.restore();
    paintLeafOf(context, kind === 0 ? "maple" : "oak", 18, 9283 + kind);
  });
}

/** The pixels of one leaf in the picture of all leaves. */
const LEAF_CELL = 128;

let leaves: CanvasTexture | null = null;

/** The four leaves in one picture, two by two: the heap over him, the leaves in the air and his shots use it. */
export function thornLeafTexture(): CanvasTexture {
  leaves ??= textureOf(
    canvasOf(2, 2, LEAF_CELL, (context) => {
      LEAVES.forEach((kind, index) => {
        context.save();
        context.translate((index % 2) - 0.5, index < 2 ? 0.5 : -0.5);
        paintLeafOf(context, kind, 0.46, 9301 + index);
        context.restore();
      });
    }),
  );
  return leaves;
}

/** The things in the picture of all shots, in their cells: four leaves, an apple and a husk. */
export const THORN_CELLS = { leaf: 0, apple: 4, husk: 5 } as const;

/** The leaves, the apple and the husk in one picture, four in a row: his shots and the leaves in the air use it. */
export function paintThornThings(): HTMLCanvasElement {
  return canvasOf(4, 2, LEAF_CELL, (context) => {
    const cell = (index: number, paint: () => void) => {
      context.save();
      context.translate((index % 4) - 1.5, index < 4 ? -0.5 : 0.5);
      paint();
      context.restore();
    };
    LEAVES.forEach((kind, index) => {
      cell(index, () => {
        paintLeafOf(context, kind, 0.46, 9301 + index);
      });
    });
    const apple = paintThornApple();
    cell(THORN_CELLS.apple, () => {
      context.drawImage(apple, -0.5, -0.5, 1, 1);
    });
    const husk = paintThornHusk();
    cell(THORN_CELLS.husk, () => {
      context.drawImage(husk, -0.5, -0.5, 1, 1);
    });
  });
}

/** The half of the size of the picture of a husk to the radius of its shell. */
export const HUSK_FILLS = 0.62;

/** A husk of a chestnut: a green-brown ball of spines with a split, and the dark nut shines in it. */
export function paintThornHusk(): HTMLCanvasElement {
  return canvasOf(100, 100, 2.4, (context) => {
    const random = cosmeticRandom(9341);
    const radius = 50 * HUSK_FILLS;
    const spines = (from: number, to: number, count: number, lightness: number) => {
      stroke(context, hsl(48, 34, lightness), 1.7, () => {
        for (let index = 0; index < count; index++) {
          const angle = ((index + random()) / count) * FULL;
          const at = away(CENTER, angle, radius * from);
          const tip = away(CENTER, angle + between(random, -0.16, 0.16), radius * to);
          context.moveTo(at.x, at.y);
          context.lineTo(tip.x, tip.y);
        }
      });
    };
    spines(0.7, 1.55, 58, 15);
    fill(
      context,
      glow(context, { x: -10, y: -12 }, 0, radius * 1.6, [
        hsl(50, 34, 32),
        hsl(46, 36, 21),
        hsl(40, 36, 10),
      ]),
      () => {
        traceOval(context, CENTER, radius, radius, 0, 0);
      },
    );
    spines(0.45, 1.28, 46, 24);
    spines(0.12, 0.8, 30, 37);
    // The split, and the nut in it.
    fill(context, hsl(42, 26, 42), () => {
      traceOval(context, { x: 2, y: 2 }, radius * 0.72, radius * 0.4, 0.5, 0);
    });
    fill(
      context,
      glow(context, { x: -4, y: -3 }, 0, radius * 0.8, [
        hsl(20, 55, 36),
        hsl(16, 60, 18),
        hsl(12, 60, 8),
      ]),
      () => {
        traceOval(context, { x: 2, y: 2 }, radius * 0.6, radius * 0.29, 0.5, 0);
      },
    );
  });
}

/** The size of the head of the rake in field units: its bar goes along y, its teeth point to +x. */
export const RAKE_HEAD = { width: 74, height: 190 } as const;
/** The size of its handle: it goes along x. Its end at -x is at the bar. */
export const RAKE_HANDLE = { width: 330, height: 26 } as const;

/** The head of an old iron rake that lies on its back: a rusty bar, and the teeth stand up to the camera. */
export function paintRakeHead(): HTMLCanvasElement {
  return canvasOf(RAKE_HEAD.width, RAKE_HEAD.height, 2.4, (context) => {
    const random = cosmeticRandom(9371);
    const teeth = 9;
    const long = RAKE_HEAD.height - 24;
    const shadow = (paint: () => void) => {
      context.save();
      context.shadowColor = "rgba(6, 4, 3, 0.8)";
      context.shadowBlur = 9;
      context.shadowOffsetX = 9;
      context.shadowOffsetY = 11;
      paint();
      context.restore();
    };
    const tooth = (index: number) => {
      const y = ((index + 0.5) / teeth - 0.5) * long;
      return { y, bent: index === 2 ? 7 : index === 6 ? -5 : 0 };
    };
    shadow(() => {
      stroke(context, hsl(18, 30, 13), 11, () => {
        context.moveTo(-20, -long / 2);
        context.lineTo(-20, long / 2);
      });
      for (let index = 0; index < teeth; index++) {
        const { y, bent } = tooth(index);
        fill(context, hsl(16, 34, 16), () => {
          context.moveTo(-22, y - 5);
          context.lineTo(29, y + bent);
          context.lineTo(-22, y + 5);
          context.closePath();
        });
      }
    });
    for (let index = 0; index < teeth; index++) {
      const { y, bent } = tooth(index);
      const metal = context.createLinearGradient(-20, 0, 29, 0);
      metal.addColorStop(0, hsl(16, 42, 24));
      metal.addColorStop(0.55, hsl(20, 26, 36));
      metal.addColorStop(1, hsl(28, 10, 66));
      fill(context, metal, () => {
        context.moveTo(-20, y - 4);
        context.lineTo(27, y + bent - 0.6);
        context.lineTo(-20, y + 1.2);
        context.closePath();
      });
    }
    stroke(context, hsl(18, 38, 27), 7.5, () => {
      context.moveTo(-20.5, -long / 2);
      context.lineTo(-20.5, long / 2);
    });
    stroke(context, hsl(24, 26, 48, 0.85), 2, () => {
      context.moveTo(-23, -long / 2 + 2);
      context.lineTo(-23, long / 2 - 4);
    });
    // Rust.
    for (let spot = 0; spot < 34; spot++) {
      const at = { x: -20.5 + between(random, -4, 4), y: between(random, -0.5, 0.5) * long };
      fill(context, hsl(between(random, 12, 24), 62, between(random, 18, 34), 0.6), () => {
        traceBlob(context, blob(random, at, between(random, 1, 3), 0.3, 6), 0);
      });
    }
  });
}

/** The handle of the rake: old gray wood with a grain and a worn end. */
export function paintRakeHandle(): HTMLCanvasElement {
  return canvasOf(RAKE_HANDLE.width, RAKE_HANDLE.height, 2, (context) => {
    const random = cosmeticRandom(9391);
    const half = RAKE_HANDLE.width / 2 - 6;
    stroke(context, hsl(28, 24, 12), 15, () => {
      context.moveTo(-half, 0);
      context.lineTo(half, 0);
    });
    stroke(context, hsl(30, 22, 34), 11.5, () => {
      context.moveTo(-half, -0.8);
      context.lineTo(half, -0.8);
    });
    stroke(context, hsl(34, 20, 52, 0.75), 3, () => {
      context.moveTo(-half, -3.4);
      context.lineTo(half, -3.4);
    });
    for (let line = 0; line < 60; line++) {
      const x = between(random, -half, half - 30);
      const y = between(random, -5, 5);
      stroke(context, hsl(26, 26, between(random, 16, 30), 0.6), 0.8, () => {
        context.moveTo(x, y);
        context.lineTo(x + between(random, 12, 40), y + between(random, -0.6, 0.6));
      });
    }
    // The iron ring that holds it.
    stroke(context, hsl(20, 34, 25), 15, () => {
      context.moveTo(-half + 2, 0);
      context.lineTo(-half + 14, 0);
    });
  });
}

import type { KnightPlateName } from "../content/greenknight.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, FULL, hsl, type Point } from "./paint-shapes.ts";

/**
 * The painted pictures of the Green Knight (`models/greenknight.ts`): the five plates of his old armor (dark green iron with
 * a rim of dull old gold, scars and dents), whole, cracked and almost broken; his two wing covers with the brown stripe of
 * his back; his sword; his crest of dried petals; and his shield. All are seen from above, in the units of the figure: y
 * goes up, and his head is at -y.
 */

type Context = CanvasRenderingContext2D;

/** The pixels of one unit of the figure. */
const SCALE = 6;

const LINE = "#141a0e";
const iron = (lightness: number, alpha = 1) => hsl(84, 26, lightness * 0.88, alpha);
const gold = (lightness: number, alpha = 1) => hsl(40, 46, lightness * 0.9, alpha);

/** Paints with y up, as the figure. */
function upright(
  width: number,
  height: number,
  paint: (context: Context) => void,
): HTMLCanvasElement {
  return canvasOf(width, height, SCALE, (context) => {
    context.scale(1, -1);
    paint(context);
  });
}

/** The right half of an outline and its mirror picture: one closed outline. */
function bothHalves(half: readonly (readonly [number, number])[]): Point[] {
  const right = half.map(([x, y]) => ({ x, y }));
  const left = right.map(({ x, y }) => ({ x: -x, y })).reverse();
  return [...right, ...left];
}

/** The size of the picture of a plate and the outline of the plate in it. A point that comes two times is a sharp corner. */
type PlateShape = { width: number; height: number; outline: Point[]; seed: number };

/** The outline of the plate on his right side: long, with a point at the back. The left one is its mirror picture. */
const FLANK: readonly (readonly [number, number])[] = [
  [-5.5, -20],
  [4, -21.5],
  [7.4, -14],
  [7.6, 2],
  [5.4, 15],
  [0.6, 22],
  [0.6, 22],
  [-3.6, 13],
  [-6, -4],
];

const PLATE_SHAPES: Record<KnightPlateName, PlateShape> = {
  // The chanfron: the helmet of a war horse. Wide at his eyes, narrow at his nose.
  helm: {
    ...{ width: 24, height: 42, seed: 7101 },
    outline: bothHalves([
      [3.5, 16.5],
      [8.4, 13],
      [9.6, 5],
      [6.2, 0.5],
      [6.6, -5],
      [4.6, -14],
      [2.6, -19],
      [2.6, -19],
    ]),
  },
  // The saddle over his neck and his shoulders.
  collar: {
    ...{ width: 40, height: 34, seed: 7129 },
    outline: bothHalves([
      [5, -11.5],
      [13, -14.5],
      [13, -14.5],
      [17.6, -4],
      [16, 7],
      [9, 12],
      [3, 14.6],
      [3, 14.6],
    ]),
  },
  right: { ...{ width: 19, height: 47, seed: 7151 }, outline: FLANK.map(([x, y]) => ({ x, y })) },
  left: {
    ...{ width: 19, height: 47, seed: 7177 },
    outline: FLANK.map(([x, y]) => ({ x: -x, y })),
  },
  // The plate over the end of his back: it runs down to his sword.
  croup: {
    ...{ width: 30, height: 32, seed: 7193 },
    outline: bothHalves([
      [5, -12.5],
      [12.4, -11],
      [12.8, -2],
      [8, 7.5],
      [2.6, 13.6],
      [2.6, 13.6],
    ]),
  },
};

/** The size of the picture of a plate, in units of the figure. */
export const PLATE_SIZES = {
  helm: { width: 24, height: 42 },
  collar: { width: 40, height: 34 },
  right: { width: 19, height: 47 },
  left: { width: 19, height: 47 },
  croup: { width: 30, height: 32 },
} as const satisfies Record<KnightPlateName, { width: number; height: number }>;

/** A crack that runs from a point: a dark jagged line, with a light edge below it. */
function paintCrack(context: Context, random: () => number, from: Point, long: number): void {
  const angle = random() * FULL;
  let at = from;
  const points = [from];
  for (let step = 0; step < 5; step++) {
    at = away(at, angle + between(random, -0.75, 0.75), long / 5);
    points.push(at);
  }
  stroke(context, iron(66, 0.5), 0.55, () => {
    traceLine(context, points, -0.35);
  });
  stroke(context, hsl(98, 30, 7, 0.95), 0.6, () => {
    traceLine(context, points, 0);
  });
}

/** Jagged pieces broke out of the edge of a plate. */
function biteEdge(context: Context, random: () => number, outline: Point[], count: number): void {
  context.save();
  context.globalCompositeOperation = "destination-out";
  for (let bite = 0; bite < count; bite++) {
    const at = outline[Math.floor(((bite + 0.5) / count) * outline.length)];
    if (at === undefined) continue;
    const corners = Array.from({ length: 7 }, (_, index) =>
      away(at, (index / 7) * FULL, between(random, 1.4, 4.2)),
    );
    fill(context, "#000", () => {
      traceLine(context, corners, 0, true);
    });
  }
  context.restore();
}

/** One plate of his armor. `stage`: 0 whole, 1 cracked, 2 almost broken. */
export function paintKnightPlate(name: KnightPlateName, stage: 0 | 1 | 2): HTMLCanvasElement {
  const { width, height, outline, seed } = PLATE_SHAPES[name];
  const random = cosmeticRandom(seed);
  const trace = (context: Context) => () => {
    traceBlob(context, outline, 0);
  };
  return upright(width, height, (context) => {
    // Its soft shade on his body. The picture is painted one time.
    context.save();
    context.shadowColor = "rgba(8, 16, 4, 0.7)";
    context.shadowBlur = 1.6 * SCALE;
    fill(context, iron(20), trace(context));
    context.restore();
    context.save();
    context.beginPath();
    trace(context)();
    context.clip();
    // The bow of the iron: light on its back, dark at its sides. He turns: the light is the same on both sides.
    const across = context.createLinearGradient(-width / 2, 0, width / 2, 0);
    for (const [at, lightness] of [
      [0, 15],
      [0.22, 25],
      [0.44, 41],
      [0.52, 45],
      [0.62, 38],
      [0.8, 24],
      [1, 13],
    ] as const)
      across.addColorStop(at, iron(lightness));
    context.fillStyle = across;
    context.fillRect(-width / 2, -height / 2, width, height);
    const along = context.createLinearGradient(0, -height / 2, 0, height / 2);
    along.addColorStop(0, iron(60, 0.22));
    along.addColorStop(0.5, iron(40, 0));
    along.addColorStop(1, iron(8, 0.5));
    context.fillStyle = along;
    context.fillRect(-width / 2, -height / 2, width, height);
    // The strokes of the brush, along the plate.
    for (let mark = 0; mark < 70; mark++) {
      const x = between(random, -width / 2, width / 2);
      const y = between(random, -height / 2, height / 2);
      const long = between(random, 1.5, 6);
      stroke(context, iron(random() < 0.45 ? 62 : 10, 0.13), between(random, 0.3, 1.1), () => {
        context.moveTo(x, y);
        context.quadraticCurveTo(x * 1.06, y + long / 2, x * 1.02, y + long);
      });
    }
    // Moss and old green rust in the deep places.
    for (let spot = 0; spot < 9; spot++) {
      const at = outline[Math.floor(random() * outline.length)] ?? { x: 0, y: 0 };
      fill(context, hsl(92, 38, between(random, 22, 34), 0.35), () => {
        traceOval(
          context,
          { x: at.x * 0.86, y: at.y * 0.86 },
          between(random, 0.8, 2.6),
          between(random, 0.6, 1.8),
          random() * FULL,
          0,
        );
      });
    }
    // The rim of dull old gold, worn off in some places.
    stroke(context, gold(17), 4, trace(context));
    stroke(context, gold(38), 2.7, trace(context));
    stroke(context, gold(55, 0.75), 0.7, () => {
      traceBlob(
        context,
        outline.map(({ x, y }) => ({ x: x * 0.95, y: y * 0.965 })),
        0,
      );
    });
    for (let worn = 0; worn < 6; worn++) {
      const at = outline[Math.floor(random() * outline.length)] ?? { x: 0, y: 0 };
      fill(context, iron(between(random, 22, 32), 0.8), () => {
        traceOval(context, { x: at.x * 0.96, y: at.y * 0.96 }, 1.3, 0.8, random() * FULL, 0);
      });
    }
    if (name === "helm" || name === "collar" || name === "croup") {
      // The ridge along its middle.
      const top = Math.max(...outline.map(({ y }) => y)) - 3;
      const low = Math.min(...outline.map(({ y }) => y)) + 3;
      stroke(context, iron(12, 0.8), 1.5, () => {
        context.moveTo(0.5, low);
        context.lineTo(0.5, top);
      });
      stroke(context, iron(68, 0.75), 0.7, () => {
        context.moveTo(-0.2, low);
        context.lineTo(-0.2, top);
      });
    }
    if (name === "collar") paintSunSign(context);
    if (name === "right" || name === "left") {
      // The steps of the plate: it is made of four pieces.
      for (const y of [-11, -2, 7]) {
        const step = (by: number) => () => {
          context.moveTo(-9, y + by - 1.5);
          context.quadraticCurveTo(0, y + by + 2.4, 9, y + by - 1.5);
        };
        stroke(context, iron(9, 0.85), 1.1, step(0));
        stroke(context, iron(60, 0.5), 0.5, step(-0.8));
      }
    }
    // Scars of old fights: long scratches, and dents.
    for (let scar = 0; scar < 7; scar++) {
      const from = {
        x: between(random, -width * 0.36, width * 0.36),
        y: between(random, -height * 0.36, height * 0.36),
      };
      const to = away(
        from,
        between(random, 0.5, 1.2) * (random() < 0.5 ? 1 : -1),
        between(random, 3, 8),
      );
      stroke(context, iron(8, 0.75), 0.5, () => {
        traceLine(context, [from, to], 0);
      });
      stroke(context, iron(74, 0.55), 0.28, () => {
        traceLine(context, [from, to], -0.4);
      });
    }
    for (let crack = 0; crack < ([0, 5, 11] as const)[stage]; crack++)
      paintCrack(
        context,
        random,
        {
          x: between(random, -width * 0.32, width * 0.32),
          y: between(random, -height * 0.34, height * 0.34),
        },
        between(random, 6, stage === 2 ? 15 : 11),
      );
    context.restore();
    if (stage === 2) biteEdge(context, random, outline, 5);
  });
}

/** The sign of his house on the saddle: a sun flower, worn down. */
function paintSunSign(context: Context): void {
  const petals = 12;
  for (let petal = 0; petal < petals; petal++) {
    const angle = (petal / petals) * FULL;
    const tip = away({ x: 0, y: 0 }, angle, petal % 5 === 3 ? 4.4 : 6.6);
    for (const [color, wide] of [
      [gold(15, 0.9), 2.2],
      [gold(40, 0.95), 1.3],
    ] as const)
      stroke(context, color, wide, () => {
        const from = away({ x: 0, y: 0 }, angle, 3.4);
        context.moveTo(from.x, from.y);
        context.lineTo(tip.x, tip.y);
      });
  }
  fill(context, gold(14), () => {
    traceOval(context, { x: 0, y: 0 }, 3.2, 3.2, 0, 0);
  });
  fill(context, gold(33), () => {
    traceOval(context, { x: -0.3, y: 0.3 }, 2.2, 2.2, 0, 0);
  });
}

/** The size of the pictures of his other parts, in units of the figure. */
export const KNIGHT_WING = { width: 24, height: 82 } as const;
export const KNIGHT_SWORD = { width: 26, height: 76 } as const;
export const KNIGHT_CREST = { width: 26, height: 34 } as const;
/** His shield is a figure of its own: its sizes are in field units. */
export const KNIGHT_SHIELD_PICTURE = { width: 150, height: 150 } as const;

/**
 * A wing cover: deep leaf green with a net of veins, and the brown stripe of his back at its inner edge. `side` 1 is his
 * right one. It hangs from the top of the picture (his shoulder) at -y.
 */
export function paintKnightWing(side: 1 | -1): HTMLCanvasElement {
  const random = cosmeticRandom(7309);
  const { width, height } = KNIGHT_WING;
  return upright(width, height, (context) => {
    context.scale(side, 1);
    const outline: Point[] = [
      [-8, -38],
      [2, -39],
      [8.6, -26],
      [9.4, -4],
      [6.4, 20],
      [-0.5, 37],
      [-4.6, 38.5],
      [-8, 24],
      [-9, -10],
    ].map(([x = 0, y = 0]) => ({ x, y }));
    const trace = () => {
      traceBlob(context, outline, 0);
    };
    context.save();
    context.shadowColor = "rgba(8, 18, 4, 0.6)";
    context.shadowBlur = 1.4 * SCALE;
    fill(context, hsl(100, 45, 16), trace);
    context.restore();
    context.save();
    context.beginPath();
    trace();
    context.clip();
    const across = context.createLinearGradient(-9, 0, 9, 0);
    across.addColorStop(0, hsl(26, 38, 20));
    across.addColorStop(0.2, hsl(30, 40, 30));
    across.addColorStop(0.32, hsl(72, 40, 27));
    across.addColorStop(0.46, hsl(101, 45, 30));
    across.addColorStop(0.7, hsl(99, 43, 37));
    across.addColorStop(0.86, hsl(101, 46, 27));
    across.addColorStop(1, hsl(104, 50, 16));
    context.fillStyle = across;
    context.fillRect(-12, -41, 24, 82);
    const along = context.createLinearGradient(0, -40, 0, 40);
    along.addColorStop(0, hsl(100, 50, 10, 0.4));
    along.addColorStop(0.3, hsl(90, 50, 60, 0.12));
    along.addColorStop(1, hsl(104, 55, 8, 0.45));
    context.fillStyle = along;
    context.fillRect(-12, -41, 24, 82);
    // The veins: long ones along the wing, and short ones across, as in a leaf.
    for (const x of [-4.6, -1, 3, 6.4]) {
      const vein = (by: number) => () => {
        context.moveTo(x * 0.8 + by, -38);
        context.bezierCurveTo(x * 1.25 + by, -14, x * 1.1 + by, 12, x * 0.35 - 2 + by, 37);
      };
      stroke(context, hsl(102, 50, 13, 0.6), 0.75, vein(0.3));
      stroke(context, hsl(84, 44, 56, 0.5), 0.4, vein(-0.2));
    }
    for (let vein = 0; vein < 44; vein++) {
      const y = -36 + vein * 1.65;
      const x = between(random, -4, 6.4);
      stroke(context, hsl(86, 42, 52, 0.24), 0.3, () => {
        context.moveTo(x, y);
        context.lineTo(x + between(random, 1.6, 3.4), y + between(random, 0.6, 2));
      });
    }
    // Worn places and small holes of an old fighter.
    for (let spot = 0; spot < 14; spot++)
      fill(context, hsl(between(random, 40, 90), 36, between(random, 18, 46), 0.28), () => {
        traceOval(
          context,
          { x: between(random, -8, 8), y: between(random, -34, 34) },
          between(random, 0.5, 2.2),
          between(random, 0.5, 1.4),
          random() * FULL,
          0,
        );
      });
    context.restore();
  });
}

/** His sword: the long blade at his tail, with a guard of old gold. Its tip is at +y. */
export function paintKnightSword(): HTMLCanvasElement {
  const { width, height } = KNIGHT_SWORD;
  const random = cosmeticRandom(7411);
  return upright(width, height, (context) => {
    // A broad blade that bows a little to its tip.
    const half: [number, number][] = [
      [3.4, -26],
      [4.3, -10],
      [4, 14],
      [2.6, 28],
      [0, 37],
    ];
    const blade = () => {
      context.moveTo(-3.4, -26);
      context.bezierCurveTo(-4.8, -6, -4.6, 16, 0, 37);
      context.bezierCurveTo(4.6, 16, 4.8, -6, 3.4, -26);
      context.closePath();
    };
    context.save();
    context.shadowColor = "rgba(10, 14, 6, 0.6)";
    context.shadowBlur = 1.3 * SCALE;
    fill(context, hsl(75, 12, 20), blade);
    context.restore();
    context.save();
    context.beginPath();
    blade();
    context.clip();
    const across = context.createLinearGradient(-4.4, 0, 4.4, 0);
    across.addColorStop(0, hsl(80, 14, 84));
    across.addColorStop(0.16, hsl(80, 12, 64));
    across.addColorStop(0.46, hsl(84, 12, 44));
    across.addColorStop(0.54, hsl(84, 14, 26));
    across.addColorStop(0.84, hsl(80, 12, 56));
    across.addColorStop(1, hsl(80, 14, 80));
    context.fillStyle = across;
    context.fillRect(-6, -38, 12, 76);
    // It grew out of him: it is green at its root.
    const root = context.createLinearGradient(0, -28, 0, 6);
    root.addColorStop(0, hsl(98, 46, 26, 0.95));
    root.addColorStop(1, hsl(98, 46, 26, 0));
    context.fillStyle = root;
    context.fillRect(-6, -38, 12, 76);
    // The groove in its middle, and the notches of old fights.
    stroke(context, hsl(84, 20, 14, 0.8), 0.9, () => {
      context.moveTo(0, -24);
      context.lineTo(0, 24);
    });
    for (let scar = 0; scar < 9; scar++) {
      const y = between(random, -20, 28);
      const x = between(random, -3.4, 3.4);
      stroke(context, hsl(80, 10, 90, 0.5), 0.3, () => {
        context.moveTo(x, y);
        context.lineTo(x + between(random, 0.8, 2), y + between(random, 0.8, 2.6));
      });
    }
    context.restore();
    context.save();
    context.globalCompositeOperation = "destination-out";
    for (const [number, [x, y]] of half.entries())
      if (number > 0 && number < 4)
        fill(context, "#000", () => {
          traceOval(
            context,
            { x: (number % 2 === 0 ? -1 : 1) * (x + 0.7), y: y + 5 },
            1.1,
            0.8,
            0.5,
            0,
          );
        });
    context.restore();
    // The guard: a bar of dull old gold with two thorns that bend to the tip.
    const guard = () => {
      context.moveTo(-10.5, -21);
      context.quadraticCurveTo(-8, -28, 0, -28);
      context.quadraticCurveTo(8, -28, 10.5, -21);
    };
    stroke(context, LINE, 4.6, guard);
    stroke(context, gold(28), 3.4, guard);
    stroke(context, gold(52, 0.85), 1, () => {
      context.moveTo(-9.6, -21.6);
      context.quadraticCurveTo(-7, -27.2, 0, -27.4);
      context.quadraticCurveTo(7, -27.2, 9.6, -21.6);
    });
    fill(context, gold(20), () => {
      traceOval(context, { x: 0, y: -28 }, 3.6, 3.2, 0, 0);
    });
    fill(context, gold(44), () => {
      traceOval(context, { x: -0.3, y: -27.6 }, 2.3, 2, 0, 0);
    });
  });
}

/** His crest: the dried petals of a sunflower, one behind the other, from his brow over his neck. */
export function paintKnightCrest(): HTMLCanvasElement {
  const { width, height } = KNIGHT_CREST;
  const random = cosmeticRandom(7517);
  return upright(width, height, (context) => {
    context.shadowColor = "rgba(12, 12, 4, 0.5)";
    context.shadowBlur = 0.8 * SCALE;
    for (let row = 0; row < 7; row++) {
      const y = 9 - row * 3.4;
      for (const side of row === 0 ? [-1, 1, 0] : [-1, 1]) {
        const long = between(random, 9, 11.5) * (1 - row * 0.05);
        const angle = Math.PI / 2 - side * between(random, 0.5, 0.8);
        const from = { x: side * 0.8, y };
        const tip = away(from, angle, long);
        const wide = between(random, 2.6, 3.6);
        const across = angle + Math.PI / 2;
        const middle = away(from, angle, long * 0.5);
        const one = away(middle, across, wide);
        const two = away(middle, across, -wide);
        const color = context.createLinearGradient(from.x, from.y, tip.x, tip.y);
        color.addColorStop(0, hsl(22, 48, 17));
        color.addColorStop(0.55, hsl(27, 58, between(random, 27, 36)));
        color.addColorStop(1, hsl(33, 52, 47));
        fill(context, color, () => {
          context.moveTo(from.x, from.y);
          context.quadraticCurveTo(one.x, one.y, tip.x, tip.y);
          context.quadraticCurveTo(two.x, two.y, from.x, from.y);
        });
        stroke(context, hsl(24, 50, 15, 0.55), 0.35, () => {
          traceLine(context, [from, away(from, angle, long * 0.85)], 0);
        });
      }
    }
  });
}

/** His shield: the breastplate as a round shield, with the sun flower of his house. `stage`: 0 whole, 1 cracked, 2 almost broken. */
export function paintKnightShield(stage: 0 | 1 | 2): HTMLCanvasElement {
  const { width, height } = KNIGHT_SHIELD_PICTURE;
  const random = cosmeticRandom(7607);
  return canvasOf(width, height, 2, (context) => {
    // Eight corners: a plate that a smith cut from an old saddle.
    const corners = Array.from({ length: 8 }, (_, index) =>
      away({ x: 0, y: 0 }, ((index + 0.5) / 8) * FULL, index % 2 === 0 ? 67 : 70),
    );
    const outline = () => {
      traceBlob(
        context,
        corners.flatMap((corner) => [corner, corner]),
        0,
      );
    };
    context.save();
    context.shadowColor = "rgba(8, 14, 4, 0.65)";
    context.shadowBlur = 9;
    fill(context, iron(16), outline);
    context.restore();
    context.save();
    context.beginPath();
    outline();
    context.clip();
    const bow = context.createRadialGradient(-6, -6, 4, 0, 0, 70);
    bow.addColorStop(0, iron(50));
    bow.addColorStop(0.45, iron(36));
    bow.addColorStop(1, iron(15));
    context.fillStyle = bow;
    context.fillRect(-75, -75, 150, 150);
    for (let mark = 0; mark < 120; mark++) {
      const angle = random() * FULL;
      const far = between(random, 14, 62);
      stroke(context, iron(random() < 0.5 ? 64 : 9, 0.12), between(random, 1, 3.5), () => {
        context.arc(0, 0, far, angle, angle + between(random, 0.1, 0.35));
      });
    }
    stroke(context, gold(15), 15, outline);
    stroke(context, gold(36), 10, outline);
    stroke(context, gold(56, 0.7), 2.2, () => {
      traceBlob(
        context,
        corners.flatMap(({ x, y }) => [
          { x: x * 0.955, y: y * 0.955 },
          { x: x * 0.955, y: y * 0.955 },
        ]),
        0,
      );
    });
    context.scale(4.4, 4.4);
    paintSunSign(context);
    context.scale(1 / 4.4, 1 / 4.4);
    // The rivets of the rim.
    for (let rivet = 0; rivet < 16; rivet++) {
      const at = away({ x: 0, y: 0 }, (rivet / 16) * FULL, 57);
      fill(context, iron(9), () => {
        traceOval(context, { x: at.x + 0.7, y: at.y + 0.7 }, 3.4, 3.4, 0, 0);
      });
      fill(context, iron(56), () => {
        traceOval(context, at, 2.4, 2.4, 0, 0);
      });
    }
    context.scale(4, 4);
    for (let crack = 0; crack < ([1, 7, 15] as const)[stage]; crack++)
      paintCrack(
        context,
        random,
        away({ x: 0, y: 0 }, random() * FULL, between(random, 3, 12)),
        between(random, 6, 13),
      );
    context.restore();
    if (stage === 2) {
      context.scale(4, 4);
      biteEdge(
        context,
        random,
        corners.map(({ x, y }) => ({ x: x / 4, y: y / 4 })),
        6,
      );
    }
  });
}

/**
 * A crack in the disc of the sunflower: a dark star of deep gaps between the seeds, with light edges and loose seeds around
 * it. It has soft ends: no hard edge. In field units, around the origin.
 */
export function paintDiscCrack(context: Context): void {
  const random = cosmeticRandom(7703);
  const hole = context.createRadialGradient(0, 0, 6, 0, 0, 74);
  hole.addColorStop(0, "rgba(20, 9, 6, 0.85)");
  hole.addColorStop(0.5, "rgba(28, 13, 8, 0.5)");
  hole.addColorStop(1, "rgba(28, 13, 8, 0)");
  fill(context, hole, () => {
    traceOval(context, { x: 0, y: 0 }, 74, 74, 0, 0);
  });
  const arms = 9;
  for (let arm = 0; arm < arms; arm++) {
    let at: Point = { x: 0, y: 0 };
    let angle = (arm / arms) * FULL + between(random, -0.25, 0.25);
    const long = between(random, 62, 104);
    const left: Point[] = [];
    const right: Point[] = [];
    for (let step = 0; step <= 6; step++) {
      const wide = 7.5 * (1 - step / 6) ** 1.2 + 0.3;
      left.push(away(at, angle + Math.PI / 2, wide));
      right.unshift(away(at, angle - Math.PI / 2, wide));
      angle += between(random, -0.5, 0.5);
      at = away(at, angle, long / 6);
    }
    // The lit edge of the gap: the light comes from the top left.
    fill(context, "rgba(214, 160, 104, 0.45)", () => {
      traceLine(
        context,
        [...left, ...right].map(({ x, y }) => ({ x: x + 1.6, y: y + 1.8 })),
        0,
        true,
      );
    });
    fill(context, "rgba(18, 8, 6, 0.95)", () => {
      traceLine(context, [...left, ...right], 0, true);
    });
  }
  // Loose seeds that jumped out of the disc.
  for (let seed = 0; seed < 26; seed++) {
    const place = away({ x: 0, y: 0 }, random() * FULL, between(random, 34, 98));
    const turn = random() * FULL;
    fill(context, "rgba(16, 8, 6, 0.4)", () => {
      traceOval(context, { x: place.x + 2, y: place.y + 2.4 }, 6, 3.4, turn, 0);
    });
    fill(context, hsl(20, 16, between(random, 16, 26)), () => {
      traceOval(context, place, 5.6, 3, turn, 0);
    });
    const one = away(place, turn, 4);
    const two = away(place, turn, -4);
    stroke(context, hsl(36, 26, 66, 0.7), 0.9, () => {
      traceLine(context, [one, two], 0);
    });
  }
}

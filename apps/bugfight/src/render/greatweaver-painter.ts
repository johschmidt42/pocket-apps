import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, stroke, traceBlob, traceLine, traceOval } from "./paint-canvas.ts";
import { away, between, FULL, hsl, type Point } from "./paint-shapes.ts";

/**
 * The painted pictures of the Great Weaver (`models/greatweaver.ts`): her huge back with the old pale pattern, her head part, the
 * pieces of her hairy banded legs, and her young that ride on her back. And the pictures of her net, her cocoon and one of
 * her young. All are seen from above, in the units of the figure: y goes up, and her head is at -y. She turns: the light is
 * the same on both sides.
 */

type Context = CanvasRenderingContext2D;

/** The pixels of one unit of the figure. */
const SCALE = 6;

/** The sizes of the pictures, in units of the figure. They have room for the hairs. */
export const WEAVER_BACK = { width: 68, height: 86 } as const;
export const WEAVER_CHEST = { width: 46, height: 52 } as const;
/** A piece of a leg: the leg runs from the bottom of the picture to its top, `long` units. */
export const WEAVER_LEG = {
  femur: { width: 16, height: 48, long: 42 },
  tibia: { width: 13, height: 46, long: 40 },
  tarsus: { width: 9, height: 32, long: 28 },
} as const;
export type WeaverLegPiece = keyof typeof WEAVER_LEG;
export const WEAVER_RIDERS = { width: 56, height: 66 } as const;
/** Her net, her cocoon and her young are figures of their own: these sizes are in field units. */
export const WEAVER_NET_PICTURE = { width: 128, height: 128 } as const;
export const WEAVER_COCOON_PICTURE = { width: 74, height: 100 } as const;
export const WEAVERLING_PICTURE = { width: 30, height: 40 } as const;
export const WEAVERLING_LEGS = { width: 60, height: 52 } as const;

/** Her dark brown hide, the pale bone of her pattern, the rust in it, and her old silk. */
const hide = (lightness: number, alpha = 1) => hsl(23, 27, lightness, alpha);
const bone = (lightness: number, alpha = 1) => hsl(37, 26, lightness, alpha);
const rust = (lightness: number, alpha = 1) => hsl(13, 56, lightness, alpha);
const silk = (lightness: number, alpha = 1) => hsl(150, 6, lightness, alpha);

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

/** Fine hairs that stand off an outline: a soft, dark fringe with some gray ones. */
function paintFringe(
  context: Context,
  random: () => number,
  outline: readonly Point[],
  long: number,
  each: number,
): void {
  outline.forEach((corner, index) => {
    const next = outline[(index + 1) % outline.length] ?? corner;
    for (let hair = 0; hair < each; hair++) {
      const part = random();
      const root = {
        x: (corner.x + (next.x - corner.x) * part) * 0.93,
        y: (corner.y + (next.y - corner.y) * part) * 0.93,
      };
      const angle = Math.atan2(root.y, root.x) + between(random, -0.45, 0.45);
      const tip = away(root, angle, long * between(random, 0.6, 1.4));
      const gray = random() < 0.24;
      stroke(context, gray ? bone(58, 0.55) : hide(16, 0.8), between(random, 0.18, 0.42), () => {
        context.moveTo(root.x, root.y);
        context.quadraticCurveTo(
          (root.x + tip.x) / 2 + between(random, -0.6, 0.6),
          (root.y + tip.y) / 2 + 0.6,
          tip.x,
          tip.y,
        );
      });
    }
  });
}

/** A round body: its soft shade on what lies under it, light on its top, and dark at all its edges. */
function paintVolume(
  context: Context,
  outline: Point[],
  middle: Point,
  reach: number,
  lights: readonly (readonly [number, number])[],
): void {
  const trace = () => {
    traceBlob(context, outline, 0);
  };
  context.save();
  context.shadowColor = "rgba(4, 5, 6, 0.75)";
  context.shadowBlur = 1.8 * SCALE;
  fill(context, hide(9), trace);
  context.restore();
  const round = context.createRadialGradient(middle.x, middle.y, 1, middle.x, middle.y, reach);
  for (const [at, lightness] of lights) round.addColorStop(at, hide(lightness));
  fill(context, round, trace);
}

const BACK = bothHalves([
  [7, -34],
  [18, -29.5],
  [26.4, -17],
  [28, -1],
  [23.4, 15],
  [13, 28.5],
  [4.6, 35],
]);

/** The leaf of her pattern (the folium of an orb weaver): its edge has deep waves. */
const FOLIUM = bothHalves([
  [5, -27],
  [12, -24.5],
  [10.6, -18],
  [18.6, -13.6],
  [13.6, -7.6],
  [17.4, -1.4],
  [11.4, 3],
  [14, 9],
  [8.6, 12.4],
  [9.8, 18],
  [5.4, 21],
  [4.8, 26],
  [1.6, 30],
]);

/** Her back: huge and old, with the pale leaf, a mark as an old skull in it, bows to its end, and the scars of her fights. */
export function paintWeaverBack(): HTMLCanvasElement {
  const random = cosmeticRandom(8111);
  const { width, height } = WEAVER_BACK;
  return upright(width, height, (context) => {
    paintFringe(context, random, BACK, 4.6, 22);
    paintVolume(context, BACK, { x: 0, y: -7 }, 41, [
      [0, 45],
      [0.34, 37],
      [0.62, 26],
      [0.86, 15],
      [1, 8],
    ]);
    context.save();
    context.beginPath();
    traceBlob(context, BACK, 0);
    context.clip();
    // The short hairs of her hide, all to the back.
    for (let mark = 0; mark < 640; mark++) {
      const x = between(random, -28, 28);
      const y = between(random, -35, 34);
      const long = between(random, 0.9, 2.6);
      const tone = random();
      stroke(
        context,
        tone < 0.4 ? hide(8, 0.4) : tone < 0.85 ? hide(52, 0.26) : bone(66, 0.32),
        between(random, 0.16, 0.42),
        () => {
          context.moveTo(x, y);
          context.lineTo(x * 1.03 + between(random, -0.3, 0.3), y + long);
        },
      );
    }
    // Pale slanted bands on her sides.
    for (const side of [-1, 1])
      for (let band = 0; band < 6; band++) {
        const y = -20 + band * 8;
        for (const [color, wide, by] of [
          [hide(9, 0.55), 2.6, 0.7],
          [bone(50, 0.42), 1.3, 0],
        ] as const)
          stroke(context, color, wide, () => {
            context.moveTo(side * (17.5 - band * 0.8), y + by);
            context.quadraticCurveTo(side * 22, y + 3 + by, side * 28, y + 4.6 + by);
          });
      }
    paintFolium(context, random);
    paintSkull(context);
    // The bows behind the mark: smaller and smaller to her end.
    for (let bow = 0; bow < 5; bow++) {
      const y = 5 + bow * 4.6;
      const wide = 7.4 - bow * 1.15;
      for (const [color, thick, by] of [
        [hide(5, 0.9), 1.9, 0.5],
        [bone(68 - bow * 3, 0.92), 0.95, 0],
      ] as const)
        stroke(context, color, thick, () => {
          context.moveTo(-wide, y + 2.4 + by);
          context.quadraticCurveTo(-wide * 0.35, y + 0.6 + by, 0, y - 1.6 + by);
          context.quadraticCurveTo(wide * 0.35, y + 0.6 + by, wide, y + 2.4 + by);
        });
    }
    // The dents in which her muscles hold: four pairs.
    for (const [x, y, wide] of [
      [6.4, -20.6, 1],
      [14.6, -11, 0.9],
      [12.4, 1, 0.8],
      [9.4, 10.4, 0.7],
    ] as const)
      for (const side of [-1, 1]) {
        fill(context, hide(3, 0.9), () => {
          traceOval(context, { x: side * x, y }, wide, wide * 1.3, side * 0.4, 0);
        });
        stroke(context, hide(56, 0.4), 0.25, () => {
          context.arc(side * x, y - 0.2, wide * 1.25, 3.5, 5.9);
        });
      }
    paintScar(context, { x: 9, y: -28 }, { x: 24, y: -10 });
    paintScar(context, { x: -22, y: 6 }, { x: -10, y: 18 });
    // A dark edge: she is round.
    stroke(context, hide(3, 0.5), 3.4, () => {
      traceBlob(context, BACK, 0);
    });
    context.restore();
    // The spinnerets at her end.
    for (const [x, long] of [
      [-2.2, 3.4],
      [2.2, 3.4],
      [0, 4.2],
    ] as const) {
      fill(context, hide(9), () => {
        traceOval(context, { x, y: 35.4 }, 1.7, long, x * -0.08, 0);
      });
      fill(context, hide(33, 0.8), () => {
        traceOval(context, { x, y: 35.2 }, 0.7, long * 0.6, x * -0.08, 0);
      });
    }
  });
}

/** The leaf of her back: dark, with a light in its middle, a rim of bone, and rust in its waves. */
function paintFolium(context: Context, random: () => number): void {
  const trace = () => {
    traceBlob(context, FOLIUM, 0);
  };
  const dark = context.createRadialGradient(0, -10, 1, 0, -6, 34);
  dark.addColorStop(0, rust(27, 0.96));
  dark.addColorStop(0.4, hsl(17, 46, 17, 0.96));
  dark.addColorStop(1, hsl(20, 40, 7, 0.96));
  stroke(context, hide(4, 0.85), 4.2, trace);
  fill(context, dark, trace);
  context.save();
  context.beginPath();
  trace();
  context.clip();
  for (let mark = 0; mark < 190; mark++) {
    const x = between(random, -18, 18);
    const y = between(random, -27, 30);
    stroke(
      context,
      random() < 0.5 ? rust(40, 0.32) : hide(4, 0.35),
      between(random, 0.2, 0.5),
      () => {
        context.moveTo(x, y);
        context.lineTo(x * 1.03, y + between(random, 0.8, 2.2));
      },
    );
  }
  stroke(context, rust(37, 0.55), 3.6, trace);
  context.restore();
  // The rim of bone, worn thin in some places.
  stroke(context, bone(50), 1.7, trace);
  stroke(context, bone(75), 0.85, trace);
  for (let worn = 0; worn < 16; worn++) {
    const at = FOLIUM[Math.floor(random() * FOLIUM.length)] ?? { x: 0, y: 0 };
    fill(context, hide(14, 0.75), () => {
      traceOval(
        context,
        { x: at.x * 0.93 + between(random, -1, 1), y: at.y * 0.95 },
        between(random, 0.5, 1.1),
        between(random, 0.3, 0.7),
        random() * FULL,
        0,
      );
    });
  }
}

/** The mark in the leaf: pale bone in the shape of an old skull. It looks at the player when she turns away. */
function paintSkull(context: Context): void {
  const skull = bothHalves([
    [2.4, -21.6],
    [6.4, -18.6],
    [7.6, -12.6],
    [5.8, -8.2],
    [4.2, -7],
    [4, -2.6],
    [1.4, -1],
  ]);
  const trace = () => {
    traceBlob(context, skull, 0);
  };
  stroke(context, hide(3, 0.85), 2, trace);
  const light = context.createRadialGradient(0, -15, 0.5, 0, -12, 13);
  light.addColorStop(0, bone(80));
  light.addColorStop(0.6, bone(64));
  light.addColorStop(1, bone(42));
  fill(context, light, trace);
  for (const side of [-1, 1]) {
    fill(context, hsl(14, 60, 6), () => {
      traceOval(context, { x: side * 3.3, y: -11.6 }, 2.1, 2.5, side * 0.5, 0);
    });
    fill(context, rust(26, 0.7), () => {
      traceOval(context, { x: side * 3.1, y: -11.2 }, 0.9, 1.1, side * 0.5, 0);
    });
    // The cracks of its cheeks.
    stroke(context, hide(14, 0.6), 0.35, () => {
      context.moveTo(side * 5.8, -17);
      context.lineTo(side * 4.2, -15.4);
      context.lineTo(side * 5, -14.4);
    });
  }
  fill(context, hsl(14, 50, 7), () => {
    traceOval(context, { x: 0, y: -7.8 }, 0.8, 1.4, 0, 0);
  });
  for (const x of [-2.4, -0.8, 0.8, 2.4])
    stroke(context, hide(10, 0.9), 0.45, () => {
      context.moveTo(x, -5.6);
      context.lineTo(x * 0.9, -2.4);
    });
}

/** An old scar: a pale line in her hide, with short lines across it, as stitches. */
function paintScar(context: Context, from: Point, to: Point): void {
  stroke(context, hide(4, 0.8), 1.5, () => {
    traceLine(context, [from, to], 0.3);
  });
  stroke(context, bone(62, 0.85), 0.6, () => {
    traceLine(context, [from, to], 0);
  });
  const angle = Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2;
  for (let stitch = 1; stitch < 7; stitch++) {
    const at = {
      x: from.x + ((to.x - from.x) * stitch) / 7,
      y: from.y + ((to.y - from.y) * stitch) / 7,
    };
    stroke(context, bone(52, 0.7), 0.4, () => {
      traceLine(context, [away(at, angle, -1.3), away(at, angle, 1.3)], 0);
    });
  }
}

const CHEST = bothHalves([
  [5.4, -22],
  [10.4, -20],
  [11.4, -12],
  [16.8, -5],
  [18, 5],
  [13.6, 14.6],
  [5.4, 18.4],
]);

/** Her head part: a broad shield with deep furrows, and gray hair at its front. */
export function paintWeaverChest(): HTMLCanvasElement {
  const random = cosmeticRandom(8209);
  const { width, height } = WEAVER_CHEST;
  return upright(width, height, (context) => {
    paintFringe(context, random, CHEST, 3, 13);
    paintVolume(context, CHEST, { x: 0, y: -7 }, 25, [
      [0, 47],
      [0.4, 37],
      [0.72, 24],
      [1, 9],
    ]);
    context.save();
    context.beginPath();
    traceBlob(context, CHEST, 0);
    context.clip();
    // The furrows run from the pit in its middle to the roots of her legs.
    for (const side of [-1, 1])
      for (const [x, y] of [
        [15, -10],
        [19, -1],
        [18, 9],
        [11, 18],
      ] as const)
        for (const [color, wide, by] of [
          [hide(5, 0.75), 1.6, 0.4],
          [hide(58, 0.4), 0.5, -0.5],
        ] as const)
          stroke(context, color, wide, () => {
            context.moveTo(side * 1.6, 4 + by);
            context.quadraticCurveTo(side * x * 0.5, (4 + y) / 2 + 1 + by, side * x, y + by);
          });
    // Two dark bands from her eyes to the pit, and a pale mask between them.
    for (const side of [-1, 1])
      stroke(context, hide(7, 0.62), 3.2, () => {
        context.moveTo(side * 6.4, -19);
        context.quadraticCurveTo(side * 6.4, -7, side * 1.6, 3);
      });
    stroke(context, bone(56, 0.5), 2.6, () => {
      context.moveTo(0, -20);
      context.lineTo(0, -4);
    });
    for (let mark = 0; mark < 330; mark++) {
      const x = between(random, -18, 18);
      const y = between(random, -22, 18);
      const tone = random();
      stroke(
        context,
        tone < 0.35 ? hide(7, 0.4) : tone < 0.72 ? hide(56, 0.3) : bone(70, 0.42),
        between(random, 0.16, 0.4),
        () => {
          context.moveTo(x, y);
          context.lineTo(x * 1.05, y + between(random, 0.8, 2.2) * (y > 4 ? 1 : -1));
        },
      );
    }
    fill(context, hide(3, 0.9), () => {
      traceOval(context, { x: 0, y: 4.4 }, 1.1, 2.6, 0, 0);
    });
    stroke(context, hide(3, 0.5), 2.4, () => {
      traceBlob(context, CHEST, 0);
    });
    context.restore();
  });
}

/** The half width of a piece of a leg along its way (0 to 1): thick at the joints. */
const LEG_WIDTHS: Record<WeaverLegPiece, readonly number[]> = {
  femur: [3, 4.6, 4.9, 4.4, 3.8, 3.4, 3.5],
  tibia: [3.4, 3.7, 3.3, 2.9, 2.6, 2.4, 2.3],
  tarsus: [2.2, 1.9, 1.6, 1.4, 1.2, 1, 0.5],
};
/** The pale bands of a piece of a leg: from and to, as parts of its way. */
const LEG_BANDS: Record<WeaverLegPiece, readonly (readonly [number, number])[]> = {
  femur: [
    [0.3, 0.46],
    [0.74, 0.88],
  ],
  tibia: [
    [0.14, 0.3],
    [0.56, 0.72],
  ],
  tarsus: [[0.22, 0.44]],
};

/** A piece of her leg: round and hairy, with pale bands and strong spines. It runs from -y to +y. */
export function paintWeaverLeg(piece: WeaverLegPiece): HTMLCanvasElement {
  const { width, height, long } = WEAVER_LEG[piece];
  const random = cosmeticRandom(8300 + long);
  const widths = LEG_WIDTHS[piece];
  const outline = bothHalves(
    widths.map((half, index) => [half, -long / 2 + (index / (widths.length - 1)) * long] as const),
  );
  const halfAt = (part: number) => widths[Math.round(part * (widths.length - 1))] ?? 1;
  return upright(width, height, (context) => {
    // The hairs of both sides point to her claw.
    for (let hair = 0; hair < long * 5; hair++) {
      const part = random();
      const side = random() < 0.5 ? -1 : 1;
      const root = { x: side * halfAt(part) * 0.8, y: -long / 2 + part * long };
      stroke(context, random() < 0.3 ? bone(56, 0.5) : hide(13, 0.8), 0.28, () => {
        context.moveTo(root.x, root.y);
        context.lineTo(
          root.x + side * between(random, 1.2, 2.6),
          root.y + between(random, 0.8, 2.6),
        );
      });
    }
    const trace = () => {
      traceBlob(context, outline, 0);
    };
    context.save();
    context.shadowColor = "rgba(4, 5, 6, 0.7)";
    context.shadowBlur = 1 * SCALE;
    fill(context, hide(10), trace);
    context.restore();
    context.save();
    context.beginPath();
    trace();
    context.clip();
    const most = Math.max(...widths);
    const across = context.createLinearGradient(-most, 0, most, 0);
    for (const [at, lightness] of [
      [0, 9],
      [0.24, 23],
      [0.5, 41],
      [0.76, 23],
      [1, 9],
    ] as const)
      across.addColorStop(at, hide(lightness));
    context.fillStyle = across;
    context.fillRect(-most, -height / 2, most * 2, height);
    for (const [from, to] of LEG_BANDS[piece]) {
      const pale = context.createLinearGradient(-most, 0, most, 0);
      for (const [at, lightness] of [
        [0, 20],
        [0.3, 48],
        [0.5, 70],
        [0.7, 48],
        [1, 20],
      ] as const)
        pale.addColorStop(at, bone(lightness, 0.92));
      context.fillStyle = pale;
      context.fillRect(-most, -long / 2 + from * long, most * 2, (to - from) * long);
      for (const edge of [from, to])
        stroke(context, hide(6, 0.75), 0.9, () => {
          context.moveTo(-most, -long / 2 + edge * long);
          context.lineTo(most, -long / 2 + edge * long);
        });
    }
    for (let mark = 0; mark < long * 5; mark++) {
      const x = between(random, -most, most);
      const y = between(random, -long / 2, long / 2);
      stroke(context, random() < 0.5 ? hide(6, 0.42) : bone(66, 0.28), 0.26, () => {
        context.moveTo(x, y);
        context.lineTo(x * 1.1, y + between(random, 0.8, 2));
      });
    }
    context.restore();
    // Strong dark spines.
    for (let spine = 0; spine < 5; spine++) {
      const part = 0.2 + spine * 0.17;
      const side = spine % 2 === 0 ? 1 : -1;
      const root = { x: side * halfAt(part) * 0.7, y: -long / 2 + part * long };
      stroke(context, hide(5), 0.62, () => {
        traceLine(context, [root, { x: root.x + side * 3, y: root.y + 3 }], 0);
      });
    }
  });
}

/** One young spider, small and round, with short legs. It looks along `angle`. */
function paintRider(
  context: Context,
  random: () => number,
  at: Point,
  size: number,
  angle: number,
) {
  context.save();
  context.translate(at.x, at.y);
  context.rotate(angle);
  context.scale(size, size);
  for (const side of [-1, 1])
    for (let leg = 0; leg < 4; leg++) {
      const way = -0.95 + leg * 0.62 + between(random, -0.12, 0.12);
      const knee = { x: side * Math.cos(way) * 2.6, y: -0.5 - Math.sin(way) * 2.6 };
      const foot = { x: side * Math.cos(way) * 4.3, y: -0.2 - Math.sin(way * 1.35) * 4.4 };
      stroke(context, bone(44), 0.62, () => {
        traceLine(context, [{ x: 0, y: -0.5 }, knee, foot], 0);
      });
    }
  fill(context, hide(5, 0.8), () => {
    traceOval(context, { x: 0.3, y: 1 }, 2.6, 3, 0, 0);
  });
  const round = context.createRadialGradient(-0.5, 1, 0.2, 0, 1.4, 3);
  round.addColorStop(0, bone(74));
  round.addColorStop(0.55, bone(50));
  round.addColorStop(1, hide(20));
  fill(context, round, () => {
    traceOval(context, { x: 0, y: 1.3 }, 2.2, 2.6, 0, 0);
  });
  stroke(context, rust(30), 0.55, () => {
    traceLine(
      context,
      [
        { x: 0, y: 0 },
        { x: 0, y: 3 },
      ],
      0,
    );
  });
  fill(context, hide(27), () => {
    traceOval(context, { x: 0, y: -1.7 }, 1.5, 1.5, 0, 0);
  });
  for (const side of [-1, 1])
    fill(context, hsl(8, 80, 50), () => {
      traceOval(context, { x: side * 0.6, y: -2.5 }, 0.36, 0.36, 0, 0);
    });
  context.restore();
}

/** Her young on her back: a crowd that sits close. Two layers of it move against each other. */
export function paintWeaverRiders(layer: 0 | 1): HTMLCanvasElement {
  const random = cosmeticRandom(8501 + layer * 37);
  const { width, height } = WEAVER_RIDERS;
  return upright(width, height, (context) => {
    const riders = 26;
    for (let rider = 0; rider < riders; rider++) {
      // Even over the oval, as the seeds of a sunflower.
      const far = Math.sqrt((rider + 0.5) / riders);
      const angle = rider * 2.4 + layer * 1.2;
      const at = {
        x: Math.cos(angle) * far * 21 + between(random, -1, 1),
        y: Math.sin(angle) * far * 26 + between(random, -1, 1),
      };
      paintRider(context, random, at, between(random, 0.82, 1.15), random() * FULL);
    }
  });
}

/** Her net: a wheel of gray silk with drops of glue, wild at its edge. */
export function paintWeaverNet(): HTMLCanvasElement {
  const random = cosmeticRandom(8609);
  const { width, height } = WEAVER_NET_PICTURE;
  const spokes = 11;
  const angleOf = (spoke: number) =>
    ((spoke % spokes) / spokes) * FULL + Math.sin(spoke * 2.1) * 0.12;
  const longs = Array.from({ length: spokes }, () => between(random, 50, 61));
  return canvasOf(width, height, 3, (context) => {
    // A thin film of silk: the net is a thing, not only lines.
    const film = context.createRadialGradient(0, 0, 4, 0, 0, 58);
    film.addColorStop(0, silk(58, 0.4));
    film.addColorStop(0.7, silk(46, 0.24));
    film.addColorStop(1, silk(40, 0));
    fill(context, film, () => {
      traceOval(context, { x: 0, y: 0 }, 58, 58, 0, 0);
    });
    const ringPoint = (spoke: number, ring: number) =>
      away({ x: 0, y: 0 }, angleOf(spoke), (longs[spoke % spokes] ?? 55) * ring);
    for (const [color, wide, by] of [
      [silk(8, 0.55), 3.4, 1.6],
      [silk(63, 0.95), 1.7, 0],
      [silk(80, 0.75), 0.6, -0.4],
    ] as const) {
      for (let spoke = 0; spoke < spokes; spoke++)
        stroke(context, color, wide, () => {
          const tip = ringPoint(spoke, 1.02);
          context.moveTo(0, by);
          context.lineTo(tip.x, tip.y + by);
        });
      for (const ring of [0.2, 0.38, 0.56, 0.74, 0.92])
        for (let spoke = 0; spoke < spokes; spoke++) {
          if ((spoke * 7 + ring * 50) % 9 < 1) continue;
          const from = ringPoint(spoke, ring);
          const to = ringPoint(spoke + 1, ring);
          stroke(context, color, wide * 0.8, () => {
            context.moveTo(from.x, from.y + by);
            context.quadraticCurveTo(
              ((from.x + to.x) / 2) * 0.86,
              ((from.y + to.y) / 2) * 0.86 + by,
              to.x,
              to.y + by,
            );
          });
        }
    }
    // The drops of glue are pink: do not touch it.
    for (let drop = 0; drop < 30; drop++) {
      const at = ringPoint(Math.floor(random() * spokes), between(random, 0.2, 0.98));
      const size = between(random, 1.6, 3.4);
      fill(context, hsl(335, 52, 30, 0.75), () => {
        traceOval(context, { x: at.x, y: at.y + 0.6 }, size + 0.8, size + 0.8, 0, 0);
      });
      fill(context, hsl(337, 74, 66), () => {
        traceOval(context, at, size, size, 0, 0);
      });
      fill(context, hsl(337, 80, 88, 0.9), () => {
        traceOval(
          context,
          { x: at.x - size * 0.3, y: at.y - size * 0.35 },
          size * 0.3,
          size * 0.3,
          0,
          0,
        );
      });
    }
  });
}

/** Her cocoon: a tight ball of gray silk. Dark legs press against it from the inside. */
export function paintWeaverCocoon(): HTMLCanvasElement {
  const random = cosmeticRandom(8707);
  const { width, height } = WEAVER_COCOON_PICTURE;
  const outline = bothHalves([
    [5, -45],
    [13, -36],
    [27, -20],
    [30, 2],
    [25, 22],
    [12, 35],
    [5, 44],
  ]);
  return canvasOf(width, height, 3, (context) => {
    const trace = () => {
      traceBlob(context, outline, 0);
    };
    context.save();
    context.shadowColor = "rgba(3, 5, 6, 0.75)";
    context.shadowBlur = 12;
    fill(context, silk(20), trace);
    context.restore();
    const round = context.createRadialGradient(-9, -12, 3, 0, 0, 42);
    round.addColorStop(0, silk(68));
    round.addColorStop(0.45, silk(49));
    round.addColorStop(1, silk(19));
    fill(context, round, trace);
    context.save();
    context.beginPath();
    trace();
    context.clip();
    // The dark crowd in it.
    for (let shade = 0; shade < 7; shade++) {
      const at = { x: between(random, -13, 13), y: between(random, -18, 18) };
      const dark = context.createRadialGradient(at.x, at.y, 1, at.x, at.y, 11);
      dark.addColorStop(0, hide(9, 0.62));
      dark.addColorStop(1, hide(9, 0));
      context.fillStyle = dark;
      context.fillRect(-width / 2, -height / 2, width, height);
      for (let leg = 0; leg < 5; leg++) {
        const tip = away(at, random() * FULL, between(random, 8, 14));
        stroke(context, hide(8, 0.5), 1.5, () => {
          context.moveTo(at.x, at.y);
          context.quadraticCurveTo(at.x * 1.3, tip.y, tip.x, tip.y);
        });
      }
    }
    // The threads around it.
    for (let thread = 0; thread < 46; thread++) {
      const y = between(random, -48, 44);
      const slant = between(random, -14, 14);
      stroke(context, silk(random() < 0.5 ? 78 : 30, 0.42), between(random, 0.5, 1.2), () => {
        context.moveTo(-32, y);
        context.quadraticCurveTo(0, y + 9 + slant * 0.4, 32, y + slant);
      });
    }
    stroke(context, silk(10, 0.45), 5, trace);
    context.restore();
    // The threads that hold it.
    for (const side of [-1, 1])
      for (const y of [-44, 43])
        stroke(context, silk(60, 0.8), 1.3, () => {
          context.moveTo(side * 3, y);
          context.lineTo(side * 13, y * 1.14);
        });
  });
}

/** The body of one of her young: pale and round, with a red line and red eyes. Its head is at +y. */
export function paintWeaverling(): HTMLCanvasElement {
  const { width, height } = WEAVERLING_PICTURE;
  return canvasOf(width, height, 4, (context) => {
    context.save();
    context.shadowColor = "rgba(3, 4, 5, 0.8)";
    context.shadowBlur = 8;
    fill(context, hide(16), () => {
      traceOval(context, { x: 0, y: 5 }, 10.4, 12, 0, 0);
      traceOval(context, { x: 0, y: -10 }, 7, 7, 0, 0);
    });
    context.restore();
    const round = context.createRadialGradient(-3, 1, 1, 0, 5, 13);
    round.addColorStop(0, bone(80));
    round.addColorStop(0.5, bone(56));
    round.addColorStop(1, hide(22));
    fill(context, round, () => {
      traceOval(context, { x: 0, y: 5 }, 10.2, 11.8, 0, 0);
    });
    for (const [y, half] of [
      [0, 4.6],
      [5, 5.6],
      [10, 4],
    ] as const)
      stroke(context, rust(30, 0.95), 2, () => {
        context.moveTo(-half, y + 2);
        context.lineTo(0, y - 1.2);
        context.lineTo(half, y + 2);
      });
    const head = context.createRadialGradient(-2, -12, 0.5, 0, -10, 7);
    head.addColorStop(0, hide(50));
    head.addColorStop(1, hide(17));
    fill(context, head, () => {
      traceOval(context, { x: 0, y: -10 }, 6.8, 6.8, 0, 0);
    });
    for (const [x, y, size] of [
      [2.6, -13.2, 1.9],
      [5, -10.4, 1.1],
    ] as const)
      for (const side of [-1, 1]) {
        fill(context, hsl(6, 78, 48), () => {
          traceOval(context, { x: side * x, y }, size, size, 0, 0);
        });
        fill(context, hsl(20, 90, 84, 0.9), () => {
          traceOval(context, { x: side * x - 0.4, y: y - 0.5 }, size * 0.32, size * 0.32, 0, 0);
        });
      }
  });
}

/** Four legs of one of her young: two of each side. The other set is its mirror picture. */
export function paintWeaverlingLegs(set: 0 | 1): HTMLCanvasElement {
  const { width, height } = WEAVERLING_LEGS;
  return canvasOf(width, height, 4, (context) => {
    for (let leg = 0; leg < 4; leg++)
      for (const side of [-1, 1]) {
        if ((leg + (side === 1 ? 0 : 1)) % 2 !== set) continue;
        const way = -1.05 + leg * 0.68;
        const root = { x: side * 4, y: -7 + leg * 1.6 };
        const knee = { x: side * (5 + Math.cos(way) * 12), y: -4 + Math.sin(way) * 13 };
        const foot = { x: side * (7 + Math.cos(way) * 20), y: -1 + Math.sin(way * 1.2) * 23 };
        for (const [color, wide] of [
          [hide(7, 0.85), 4],
          [bone(50), 2.4],
        ] as const)
          stroke(context, color, wide, () => {
            traceLine(context, [root, knee, foot], 0);
          });
      }
  });
}

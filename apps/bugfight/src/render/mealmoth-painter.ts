import { MEAL_MOTH_COLORS } from "../models/mealmoth.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { withLight } from "./with-light.ts";

/**
 * The painted pictures of the meal moths, side by side on one sheet: four positions of the wings, the folded wings of a
 * moth that falls, its eyes alone (they shine in the dark), a soft light, three puffs of dust, and one scale of a wing.
 * `mealmoths-view.ts` draws them.
 */
export const MEAL_MOTH_FRAMES = {
  /** The first of four pictures: the wings wide open, then more and more raised. */
  wings: 0,
  folded: 4,
  eyes: 5,
  light: 6,
  /** The first of three pictures. */
  dust: 7,
  /** The same puffs as a flat shape: the pink rim of dust that hurts. */
  rim: 10,
  scale: 13,
};
export const MEAL_MOTH_FRAME_COUNT = 14;

/** One picture is this wide and high in the units of the paint functions. */
const SIDE = 96;
const C = MEAL_MOTH_COLORS;

type Paint = (context: CanvasRenderingContext2D) => void;

/** The four positions of the wings: how far the wing turns back, and how wide it looks from above. */
const WINGS = [
  { turn: 0.06, wide: 1 },
  { turn: 0.16, wide: 0.9 },
  { turn: 0.28, wide: 0.72 },
  { turn: 0.4, wide: 0.54 },
] as const;
const FOLDED = { turn: 1.22, wide: 0.72 };

/** The outline of a fore wing: its root at (0, 0), its front edge to its tip, then a wide edge that runs back. */
function foreWing(context: CanvasRenderingContext2D): void {
  context.beginPath();
  context.moveTo(0, -4);
  context.bezierCurveTo(9, -12, 26, -21, 38, -19);
  context.bezierCurveTo(44, -17, 42, -8, 38, -1);
  context.bezierCurveTo(34, 8, 29, 19, 21, 21);
  context.bezierCurveTo(13, 21, 5, 15, 0, 8);
  context.closePath();
}

function hindWing(context: CanvasRenderingContext2D): void {
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(10, -3, 24, 2, 25, 12);
  context.bezierCurveTo(26, 22, 14, 28, 6, 23);
  context.bezierCurveTo(1, 19, -1, 8, 0, 0);
  context.closePath();
}

function ink(context: CanvasRenderingContext2D, width: number): void {
  context.strokeStyle = C.outline;
  context.lineWidth = width;
  context.stroke();
}

function stroke(context: CanvasRenderingContext2D, color: string, width: number, path: () => void) {
  context.beginPath();
  path();
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

/** The pattern of a fore wing: silver at the root, copper behind it, two dark wavy bands, a pale fringe. */
function paintForeWing(context: CanvasRenderingContext2D): void {
  foreWing(context);
  ink(context, 5.4);
  context.save();
  foreWing(context);
  context.clip();
  context.fillStyle = C.copper;
  context.fillRect(-4, -24, 50, 48);
  // The light side of the copper, and its shade at the back.
  stroke(context, C.copperLight, 5, () => {
    context.moveTo(15, -15);
    context.quadraticCurveTo(28, -21, 38, -17);
  });
  stroke(context, withLight(C.copper, 0.68), 7, () => {
    context.moveTo(12, 22);
    context.quadraticCurveTo(24, 21, 33, 8);
  });
  // The silver root with its soft lines.
  const edge = () => {
    context.moveTo(15, -24);
    context.quadraticCurveTo(12, -10, 16, -2);
    context.quadraticCurveTo(10, 6, 9, 24);
  };
  context.beginPath();
  edge();
  context.lineTo(-6, 24);
  context.lineTo(-6, -24);
  context.closePath();
  context.fillStyle = C.silver;
  context.fill();
  stroke(context, "#f4f5f8", 2.4, () => {
    context.moveTo(3, -5);
    context.quadraticCurveTo(8, -10.5, 12.5, -12.5);
  });
  stroke(context, C.silverShade, 1.5, () => {
    context.moveTo(3, 1);
    context.lineTo(12.5, -2);
    context.moveTo(3, 6);
    context.lineTo(10, 8);
  });
  // The wavy bands: one at the silver, a double one near the edge, with a light line between them.
  stroke(context, C.band, 3.4, edge);
  stroke(context, C.silver, 2, () => {
    context.moveTo(33, -22);
    context.quadraticCurveTo(28, -11, 30.5, -4);
    context.quadraticCurveTo(24, 6, 21, 22);
  });
  stroke(context, C.band, 2, () => {
    context.moveTo(30.6, -22);
    context.quadraticCurveTo(25.6, -11, 28, -4);
    context.quadraticCurveTo(21.6, 6, 18.4, 22);
  });
  context.beginPath();
  context.ellipse(21.5, -6, 2.6, 3.8, 0.5, 0, 2 * Math.PI);
  context.fillStyle = C.band;
  context.fill();
  context.beginPath();
  context.arc(20.8, -7.2, 1.2, 0, 2 * Math.PI);
  context.fillStyle = C.fringe;
  context.fill();
  // The fringe at its edge: short hairs.
  context.setLineDash([2.4, 1.7]);
  stroke(context, C.fringe, 4.4, () => {
    context.moveTo(42, -16);
    context.bezierCurveTo(42, -8, 30, 18, 21, 21.5);
  });
  context.setLineDash([]);
  context.restore();
}

function paintHindWing(context: CanvasRenderingContext2D): void {
  hindWing(context);
  ink(context, 5);
  context.save();
  hindWing(context);
  context.clip();
  context.fillStyle = C.hind;
  context.fillRect(-4, -6, 40, 40);
  stroke(context, C.silverShade, 1.5, () => {
    context.moveTo(3, 4);
    context.lineTo(21, 13);
    context.moveTo(3, 6);
    context.lineTo(13, 24);
  });
  context.setLineDash([2.2, 1.6]);
  stroke(context, C.fringe, 3.6, () => {
    context.moveTo(25, 9);
    context.bezierCurveTo(26, 22, 14, 28, 5, 23);
  });
  context.restore();
}

/** A shape of fur: a ragged edge of short tufts around an oval. */
function furPath(context: CanvasRenderingContext2D, y: number, wide: number, high: number) {
  const tufts = 22;
  context.beginPath();
  for (let index = 0; index <= tufts * 2; index++) {
    const angle = (index / (tufts * 2)) * 2 * Math.PI;
    const far = index % 2 === 0 ? 1 : 0.88;
    const at = [Math.sin(angle) * wide * far, y - Math.cos(angle) * high * far] as const;
    if (index === 0) context.moveTo(...at);
    else context.lineTo(...at);
  }
  context.closePath();
}

function paintAntennas(context: CanvasRenderingContext2D): void {
  for (const [color, wider] of [
    [C.outline, 2.6],
    [C.antenna, 0],
  ] as const) {
    for (const side of [-1, 1]) {
      stroke(context, color, 1.9 + wider, () => {
        context.moveTo(side * 3, -19);
        context.quadraticCurveTo(side * 6, -31, side * 15, -36);
      });
      stroke(context, color, 1.3 + wider * 0.8, () => {
        for (const [x, y, long] of [
          [5, -25, 5.6],
          [7.4, -29.6, 5.6],
          [10.8, -33.4, 4.6],
        ] as const) {
          context.moveTo(side * (x - long * 0.55), y - long * 0.62);
          context.lineTo(side * x, y);
          context.lineTo(side * (x + long * 0.85), y + long * 0.3);
        }
      });
    }
  }
}

function paintEyes(context: CanvasRenderingContext2D): void {
  for (const side of [-1, 1]) {
    context.beginPath();
    context.ellipse(side * 6.4, -18.5, 5.1, 5.5, side * 0.25, 0, 2 * Math.PI);
    ink(context, 3);
    context.fillStyle = C.eye;
    context.fill();
    context.beginPath();
    context.ellipse(side * 5.9, -19.9, 2.5, 2.9, 0, 0, 2 * Math.PI);
    context.fillStyle = C.pupil;
    context.fill();
    context.beginPath();
    context.arc(side * 5.9 - 1, -21.2, 1, 0, 2 * Math.PI);
    context.fillStyle = "#ffffff";
    context.fill();
  }
}

/** The size of a moth in its picture. */
const FIT = 0.92;

/** Paints one meal moth from above, its head up (-y). */
function paintMoth({ turn, wide }: { turn: number; wide: number }, folded = false): Paint {
  return (context) => {
    // A little smaller: the tips of its wings stay in their picture.
    context.scale(FIT, FIT);
    paintAntennas(context);
    // Short legs, under the wings.
    for (const side of [-1, 1]) {
      stroke(context, C.outline, 2.8, () => {
        context.moveTo(side * 6, -11);
        context.lineTo(side * 12, -19);
        context.moveTo(side * 6, 4);
        context.lineTo(side * 13, 17);
      });
    }
    for (const side of [-1, 1]) {
      context.save();
      context.scale(side, 1);
      context.save();
      context.translate(3.5, 1);
      context.rotate(folded ? 0.35 : turn * 0.6);
      context.scale(folded ? 0.6 : wide, 1);
      paintHindWing(context);
      context.restore();
      context.restore();
    }
    const body = () => {
      furPath(context, 12.5, 7.6, 14.5);
      ink(context, 3.4);
      context.fillStyle = C.belly;
      context.fill();
      for (const [y, half] of [
        [9, 5.6],
        [14.5, 5],
        [19.5, 3.8],
      ] as const) {
        stroke(context, C.furShade, 2, () => {
          context.moveTo(-half, y);
          context.quadraticCurveTo(0, y + 2.6, half, y);
        });
      }
    };
    if (!folded) body();
    for (const side of [-1, 1]) {
      context.save();
      context.scale(side, 1);
      context.translate(4.5, -7);
      context.rotate(turn);
      context.scale(wide, 1);
      paintForeWing(context);
      context.restore();
    }
    // The plump chest in its fur, a light collar, and the head.
    furPath(context, -6, 10, 10.5);
    ink(context, 3.4);
    context.fillStyle = C.fur;
    context.fill();
    stroke(context, "#fffaf0", 3, () => {
      context.moveTo(-5, -9);
      context.quadraticCurveTo(-3, -12.4, 2, -12.6);
    });
    stroke(context, C.furShade, 2, () => {
      context.moveTo(-4, 0);
      context.lineTo(-2.4, 2.6);
      context.moveTo(0, -1);
      context.lineTo(0.4, 2.4);
      context.moveTo(4.4, -0.6);
      context.lineTo(3, 2);
    });
    furPath(context, -17.5, 7.6, 6.2);
    ink(context, 3);
    context.fillStyle = C.fur;
    context.fill();
    paintEyes(context);
  };
}

/** A soft, pale light as of the moon. It is not golden: gold is pollen. */
function paintLight(context: CanvasRenderingContext2D): void {
  const shine = context.createRadialGradient(0, 0, 0, 0, 0, 46);
  shine.addColorStop(0, "rgba(250, 252, 255, 0.95)");
  shine.addColorStop(0.25, "rgba(226, 236, 255, 0.55)");
  shine.addColorStop(0.6, "rgba(180, 204, 246, 0.18)");
  shine.addColorStop(1, "rgba(160, 190, 240, 0)");
  context.fillStyle = shine;
  context.fillRect(-48, -48, 96, 96);
}

/** The lumps of the three puffs: the place and the radius of each one. */
const PUFFS = [
  [
    [-14, 6, 17],
    [10, 10, 19],
    [2, -12, 19],
    [19, -8, 12],
    [-18, -10, 11],
  ],
  [
    [-12, -8, 18],
    [13, -7, 17],
    [1, 12, 20],
    [-20, 10, 11],
    [20, 11, 10],
  ],
  [
    [0, 0, 21],
    [-18, 3, 14],
    [16, 8, 15],
    [10, -16, 13],
    [-8, -17, 12],
  ],
] as const;

type Puff = (typeof PUFFS)[number];

/** The whole puff as one flat shape, a little larger: only its edge shows around the dust. */
const paintRim =
  (puff: Puff): Paint =>
  (context) => {
    context.fillStyle = "#ff3d78";
    for (const [x, y, radius] of puff) {
      context.beginPath();
      context.arc(x, y, radius + 6, 0, 2 * Math.PI);
      context.fill();
    }
  };

/** A puff of wing scales: soft lumps, light on the side of the light, with flakes that glitter. */
const paintDust =
  (puff: Puff, seed: number): Paint =>
  (context) => {
    const lump = (color: string, grow: number, aside: number) => {
      context.fillStyle = color;
      for (const [x, y, radius] of puff) {
        context.beginPath();
        context.arc(x - aside, y - aside, radius * grow, 0, 2 * Math.PI);
        context.fill();
      }
    };
    lump("#7c5d58", 1, 0);
    lump("#a88678", 0.9, 1.2);
    lump(C.dust, 0.66, 3.4);
    lump("#efe0d2", 0.34, 6);
    for (let index = 0; index < 15; index++) {
      const angle = index * 2.4 + seed;
      const far = 7 + 25 * Math.sqrt(((index * 7) % 15) / 15);
      context.save();
      context.translate(Math.cos(angle) * far, Math.sin(angle) * far);
      context.rotate(angle * 3);
      context.beginPath();
      context.ellipse(0, 0, 2.5, 1.2, 0, 0, 2 * Math.PI);
      context.fillStyle = index % 3 === 0 ? "#f4f6fa" : C.copperLight;
      context.fill();
      context.restore();
    }
  };

/** One scale of a wing: a small shingle. */
function paintScale(context: CanvasRenderingContext2D): void {
  context.beginPath();
  context.moveTo(0, 34);
  context.bezierCurveTo(-26, 20, -28, -18, -14, -32);
  context.lineTo(-5, -24);
  context.lineTo(3, -34);
  context.lineTo(12, -25);
  context.bezierCurveTo(28, -12, 24, 22, 0, 34);
  context.closePath();
  ink(context, 8);
  context.fillStyle = C.copperLight;
  context.fill();
  stroke(context, "#fbe3cf", 6, () => {
    context.moveTo(-10, -12);
    context.quadraticCurveTo(-13, 6, -4, 18);
  });
}

export function paintMealmoths() {
  const pictures: Paint[] = [
    ...WINGS.map((wings) => paintMoth(wings)),
    paintMoth(FOLDED, true),
    (context) => {
      context.scale(FIT, FIT);
      paintEyes(context);
    },
    paintLight,
    ...PUFFS.map((puff, index) => paintDust(puff, index * 1.7)),
    ...PUFFS.map(paintRim),
    paintScale,
  ];
  return textureOf(
    canvasOf(SIDE * MEAL_MOTH_FRAME_COUNT, SIDE, 2, (context) => {
      pictures.forEach((paint, index) => {
        context.save();
        context.translate(SIDE * (index - (MEAL_MOTH_FRAME_COUNT - 1) / 2), 0);
        paint(context);
        context.restore();
      });
    }),
  );
}

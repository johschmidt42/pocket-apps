import {
  BIKER_BACK,
  BIKER_FORE,
  BIKER_FOREHEAD,
  BIKER_HIND,
  BIKER_TANK,
  bikerWingPicture,
  HOLE_PICTURE,
  POST_PICTURE,
  type BikerWingFrame,
} from "../models/bikerwings.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, glow, stroke, traceBlob, traceOval } from "./paint-canvas.ts";
import { between, hsl, type Point } from "./paint-shapes.ts";

// The painted pictures of the Black Biker (`models/blackbiker.ts`): its smoky wings with a dull violet shine, the skin of its
// body, and the old post of the fence (`models/bikerpost.ts`) with its gnawed holes. All edges are soft.

/** Pixels for one unit of the figure (it is 4 times as large in the field), and for one field unit of the post. */
const WING_SCALE = 5;
const SKIN_SCALE = 7;
const POST_SCALE = 1.3;
const HOLE_SCALE = 2;

const p = (x: number, y: number): Point => ({ x, y });

type WingPlan = {
  frame: BikerWingFrame;
  outline: Point[];
  veins: [Point, Point, Point][];
  seed: number;
};

const FORE: WingPlan = {
  frame: BIKER_FORE,
  outline: [
    p(-1, -1),
    p(12, -3.4),
    p(28, -4.2),
    p(40, -3),
    p(46.5, 1.5),
    p(46, 8),
    p(39, 13.4),
    p(26, 14.6),
    p(12, 9.5),
    p(1, 3),
  ],
  veins: [
    [p(0, 0), p(20, -2), p(41, -0.6)],
    [p(0, 1), p(18, 1.8), p(43, 4.5)],
    [p(1, 1.6), p(16, 5), p(36, 11.5)],
    [p(1, 2), p(10, 6), p(22, 12.6)],
    [p(27, -2.2), p(26, 4), p(29, 9.5)],
    [p(14, -1.6), p(14, 3), p(17, 8.4)],
    [p(36, -1.4), p(34.5, 3), p(37, 7.5)],
  ],
  seed: 7201,
};

const HIND: WingPlan = {
  frame: BIKER_HIND,
  outline: [
    p(-1, -1),
    p(9, -3),
    p(20, -3.2),
    p(28.5, -0.6),
    p(31, 4.4),
    p(27, 9.8),
    p(17, 11.8),
    p(7, 8),
    p(0, 3),
  ],
  veins: [
    [p(0, 0), p(14, -1.6), p(27, 1)],
    [p(0, 1), p(13, 2.6), p(27, 6.4)],
    [p(1, 1.8), p(9, 5.5), p(17, 10)],
    [p(17, -1.8), p(17, 2), p(19, 6)],
  ],
  seed: 7231,
};

/** Takes away a little of the color along a shape: no hard edge. */
function softenEdge(
  context: CanvasRenderingContext2D,
  widths: readonly (readonly [number, number])[],
  trace: () => void,
): void {
  context.save();
  context.globalCompositeOperation = "destination-out";
  for (const [width, alpha] of widths)
    stroke(context, `rgba(0, 0, 0, ${String(alpha)})`, width, trace);
  context.restore();
}

/** A wing: "fore" or "hind", on the right side (1) or on the left side (-1, the mirror picture). */
export function paintBikerWing(kind: "fore" | "hind", side: 1 | -1): HTMLCanvasElement {
  const plan = kind === "fore" ? FORE : HIND;
  const { width, height, middleAlong, middleBehind } = bikerWingPicture(plan.frame);
  const { to } = plan.frame;
  return canvasOf(width, height, WING_SCALE, (context) => {
    const random = cosmeticRandom(plan.seed);
    context.scale(side, -1);
    context.translate(-middleAlong, -middleBehind);
    const shape = () => {
      traceBlob(context, plan.outline, 0);
    };
    // Smoky at the root, a dull violet in the middle, clear at the tip.
    const ground = context.createLinearGradient(0, 0, to, 6);
    ground.addColorStop(0, hsl(258, 26, 14, 0.94));
    ground.addColorStop(0.35, hsl(262, 30, 30, 0.82));
    ground.addColorStop(0.7, hsl(270, 28, 42, 0.68));
    ground.addColorStop(1, hsl(284, 24, 34, 0.7));
    fill(context, ground, shape);
    context.save();
    context.beginPath();
    shape();
    context.clip();
    // The shine: broad soft strokes in rose and gray violet, along the wing.
    for (let dab = 0; dab < 26; dab++) {
      const at = p(between(random, 6, to), between(random, -2, 12));
      const tone = random() < 0.5 ? hsl(300, 26, 66, 0.1) : hsl(255, 30, 74, 0.1);
      fill(context, tone, () => {
        traceOval(context, at, between(random, 3, 8), between(random, 0.7, 1.8), 0.16, 0);
      });
    }
    fill(
      context,
      glow(context, p(to * 0.55, 0), 0, to * 0.42, [hsl(276, 34, 80, 0.4), hsl(276, 34, 70, 0)]),
      shape,
    );
    context.restore();
    for (const [from, over, end] of plan.veins)
      stroke(context, hsl(260, 32, 12, 0.62), 0.55, () => {
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(over.x, over.y, end.x, end.y);
      });
    // The strong front edge of the wing.
    stroke(context, hsl(260, 30, 11, 0.85), 1.1, () => {
      context.moveTo(0, -0.6);
      context.quadraticCurveTo(24, -5, 42, -2);
    });
    softenEdge(
      context,
      [
        [1.8, 0.25],
        [0.8, 0.4],
      ],
      shape,
    );
  });
}

/** Short hairs of fur around the middle: each one points to the outside. Dark ones first, then the light ones at the top left. */
function paintFur(
  context: CanvasRenderingContext2D,
  random: () => number,
  size: Point,
  count: number,
): void {
  for (let hair = 0; hair < count; hair++) {
    const angle = between(random, 0, 2 * Math.PI);
    const far = Math.sqrt(random());
    const at = p(Math.cos(angle) * far * size.x, Math.sin(angle) * far * size.y);
    // The light comes from the top left: there the hairs are violet gray.
    const light = (-Math.cos(angle) + Math.sin(angle)) * 0.5 * far;
    const tone = 12 + Math.max(light, -0.2) * 26 + between(random, -4, 7);
    const turn = angle + between(random, -0.5, 0.5);
    const long = between(random, 1.4, 3.2);
    stroke(context, hsl(262, 20, tone, 0.75), between(random, 0.25, 0.6), () => {
      context.moveTo(at.x, at.y);
      context.lineTo(at.x + Math.cos(turn) * long, at.y + Math.sin(turn) * long);
    });
  }
}

/** A strap of old leather with its stitches and studs, from one point over another one to the end. */
function paintStrap(context: CanvasRenderingContext2D, from: Point, over: Point, to: Point): void {
  const trace = (shift: number) => () => {
    context.moveTo(from.x + shift, from.y);
    context.quadraticCurveTo(over.x + shift, over.y, to.x + shift, to.y);
  };
  stroke(context, hsl(262, 30, 4, 0.55), 5, trace(0.5));
  stroke(context, hsl(18, 34, 17), 4, trace(0));
  stroke(context, hsl(20, 34, 27), 3, trace(-0.15));
  stroke(context, hsl(24, 34, 42, 0.5), 0.7, trace(-1.1));
  for (const part of [0.14, 0.32, 0.5, 0.68, 0.86]) {
    const rest = 1 - part;
    const at = p(
      rest * rest * from.x + 2 * rest * part * over.x + part * part * to.x,
      rest * rest * from.y + 2 * rest * part * over.y + part * part * to.y,
    );
    fill(context, hsl(20, 30, 8, 0.8), () => {
      traceOval(context, p(at.x + 0.2, at.y - 0.25), 1.15, 1.15, 0, 0);
    });
    fill(
      context,
      glow(context, p(at.x - 0.3, at.y + 0.35), 0, 1.3, [
        hsl(250, 12, 90),
        hsl(250, 8, 62),
        hsl(250, 10, 34),
      ]),
      () => {
        traceOval(context, at, 0.95, 0.95, 0, 0);
      },
    );
  }
}

/** The emblem of the gang: a pale skull of a bee with two worn wings, painted on by hand. Its chin points to the head. */
function paintEmblem(context: CanvasRenderingContext2D): void {
  const bone = hsl(38, 24, 70);
  const dark = hsl(262, 24, 9);
  for (const side of [-1, 1])
    for (const [turn, long] of [
      [0.3, 6],
      [-0.02, 5.2],
      [-0.34, 4.2],
    ] as const)
      fill(context, hsl(36, 18, 58, 0.9), () => {
        traceOval(
          context,
          p(side * (2.2 + long * 0.5), 0.8 + turn * 4.6),
          long * 0.6,
          0.8,
          side * turn,
          0,
        );
      });
  fill(context, glow(context, p(-1, 1), 0, 5.4, [hsl(40, 32, 82), bone, hsl(30, 18, 46)]), () => {
    traceBlob(
      context,
      [
        p(0, 4.8),
        p(3.4, 3.5),
        p(4, 0.2),
        p(2.2, -2),
        p(1.7, -4.6),
        p(-1.7, -4.6),
        p(-2.2, -2),
        p(-4, 0.2),
        p(-3.4, 3.5),
      ],
      0,
    );
  });
  for (const side of [-1, 1])
    fill(context, dark, () => {
      traceOval(context, p(side * 1.6, 0.4), 1.15, 1.35, side * -0.45, 0);
    });
  stroke(context, dark, 0.4, () => {
    context.moveTo(-0.3, -1.6);
    context.lineTo(0, -1);
    context.lineTo(0.3, -1.6);
    for (const x of [-0.85, 0, 0.85]) {
      context.moveTo(x, -2.8);
      context.lineTo(x, -4);
    }
  });
}

/** Its back: deep black fur with a violet light at the top left, a harness of leather with studs, and the emblem. */
export function paintBikerBack(): HTMLCanvasElement {
  const { width, height } = BIKER_BACK;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    const random = cosmeticRandom(7261);
    context.scale(1, -1);
    fill(
      context,
      glow(context, p(-5, 5), 0, 21, [
        hsl(262, 22, 27),
        hsl(262, 26, 15),
        hsl(262, 30, 7),
        hsl(262, 30, 6, 0),
      ]),
      () => {
        traceOval(context, p(0, 0), 17.5, 17, 0, 0);
      },
    );
    paintFur(context, random, p(15, 14.6), 900);
    paintStrap(context, p(-11.5, 11), p(-8, 1), p(-10.5, -11));
    paintStrap(context, p(11.5, 11), p(8, 1), p(10.5, -11));
    paintEmblem(context);
    // The fur lies over the edges of the leather here and there.
    for (let hair = 0; hair < 70; hair++) {
      const side = random() < 0.5 ? -1 : 1;
      const at = p(side * between(random, 6.4, 12.4), between(random, -11, 11));
      stroke(context, hsl(262, 22, between(random, 9, 24), 0.8), 0.4, () => {
        context.moveTo(at.x, at.y);
        context.lineTo(at.x + side * between(random, 0.4, 1.4), at.y + between(random, -1.6, 1.6));
      });
    }
  });
}

/** Its abdomen: a tank in black lacquer with dark rings, a broad dull violet shine and a soft light at the top left. */
export function paintBikerTank(): HTMLCanvasElement {
  const { width, height } = BIKER_TANK;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    const random = cosmeticRandom(7267);
    context.scale(1, -1);
    const body = () => {
      traceOval(context, p(0, 0), 15.6, 18.4, 0, 0);
    };
    fill(
      context,
      glow(context, p(-4.5, 5), 0, 23, [
        hsl(258, 22, 23),
        hsl(258, 26, 13),
        hsl(260, 30, 7),
        hsl(260, 34, 5),
      ]),
      body,
    );
    context.save();
    context.beginPath();
    body();
    context.clip();
    // The violet shine: two wide curved bands along the body.
    for (const [x, wide, alpha] of [
      [-6.6, 6.4, 0.2],
      [-7, 3.6, 0.26],
      [8.4, 3.2, 0.16],
    ] as const)
      stroke(context, hsl(270, 34, 60, alpha), wide, () => {
        context.moveTo(x * 0.55, -15);
        context.quadraticCurveTo(x * 1.35, 0, x * 0.5, 15.5);
      });
    // The rings: a dark line with a thin light edge behind it.
    for (const y of [-11.5, -5.2, 1.6, 8.6]) {
      const bow = 2.4;
      stroke(context, hsl(260, 34, 3, 0.75), 1.3, () => {
        context.moveTo(-17, y - bow);
        context.quadraticCurveTo(0, y + bow, 17, y - bow);
      });
      stroke(context, hsl(266, 26, 58, 0.24), 0.5, () => {
        context.moveTo(-15, y + 1 - bow);
        context.quadraticCurveTo(-3, y + 1 + bow * 0.7, 12, y + 1 - bow * 0.4);
      });
    }
    // The light: soft, in two spots, and fine scratches in the lacquer.
    fill(
      context,
      glow(context, p(-6, 7), 0, 6.5, [
        hsl(270, 40, 88, 0.6),
        hsl(270, 36, 78, 0.18),
        hsl(270, 36, 70, 0),
      ]),
      () => {
        traceOval(context, p(-6, 7), 4.4, 6.5, 0.45, 0);
      },
    );
    fill(
      context,
      glow(context, p(-6.6, -3.4), 0, 4, [hsl(270, 40, 84, 0.34), hsl(270, 36, 70, 0)]),
      () => {
        traceOval(context, p(-6.6, -3.4), 2.6, 4, 0.2, 0);
      },
    );
    for (let scratch = 0; scratch < 22; scratch++) {
      const at = p(between(random, -12, 12), between(random, -14, 14));
      const long = between(random, 0.8, 3);
      stroke(context, hsl(268, 20, 74, 0.16), 0.22, () => {
        context.moveTo(at.x, at.y);
        context.lineTo(at.x + long, at.y + between(random, -1, 1));
      });
    }
    context.restore();
  });
}

/** Its bald forehead: a plate of dull violet steel with dents, scratches and a soft light. */
export function paintBikerForehead(): HTMLCanvasElement {
  const { width, height } = BIKER_FOREHEAD;
  return canvasOf(width, height, SKIN_SCALE, (context) => {
    const random = cosmeticRandom(7283);
    context.scale(1, -1);
    const plate = () => {
      traceBlob(
        context,
        [
          p(-9.6, -1),
          p(-7.4, 5),
          p(0, 7),
          p(7.4, 5),
          p(9.6, -1),
          p(4.6, -4.6),
          p(0, -7),
          p(-4.6, -4.6),
        ],
        0,
      );
    };
    stroke(context, hsl(262, 30, 5, 0.5), 1.6, plate);
    fill(
      context,
      glow(context, p(-3, 2.6), 0, 11.5, [hsl(250, 14, 72), hsl(252, 14, 50), hsl(256, 18, 28)]),
      plate,
    );
    context.save();
    context.beginPath();
    plate();
    context.clip();
    for (const [x, y, size] of [
      [3.6, 2.6, 1.3],
      [5.8, -0.4, 1],
      [-0.6, -2.4, 0.9],
    ] as const) {
      fill(context, hsl(256, 18, 22, 0.75), () => {
        traceOval(context, p(x, y), size * 1.3, size, 0.4, 0);
      });
      stroke(context, hsl(250, 16, 82, 0.5), 0.35, () => {
        context.arc(x, y, size * 1.15, 3.6, 5.8);
      });
    }
    for (let scratch = 0; scratch < 16; scratch++) {
      const at = p(between(random, -7, 6), between(random, -4, 5));
      stroke(context, hsl(250, 12, random() < 0.5 ? 86 : 20, 0.4), 0.25, () => {
        context.moveTo(at.x, at.y);
        context.lineTo(at.x + between(random, 0.6, 3), at.y + between(random, 0.4, 2.4));
      });
    }
    fill(
      context,
      glow(context, p(-3.4, 3.6), 0, 3.4, [hsl(250, 30, 96, 0.8), hsl(250, 30, 90, 0)]),
      () => {
        traceOval(context, p(-3.4, 3.6), 3.4, 1.7, 0.3, 0);
      },
    );
    context.restore();
  });
}

/** The outline of the post in its half: `x` from its middle to its broken end, `y` across it. */
const POST_HALF: Point[] = [
  p(-90, -61),
  p(60, -62),
  p(150, -58),
  p(230, -61),
  p(262, -57),
  p(271, -40),
  p(262, -24),
  p(277, -8),
  p(265, 10),
  p(274, 28),
  p(263, 46),
  p(256, 60),
  p(170, 59),
  p(90, 62),
  p(-90, 61),
];

/** The long grain of old wood, between the edges of the post. */
function paintGrain(context: CanvasRenderingContext2D, random: () => number): void {
  for (let line = 0; line < 60; line++) {
    const y = between(random, -58, 58);
    const from = between(random, -30, 230);
    const long = between(random, 40, 170);
    // Near a knot, the grain goes around it.
    const bow = between(random, -5, 5);
    const color =
      random() < 0.62 ? hsl(30, 14, 22, between(random, 0.12, 0.34)) : hsl(40, 16, 76, 0.2);
    stroke(context, color, between(random, 0.7, 2.1), () => {
      context.moveTo(from, y);
      context.quadraticCurveTo(from + long / 2, y + bow, from + long, y);
    });
  }
}

/** A crack: dark, wide in its middle, with a light lower edge. */
function paintCrack(context: CanvasRenderingContext2D, points: Point[], width: number): void {
  const [start = p(0, 0), over = start, end = over] = points;
  const trace = (shift: number) => () => {
    context.moveTo(start.x, start.y + shift);
    context.quadraticCurveTo(over.x, over.y + shift, end.x, end.y + shift);
  };
  stroke(context, hsl(40, 22, 74, 0.35), width, trace(width * 0.7));
  stroke(context, hsl(24, 20, 9, 0.9), width, trace(0));
  stroke(context, hsl(24, 20, 6, 0.9), width * 0.5, trace(-width * 0.2));
}

/**
 * One half of the old post of the fence: the right one (1) or the left one (-1). Gray wood with grain, knots and cracks,
 * a rusty wire around it, moss at its edge, light from the top. `worn`: the stones of Seven tore long cracks into it.
 */
export function paintBikerPost(side: 1 | -1, worn: boolean): HTMLCanvasElement {
  const { half, high } = POST_PICTURE;
  return canvasOf(half, high, POST_SCALE, (context) => {
    const random = cosmeticRandom(side > 0 ? 7301 : 7331);
    context.scale(side, 1);
    context.translate(-half / 2, 0);
    // The inner end is cut at the picture edge: the two halves join there.
    const shape = () => {
      traceBlob(context, POST_HALF, 0);
    };
    // Its soft shadow on the ground.
    for (const [grow, alpha] of [
      [18, 0.1],
      [10, 0.14],
      [4, 0.16],
    ] as const)
      stroke(context, hsl(80, 30, 6, alpha), grow, () => {
        traceBlob(
          context,
          POST_HALF.map(({ x, y }) => p(x, y * 0.98 + 6)),
          0,
        );
      });
    const ground = context.createLinearGradient(0, -62, 0, 62);
    ground.addColorStop(0, hsl(36, 12, 50));
    ground.addColorStop(0.2, hsl(38, 14, 64));
    ground.addColorStop(0.45, hsl(34, 12, 52));
    ground.addColorStop(0.8, hsl(30, 14, 34));
    ground.addColorStop(1, hsl(28, 16, 22));
    fill(context, ground, shape);
    context.save();
    context.beginPath();
    shape();
    context.clip();
    paintGrain(context, random);
    for (const knot of side > 0 ? [p(66, 24), p(206, -26)] : [p(150, 26), p(40, -30)]) {
      for (const [size, color] of [
        [15, hsl(28, 18, 30, 0.6)],
        [10, hsl(28, 20, 22, 0.7)],
        [5, hsl(26, 22, 14, 0.85)],
      ] as const)
        stroke(context, color, 2.2, () => {
          traceOval(context, knot, size * 1.7, size * 0.8, 0.05, 0);
        });
    }
    paintCrack(context, [p(36, 6), p(110, -4), p(172, 5)], 3.2);
    paintCrack(context, [p(196, 34), p(226, 30), p(268, 36)], 2.6);
    if (worn) {
      paintCrack(context, [p(-10, -20), p(70, -34), p(150, -14)], 7);
      paintCrack(context, [p(60, 36), p(140, 22), p(236, 44)], 6);
      paintCrack(context, [p(-10, 14), p(24, 30), p(44, 60)], 8);
      paintCrack(context, [p(150, -14), p(190, -44), p(216, -62)], 6);
      // Fresh pale wood where the stones hit.
      for (let chip = 0; chip < 16; chip++)
        fill(context, hsl(34, 44, 66, 0.75), () => {
          const at = p(between(random, 0, 250), between(random, -52, 52));
          traceOval(context, at, between(random, 4, 13), between(random, 1.4, 3.6), 0.06, 0);
        });
    }
    // The broken end is lighter.
    fill(
      context,
      glow(context, p(276, 0), 0, 46, [hsl(34, 36, 62, 0.6), hsl(34, 36, 62, 0)]),
      () => {
        traceOval(context, p(272, 0), 46, 70, 0, 0);
      },
    );
    // A rusty wire around the post, with its shade, and two nails.
    const wire = side > 0 ? 142 : 226;
    for (const shift of [0, 9]) {
      stroke(context, hsl(20, 30, 10, 0.4), 4.4, () => {
        context.moveTo(wire + shift + 3, -64);
        context.quadraticCurveTo(wire + shift + 12, 0, wire + shift - 1, 64);
      });
      stroke(context, hsl(18, 42, 34), 3, () => {
        context.moveTo(wire + shift, -64);
        context.quadraticCurveTo(wire + shift + 9, 0, wire + shift - 4, 64);
      });
      stroke(context, hsl(24, 48, 56, 0.7), 1, () => {
        context.moveTo(wire + shift - 0.6, -60);
        context.quadraticCurveTo(wire + shift + 7, -20, wire + shift + 7, 6);
      });
    }
    fill(context, hsl(16, 34, 24), () => {
      traceOval(context, p(wire - 16, -30), 4.6, 4.2, 0, 0);
    });
    fill(context, hsl(26, 40, 58, 0.8), () => {
      traceOval(context, p(wire - 17.4, -31.6), 1.8, 1.4, 0, 0);
    });
    // Moss along the lower edge and in the corner.
    for (let dab = 0; dab < 90; dab++) {
      const x = between(random, 0, 1) ** 1.8 * 150 + (side > 0 ? 90 : 10);
      const at = p(x, 60 - between(random, 0, 1) ** 2 * 26);
      fill(context, hsl(between(random, 74, 98), 32, between(random, 24, 44), 0.55), () => {
        traceOval(context, at, between(random, 2, 6), between(random, 1.6, 3.6), 0, 0);
      });
    }
    context.restore();
    softenEdge(
      context,
      [
        [5, 0.2],
        [2.2, 0.35],
      ],
      () => {
        // Not at the inner end: there the halves join.
        context.moveTo(0, -61);
        for (const { x, y } of POST_HALF.slice(1, -1)) context.lineTo(x, y);
        context.lineTo(0, 61);
      },
    );
  });
}

/** A round gnawed hole in the wood: deep and dark, with a pale fresh rim, tooth marks and sawdust around it. */
export function paintBikerHole(): HTMLCanvasElement {
  const { width, height } = HOLE_PICTURE;
  return canvasOf(width, height, HOLE_SCALE, (context) => {
    const random = cosmeticRandom(7361);
    fill(context, hsl(38, 52, 74, 0.7), () => {
      for (let grain = 0; grain < 90; grain++) {
        const angle = between(random, 0, 2 * Math.PI);
        const far = 25 + between(random, 0, 1) ** 2 * 11;
        traceOval(
          context,
          p(Math.cos(angle) * far, Math.sin(angle) * far),
          between(random, 0.6, 1.8),
          between(random, 0.5, 1.1),
          angle,
          0,
        );
      }
    });
    const rim = Array.from({ length: 16 }, (_, index) => {
      const angle = (2 * Math.PI * index) / 16;
      const far = 27 + between(random, -1.6, 1.6);
      return p(Math.cos(angle) * far, Math.sin(angle) * far);
    });
    fill(
      context,
      glow(context, p(-4, 8), 0, 34, [hsl(34, 46, 60), hsl(34, 48, 66), hsl(30, 34, 44)]),
      () => {
        traceBlob(context, rim, 0);
      },
    );
    for (let tooth = 0; tooth < 18; tooth++) {
      const angle = (2 * Math.PI * tooth) / 18;
      stroke(context, hsl(28, 40, 30, 0.45), 1.3, () => {
        context.moveTo(Math.cos(angle) * 20, Math.sin(angle) * 20);
        context.lineTo(Math.cos(angle + 0.1) * 25, Math.sin(angle + 0.1) * 25);
      });
    }
    fill(
      context,
      glow(context, p(3, 6), 0, 25, [hsl(24, 34, 15), hsl(22, 34, 7), hsl(20, 30, 4)]),
      () => {
        traceOval(context, p(0, 0), 21.5, 21.5, 0, 0);
      },
    );
    // The light on the lower wall of the hole.
    stroke(context, hsl(32, 44, 48, 0.4), 2.4, () => {
      context.arc(0, 0, 19.5, 0.5, 2.3);
    });
  });
}

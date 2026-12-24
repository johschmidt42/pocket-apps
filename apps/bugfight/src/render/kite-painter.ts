import { KITE } from "../content/kite.ts";
import { canvasOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fill, FULL, glow, stroke, traceOval } from "./paint-canvas.ts";

/**
 * The painted pictures of "The Kite" (`kite-view.ts`), from above, on two sheets. The large ones: the paper of the kite, its
 * shade, and its faces, painted with a wide brush: cheeky, hit, dizzy and winking. The small ones: a piece of the tail, three
 * bows, a scrap of a bow, a moth with open, half open and closed wings, a streak of wind, and the arrow of a gust.
 */

type Context = CanvasRenderingContext2D;

export const KITE_FRAMES = { paper: 0, shade: 1, cheeky: 2, hit: 3, dizzy: 4, wink: 5 } as const;
export const KITE_FRAME_COUNT = 6;
/** Half the side of the picture of the kite. */
export const KITE_HALF = 124;

export const TAIL_FRAMES = {
  ...{ piece: 0, bow: 1, moth: 4, streak: 7, arrow: 8, rim: 9, shade: 10 },
} as const;
export const TAIL_FRAME_COUNT = 11;
export const TAIL_BOWS = 3;
export const TAIL_HALF = 48;

function sheetOf(
  half: number,
  count: number,
  scale: number,
  frames: readonly (readonly [frame: number, draw: (context: Context) => void])[],
): HTMLCanvasElement {
  const side = half * 2;
  return canvasOf(side * count, side, scale, (context) => {
    for (const [frame, draw] of frames) {
      context.save();
      context.translate((frame + 0.5 - count / 2) * side, 0);
      context.beginPath();
      context.rect(-half, -half, side, side);
      context.clip();
      draw(context);
      context.restore();
    }
  });
}

const { wide: WIDE, high: HIGH } = KITE.half;
/** The cross of the sticks is over the middle of the paper: the upper part is shorter. */
const CROSS = -HIGH * 0.24;

/** The outline of the paper: the wind blows its lower edges into soft curves. */
function traceKite(context: Context, grow = 0): void {
  context.moveTo(0, -HIGH - grow);
  context.quadraticCurveTo(WIDE * 0.52, -HIGH * 0.68, WIDE + grow, CROSS);
  context.quadraticCurveTo(WIDE * 0.42, HIGH * 0.36, 0, HIGH + grow);
  context.quadraticCurveTo(-WIDE * 0.42, HIGH * 0.36, -WIDE - grow, CROSS);
  context.quadraticCurveTo(-WIDE * 0.52, -HIGH * 0.68, 0, -HIGH - grow);
}

function paintPaper(context: Context): void {
  context.save();
  context.beginPath();
  traceKite(context);
  context.clip();
  // Four fields of paper, brick red and a dusty green by turns. Each one is a soft hollow.
  const fields = [
    { x: -1, y: -1, colors: ["#bd6750", "#a04a38", "#7c3427"] },
    { x: 1, y: -1, colors: ["#7f9d8e", "#5f8276", "#41605a"] },
    { x: -1, y: 1, colors: ["#789889", "#587a6f", "#3a5750"] },
    { x: 1, y: 1, colors: ["#b05c47", "#8f4032", "#672a20"] },
  ];
  for (const { x, y, colors } of fields) {
    const tall = y < 0 ? CROSS + HIGH : HIGH - CROSS;
    const middle = { x: x * WIDE * 0.34 - 12, y: CROSS + y * tall * 0.36 - 14 };
    fill(context, glow(context, middle, 0, 92, colors), () => {
      context.rect(x < 0 ? -WIDE - 4 : 0, y < 0 ? -HIGH - 4 : CROSS, WIDE + 4, tall + 8);
    });
  }
  // The creases of the paper run from the cross to the edges.
  const random = cosmeticRandom(52);
  for (let index = 0; index < 26; index++) {
    const angle = random() * FULL;
    const from = 14 + random() * 26;
    const to = from + 26 + random() * 50;
    const at = (far: number) =>
      [Math.cos(angle) * far, CROSS + Math.sin(angle) * far * 1.2] as const;
    stroke(context, random() < 0.5 ? "rgba(255,236,206,.12)" : "rgba(40,14,8,.13)", 2.6, () => {
      context.moveTo(...at(from));
      context.lineTo(...at(to));
    });
  }
  // The sticks press through from behind.
  for (const [color, width, shift] of [
    ["rgba(36, 14, 8, 0.38)", 7, 2.4],
    ["rgba(228, 196, 156, 0.5)", 3.2, -0.6],
  ] as const)
    stroke(context, color, width, () => {
      context.moveTo(shift, -HIGH);
      context.lineTo(shift, HIGH);
      context.moveTo(-WIDE, CROSS + shift);
      context.quadraticCurveTo(0, CROSS - 5 + shift, WIDE, CROSS + shift);
    });
  // The light from the top left, the shade at the bottom right.
  const light = context.createLinearGradient(-WIDE, -HIGH, WIDE * 0.7, HIGH * 0.7);
  light.addColorStop(0, "rgba(255, 238, 208, 0.26)");
  light.addColorStop(0.45, "rgba(255, 238, 208, 0)");
  light.addColorStop(1, "rgba(28, 8, 6, 0.36)");
  fill(context, light, () => {
    traceKite(context);
  });
  // The folded hem, a little lighter.
  stroke(context, "rgba(58, 20, 14, 0.4)", 9, () => {
    traceKite(context, -3);
  });
  stroke(context, "rgba(226, 190, 150, 0.55)", 4.6, () => {
    traceKite(context, -1);
  });
  context.restore();
}

const INK = "#33170f";
const CHALK = "#dcc7a4";

type Eye = "open" | "narrow" | "shut" | "spiral";

function paintEye(context: Context, x: number, eye: Eye, look: number): void {
  const y = CROSS - 8;
  if (eye === "shut") {
    stroke(context, INK, 6, () => {
      context.moveTo(x - 17, y + 3);
      context.quadraticCurveTo(x, y - 15, x + 17, y + 3);
    });
    return;
  }
  const high = eye === "narrow" ? 14 : 22;
  fill(context, INK, () => {
    traceOval(context, { x, y }, 23, high + 4, 0, 0);
  });
  fill(context, glow(context, { x: x - 5, y: y - 6 }, 0, 34, ["#e6d5b4", CHALK, "#b49a74"]), () => {
    traceOval(context, { x, y }, 18.5, high, 0, 0);
  });
  if (eye === "spiral") {
    stroke(context, INK, 3.4, () => {
      for (let step = 0; step < 34; step++) {
        const angle = step * 0.42;
        const far = 1.5 + step * 0.45;
        const at = [x + Math.cos(angle) * far, y + Math.sin(angle) * far] as const;
        if (step === 0) context.moveTo(...at);
        else context.lineTo(...at);
      }
    });
    return;
  }
  const pupil = eye === "narrow" ? 7.5 : 9;
  fill(context, INK, () => {
    context.arc(x + look, y + 3, pupil, 0, FULL);
  });
  fill(context, CHALK, () => {
    context.arc(x + look - 3, y - 1, 2.8, 0, FULL);
  });
}

type Face = { left: Eye; right: Eye; mouth: "grin" | "shout" | "wave" };

function paintFace(context: Context, { left, right, mouth }: Face): void {
  context.lineCap = "round";
  paintEye(context, -30, left, 4);
  paintEye(context, 30, right, 4);
  // The brows: one up, one down. That makes it cheeky.
  stroke(context, INK, 7, () => {
    const shout = mouth === "shout";
    context.moveTo(-50, CROSS - (shout ? 44 : 36));
    context.quadraticCurveTo(-34, CROSS - (shout ? 42 : 52), -14, CROSS - (shout ? 30 : 42));
    context.moveTo(14, CROSS - 30);
    context.quadraticCurveTo(32, CROSS - 38, 50, CROSS - (shout ? 44 : 31));
  });
  // Red cheeks.
  for (const x of [-46, 46])
    fill(context, glow(context, { x, y: CROSS + 24 }, 0, 15, ["#c9705cb0", "#c9705c00"]), () => {
      context.arc(x, CROSS + 24, 15, 0, FULL);
    });
  if (mouth === "wave") {
    stroke(context, INK, 6, () => {
      context.moveTo(-26, 26);
      context.bezierCurveTo(-14, 10, -8, 42, 2, 26);
      context.bezierCurveTo(10, 12, 18, 40, 26, 24);
    });
    return;
  }
  if (mouth === "shout") {
    fill(context, INK, () => {
      traceOval(context, { x: 0, y: 26 }, 15, 19, 0, 0);
    });
    fill(context, "#a34a44", () => {
      traceOval(context, { x: 0, y: 35 }, 9, 8, 0, 0);
    });
    return;
  }
  // The grin goes up on one side, with a gap between the teeth and the tongue out.
  const grin = () => {
    context.moveTo(-36, 8);
    context.quadraticCurveTo(0, 26, 38, 0);
    context.quadraticCurveTo(30, 47, 0, 48);
    context.quadraticCurveTo(-28, 44, -36, 8);
  };
  fill(context, INK, grin);
  context.save();
  context.beginPath();
  grin();
  context.clip();
  fill(context, CHALK, () => {
    context.roundRect(-19, 8, 16, 19, 4);
    context.roundRect(4, 8, 16, 17, 4);
  });
  context.restore();
  fill(context, glow(context, { x: 8, y: 40 }, 0, 26, ["#cf7a6c", "#a34a44"]), () => {
    context.moveTo(-6, 38);
    context.quadraticCurveTo(10, 30, 22, 36);
    context.quadraticCurveTo(28, 62, 13, 66);
    context.quadraticCurveTo(-3, 64, -6, 38);
  });
  stroke(context, "rgba(80, 24, 22, 0.6)", 2.4, () => {
    context.moveTo(9, 41);
    context.lineTo(12, 57);
  });
}

export function paintKite(): HTMLCanvasElement {
  const face = (look: Face) => (context: Context) => {
    paintFace(context, look);
  };
  return sheetOf(KITE_HALF, KITE_FRAME_COUNT, 1.6, [
    [KITE_FRAMES.paper, paintPaper],
    [
      KITE_FRAMES.shade,
      (context) => {
        // Many wide pale strokes: the edge gets soft without a filter.
        for (let step = 0; step < 6; step++)
          stroke(context, "rgba(14, 9, 2, 0.08)", 30 - step * 5, () => {
            traceKite(context, -8);
          });
        fill(context, "rgba(14, 9, 2, 0.44)", () => {
          traceKite(context, -8);
        });
      },
    ],
    [KITE_FRAMES.cheeky, face({ left: "open", right: "narrow", mouth: "grin" })],
    [KITE_FRAMES.hit, face({ left: "open", right: "open", mouth: "shout" })],
    [KITE_FRAMES.dizzy, face({ left: "spiral", right: "spiral", mouth: "wave" })],
    [KITE_FRAMES.wink, face({ left: "open", right: "shut", mouth: "grin" })],
  ]);
}

/** A piece of the tail lies along the x axis: a twisted ribbon. */
function paintPiece(context: Context): void {
  const ribbon = context.createLinearGradient(0, -11, 0, 11);
  ribbon.addColorStop(0, "#c98f74");
  ribbon.addColorStop(0.45, "#96513f");
  ribbon.addColorStop(1, "#562a20");
  fill(context, ribbon, () => {
    context.moveTo(-46, -8);
    context.quadraticCurveTo(-10, -12, 6, -3);
    context.quadraticCurveTo(24, -11, 46, -8);
    context.lineTo(46, 8);
    context.quadraticCurveTo(20, 11, 6, 4);
    context.quadraticCurveTo(-14, 12, -46, 8);
  });
  fill(context, "rgba(38, 14, 8, 0.4)", () => {
    context.moveTo(-6, -7);
    context.quadraticCurveTo(8, -2, 12, 6);
    context.quadraticCurveTo(2, 5, -6, -7);
  });
}

/** A bow of paper: two loops, two short ends and the knot. */
function paintBow(
  context: Context,
  [light, middle, dark]: readonly [string, string, string],
): void {
  const side = (way: number) => {
    fill(context, dark, () => {
      context.moveTo(0, 0);
      context.lineTo(way * 22, 27);
      context.lineTo(way * 29, 16);
      context.lineTo(way * 36, 18);
      context.closePath();
    });
    const loop = () => {
      context.moveTo(0, -2);
      context.bezierCurveTo(way * 12, -28, way * 40, -28, way * 42, -10);
      context.bezierCurveTo(way * 44, 14, way * 16, 14, 0, 2);
    };
    fill(context, glow(context, { x: way * 24 - 6, y: -16 }, 0, 40, [light, middle, dark]), loop);
    // The dark inside of the loop.
    fill(context, "rgba(30, 12, 8, 0.36)", () => {
      context.moveTo(way * 12, -5);
      context.bezierCurveTo(way * 20, -16, way * 34, -16, way * 33, -7);
      context.bezierCurveTo(way * 30, 2, way * 20, 3, way * 12, -5);
    });
  };
  side(-1);
  side(1);
  fill(context, glow(context, { x: -3, y: -5 }, 0, 14, [light, middle, dark]), () => {
    context.roundRect(-8, -9, 16, 18, 6);
  });
}

/** A moth from above, its head up. `open`: how far its wings are open, from 0 to 1. */
function paintMoth(context: Context, open: number): void {
  for (const way of [-1, 1]) {
    const reach = 14 + 26 * open;
    fill(
      context,
      glow(context, { x: way * reach * 0.45, y: -6 }, 0, 40, ["#b8a486", "#8a745a", "#544433"]),
      () => {
        context.moveTo(way * 4, -14);
        context.bezierCurveTo(way * reach * 0.8, -34, way * reach * 1.15, -20, way * reach, 2);
        context.bezierCurveTo(way * reach * 0.9, 24, way * 16, 30, way * 3, 14);
      },
    );
    fill(context, "rgba(58, 38, 26, 0.55)", () => {
      traceOval(context, { x: way * reach * 0.62, y: -6 }, 5.5 * open + 1.5, 6.5, 0, 0);
      traceOval(context, { x: way * reach * 0.5, y: 13 }, 3.5 * open + 1, 4, 0, 0);
    });
    fill(context, "#d8c7a6", () => {
      traceOval(context, { x: way * reach * 0.62 - 1, y: -7.5 }, 2 * open + 0.8, 2.4, 0, 0);
    });
  }
  // The fat soft body with its rings.
  fill(context, glow(context, { x: -4, y: -4 }, 0, 32, ["#d2bd98", "#977d5c", "#5a4530"]), () => {
    traceOval(context, { x: 0, y: 6 }, 9.5, 21, 0, 0);
  });
  stroke(context, "rgba(64, 42, 26, 0.5)", 2.4, () => {
    for (const y of [4, 11, 18]) {
      context.moveTo(-8, y);
      context.quadraticCurveTo(0, y + 4, 8, y);
    }
  });
  fill(context, glow(context, { x: -4, y: -24 }, 0, 20, ["#c9b38e", "#8d7454", "#5a4530"]), () => {
    context.arc(0, -18, 11.5, 0, FULL);
  });
  // The large eyes, and the round full mouth between them.
  for (const way of [-1, 1]) {
    fill(context, "#efe3c8", () => {
      context.arc(way * 6.5, -23, 6.4, 0, FULL);
    });
    fill(context, "#2a160c", () => {
      context.arc(way * 5.4, -24.4, 3.2, 0, FULL);
    });
    stroke(context, "#5a4530", 2.6, () => {
      context.moveTo(way * 4, -29);
      context.quadraticCurveTo(way * 9, -40, way * 18, -42);
    });
  }
}

export function paintTail(): HTMLCanvasElement {
  const bows = [
    ["#c57560", "#a04a38", "#692a20"],
    ["#8fae9d", "#5f8276", "#38554d"],
    ["#a98a9d", "#7a5a70", "#4c3345"],
  ] as const;
  return sheetOf(TAIL_HALF, TAIL_FRAME_COUNT, 1.6, [
    [TAIL_FRAMES.piece, paintPiece],
    ...bows.map(
      (colors, index) =>
        [
          TAIL_FRAMES.bow + index,
          (context: Context) => {
            paintBow(context, colors);
          },
        ] as const,
    ),
    ...[1, 0.55, 0.12].map(
      (open, index) =>
        [
          TAIL_FRAMES.moth + index,
          (context: Context) => {
            paintMoth(context, open);
          },
        ] as const,
    ),
    [
      TAIL_FRAMES.streak,
      (context) => {
        const line = context.createLinearGradient(-46, 0, 46, 0);
        line.addColorStop(0, "rgba(236, 226, 206, 0)");
        line.addColorStop(0.75, "rgba(236, 226, 206, 0.75)");
        line.addColorStop(1, "rgba(236, 226, 206, 0)");
        fill(context, line, () => {
          context.moveTo(-46, 0);
          context.quadraticCurveTo(10, -14, 46, 0);
          context.quadraticCurveTo(10, 14, -46, 0);
        });
      },
    ],
    [
      TAIL_FRAMES.arrow,
      (context) => {
        const arrow = (grow: number) => () => {
          context.moveTo(-30 - grow, -9 - grow);
          context.lineTo(6, -9 - grow);
          context.lineTo(4, -26 - grow * 1.5);
          context.lineTo(38 + grow * 1.4, 0);
          context.lineTo(4, 26 + grow * 1.5);
          context.lineTo(6, 9 + grow);
          context.lineTo(-30 - grow, 9 + grow);
          context.closePath();
        };
        fill(context, "rgba(48, 22, 10, 0.35)", arrow(4));
        fill(context, "#dd9a76", arrow(0));
      },
    ],
    [
      TAIL_FRAMES.rim,
      (context) => {
        fill(
          context,
          glow(context, { x: 0, y: 0 }, 0, 46, [
            "#f0946eaa",
            "#e8825a55",
            "#e8825a1c",
            "#e8825a00",
          ]),
          () => {
            context.arc(0, 0, 46, 0, FULL);
          },
        );
      },
    ],
    [
      TAIL_FRAMES.shade,
      (context) => {
        fill(
          context,
          glow(context, { x: 0, y: 0 }, 0, 46, [
            "rgba(14,9,2,.6)",
            "rgba(14,9,2,.4)",
            "rgba(14,9,2,0)",
          ]),
          () => {
            context.arc(0, 0, 46, 0, FULL);
          },
        );
      },
    ],
  ]);
}

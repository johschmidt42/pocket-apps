import { MAYFLY_COLORS } from "../models/mayfly.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";

/**
 * The painted pictures of the mayflies, side by side on one sheet: with the skin and after the moult (three positions of
 * the wings each), the empty skin, the mark of a fall, and a soft light. `mayflies-view.ts` draws them.
 */
export const MAYFLY_FRAMES = {
  /** The first of three pictures: the wings folded back, half open, wide open. */
  dull: 0,
  bright: 3,
  skin: 6,
  mark: 7,
  light: 8,
};
export const MAYFLY_FRAME_COUNT = 9;

/** One picture is this wide and high in the units of the paint functions. */
const SIDE = 96;

const C = MAYFLY_COLORS;

/** The three positions of the wings: the turn and the width of the front wing, and how far the threads fan out. */
const WINGS = [
  { turn: 1.05, wide: 0.6, fan: 0.12 },
  { turn: 0.42, wide: 0.9, fan: 0.42 },
  { turn: 0, wide: 1, fan: 0.8 },
] as const;

type Colors = {
  body: string;
  band: string;
  wing: string;
  edge: string;
  vein: string;
  thread: string;
  eye: string;
  outline: string;
};

const DULL: Colors = {
  body: C.skinBody,
  band: C.skinBand,
  wing: "rgba(204, 216, 212, 0.68)",
  edge: "#eef1ec",
  vein: "#98a3a4",
  thread: "#d8d0bd",
  eye: C.eye,
  outline: C.outline,
};
const BRIGHT: Colors = {
  body: C.body,
  band: C.band,
  wing: "rgba(196, 240, 255, 0.62)",
  edge: "#ffffff",
  vein: C.vein,
  thread: C.thread,
  eye: C.eye,
  outline: C.outline,
};

/** Paints one mayfly from above, its head up (-y). */
function paintMayfly(
  context: CanvasRenderingContext2D,
  { turn, wide, fan }: (typeof WINGS)[number],
  colors: Colors,
): void {
  const line = (color: string, width: number, path: () => void) => {
    context.beginPath();
    path();
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  };
  // The three long threads: with a dark edge, else they are lost on the light water.
  for (const [color, width] of [
    [colors.outline, 3.4],
    [colors.thread, 1.7],
  ] as const) {
    for (const side of [-1, 0, 1]) {
      line(color, width, () => {
        context.moveTo(0, 17);
        context.quadraticCurveTo(
          side * 9 * fan,
          40,
          side * 36 * fan,
          62 - Math.abs(side) * 9 * fan,
        );
      });
    }
    // The long front legs, held out in front.
    for (const side of [-1, 1]) {
      line(color === colors.thread ? colors.band : color, width * 1.15, () => {
        context.moveTo(side * 3, -10);
        context.lineTo(side * 7, -19);
        context.lineTo(side * 4.4, -28);
      });
    }
  }
  for (const side of [-1, 1]) {
    const wing = (atY: number, angle: number, long: number, broad: number) => {
      context.save();
      context.scale(side, 1);
      context.translate(2, atY);
      context.rotate(angle);
      context.scale(1, wide);
      const path = () => {
        context.moveTo(0, 0);
        context.bezierCurveTo(
          long * 0.3,
          -broad * 0.5,
          long * 0.75,
          -broad * 0.72,
          long,
          -broad * 0.5,
        );
        context.bezierCurveTo(
          long * 1.08,
          -broad * 0.1,
          long * 0.8,
          broad * 0.5,
          long * 0.5,
          broad * 0.54,
        );
        context.bezierCurveTo(long * 0.25, broad * 0.52, long * 0.1, broad * 0.24, 0, 2);
        context.closePath();
      };
      line(colors.outline, 4.4, path);
      context.beginPath();
      path();
      context.fillStyle = colors.wing;
      context.fill();
      for (const part of [-0.28, 0, 0.26]) {
        line(colors.vein, 1.1, () => {
          context.moveTo(2, 0);
          context.quadraticCurveTo(long * 0.5, broad * part * 0.9, long * 0.86, broad * part);
        });
      }
      // The front edge catches the light.
      line(colors.edge, 2, () => {
        context.moveTo(3, -1);
        context.bezierCurveTo(
          long * 0.3,
          -broad * 0.38,
          long * 0.72,
          -broad * 0.58,
          long * 0.94,
          -broad * 0.4,
        );
      });
      context.restore();
    };
    wing(0, 0.62 + turn * 0.7, 18, 13);
    wing(-7, -0.36 + turn, 38, 25);
  }
  const inked = (fill: string, width = 3) => {
    context.strokeStyle = colors.outline;
    context.lineWidth = width;
    context.stroke();
    context.fillStyle = fill;
    context.fill();
  };
  const oval = (x: number, y: number, rx: number, ry: number) => {
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  };
  oval(0, 7, 3.6, 12.5);
  inked(colors.body);
  for (const y of [2, 7.5, 13]) {
    line(colors.band, 2, () => {
      context.moveTo(-2.8, y);
      context.lineTo(2.8, y);
    });
  }
  oval(0, -7.5, 5.4, 7.4);
  inked(colors.body);
  oval(0, -16, 4.8, 3.8);
  inked(colors.body, 2.6);
  for (const side of [-1, 1]) {
    oval(side * 4.6, -17, 3.5, 3.7);
    inked(colors.eye, 2.2);
    oval(side * 3.8, -18.4, 1.2, 1.3);
    context.fillStyle = "#fff2e6";
    context.fill();
  }
}

/** The empty skin: glass with a pale edge, split open along its back. Thus it looks as nothing that lives. */
function paintSkin(context: CanvasRenderingContext2D): void {
  const shape = () => {
    context.beginPath();
    context.ellipse(0, 6, 3.8, 13, 0, 0, 2 * Math.PI);
    context.moveTo(6, -8);
    context.ellipse(0, -8, 6, 8, 0, 0, 2 * Math.PI);
    for (const side of [-1, 1]) {
      context.moveTo(side * 3, -6);
      context.bezierCurveTo(side * 14, -20, side * 30, -24, side * 34, -15);
      context.bezierCurveTo(side * 35, -5, side * 18, 4, side * 3, -2);
    }
  };
  shape();
  context.fillStyle = "rgba(196, 226, 232, 0.4)";
  context.fill();
  context.strokeStyle = "rgba(34, 60, 74, 0.75)";
  context.lineWidth = 4.6;
  context.stroke();
  context.strokeStyle = "#e9fafc";
  context.lineWidth = 2;
  context.stroke();
  context.beginPath();
  for (const side of [-1, 0, 1]) {
    context.moveTo(0, 18);
    context.quadraticCurveTo(side * 9 + 3, 28, side * 14 - 2, 37);
  }
  // The folds in its wings.
  for (const side of [-1, 1]) {
    context.moveTo(side * 9, -9);
    context.lineTo(side * 17, -13);
    context.lineTo(side * 22, -9);
    context.lineTo(side * 28, -14);
  }
  context.lineWidth = 1.4;
  context.stroke();
  // The split along its back, dark: the mayfly is gone.
  context.beginPath();
  context.moveTo(0, -15);
  context.lineTo(2.4, -8);
  context.lineTo(0.6, -3);
  context.lineTo(2, 5);
  context.lineTo(-1.8, -2);
  context.lineTo(-2.4, -9);
  context.closePath();
  context.fillStyle = "rgba(14, 40, 54, 0.85)";
  context.fill();
}

/** The mark of a fall: a wobbly ring of a brush with three arrows that point to its middle. */
function paintMark(context: CanvasRenderingContext2D): void {
  for (const [color, width] of [
    ["#ff3d78", 8],
    ["#ffe9ef", 3],
  ] as const) {
    context.strokeStyle = color;
    context.lineWidth = width;
    for (let index = 0; index < 3; index++) {
      const start = index * ((2 * Math.PI) / 3) + 0.25;
      context.beginPath();
      context.arc(0, 0, 37 + (index % 2) * 1.5, start, start + 1.6);
      context.stroke();
      const angle = start - 0.25;
      const at = (far: number, aside: number) =>
        [Math.cos(angle + aside) * far, Math.sin(angle + aside) * far] as const;
      context.beginPath();
      context.moveTo(...at(37, 0.2));
      context.lineTo(...at(25, 0));
      context.lineTo(...at(37, -0.2));
      context.stroke();
    }
  }
}

/** A soft, cool light. It is not golden: gold is pollen. */
function paintLight(context: CanvasRenderingContext2D): void {
  const shine = context.createRadialGradient(0, 0, 0, 0, 0, 46);
  shine.addColorStop(0, "rgba(250, 255, 255, 0.95)");
  shine.addColorStop(0.25, "rgba(222, 248, 255, 0.6)");
  shine.addColorStop(0.6, "rgba(170, 226, 246, 0.2)");
  shine.addColorStop(1, "rgba(150, 214, 240, 0)");
  context.fillStyle = shine;
  context.fillRect(-48, -48, 96, 96);
}

export function paintMayflies() {
  return textureOf(
    canvasOf(SIDE * MAYFLY_FRAME_COUNT, SIDE, 1.7, (context) => {
      const pictures = [
        ...[DULL, BRIGHT].flatMap((colors) =>
          WINGS.map((wings) => () => {
            // Smaller and a little higher: the three long threads need their room.
            context.translate(0, -9);
            context.scale(0.88, 0.88);
            paintMayfly(context, wings, colors);
          }),
        ),
        () => {
          paintSkin(context);
        },
        () => {
          paintMark(context);
        },
        () => {
          paintLight(context);
        },
      ];
      pictures.forEach((paint, index) => {
        context.save();
        context.translate(SIDE * (index - (MAYFLY_FRAME_COUNT - 1) / 2), 0);
        paint();
        context.restore();
      });
    }),
  );
}

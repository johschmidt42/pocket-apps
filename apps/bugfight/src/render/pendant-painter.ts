import type { Talisman } from "../content/talismans.ts";
import { canvasOf } from "./canvas-of.ts";
import { fill, stroke, traceOval } from "./paint-canvas.ts";

// The talismans as small pendants on Seven (`pendants-view.ts`). Each one is about a third as wide as his belly (first,
// it was half as wide: too large, the user, 2026-12-22). Thus a picture has only one clear shape, strong colors and a
// thick outline. The box has 40 by 40 units, as the icons of the talismans (`src/ui/talisman-icons.tsx`), with (0, 0) in
// its middle. y goes down. The thread ends at its top.

/** A talisman with a pendant. The acorn cap sits on his head and the maple seed flies around him: both show already. */
export type Pendant = Exclude<Talisman, "acorn" | "maple">;

/** The width and the height of a picture: the box and room for the outline. */
export const PENDANT_BOX = 48;
/** The top of the shapes in the box: here the thread ends. */
export const PENDANT_TOP = 18;

const PIXELS = 2;
const OUTLINE = "#1a0d10";
const EDGE = 6;

type Paint = CanvasRenderingContext2D;
type Trace = (context: Paint) => void;

/** One shape in one color with a thick, dark outline around it. */
function solid(context: Paint, color: string, trace: Trace): void {
  const path = () => {
    trace(context);
  };
  stroke(context, OUTLINE, EDGE, path);
  fill(context, color, path);
}

/** One thick line in one color with a dark outline. */
function rod(context: Paint, color: string, width: number, trace: Trace): void {
  const path = () => {
    trace(context);
  };
  stroke(context, OUTLINE, width + EDGE, path);
  stroke(context, color, width, path);
}

const oval =
  (x: number, y: number, wide: number, high: number, angle = 0): Trace =>
  (context) => {
    traceOval(context, { x, y }, wide, high, angle, 0);
  };

/** A shape with straight sides. */
const corners =
  (...points: readonly (readonly [number, number])[]): Trace =>
  (context) => {
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
  };

/** A light spot: the light comes from the top left. */
function shine(context: Paint, x: number, y: number, size = 3.4): void {
  fill(context, "rgba(255, 255, 255, 0.85)", () => {
    oval(x, y, size, size * 0.65, -0.6)(context);
  });
}

const PAINTERS: Record<Pendant, (context: Paint) => void> = {
  pouch(context) {
    solid(context, "#ffd23a", oval(0, -10, 8, 6));
    solid(context, "#8fb23c", (path) => {
      path.moveTo(-7, -6);
      path.bezierCurveTo(-20, 4, -15, 17, 0, 17);
      path.bezierCurveTo(15, 17, 20, 4, 7, -6);
      path.closePath();
    });
    stroke(context, "#c8323a", 4, () => {
      context.moveTo(-7, -5);
      context.lineTo(7, -5);
    });
    shine(context, -6, 4);
  },
  amber(context) {
    solid(context, "#ffa21f", (path) => {
      path.moveTo(0, -17);
      path.bezierCurveTo(20, 2, 13, 17, 0, 17);
      path.bezierCurveTo(-13, 17, -20, 2, 0, -17);
      path.closePath();
    });
    fill(context, "#5a2a0a", () => {
      oval(2, 5, 4, 5.5, 0.4)(context);
    });
    shine(context, -6, 1, 4);
  },
  wing(context) {
    solid(context, "#9fe8fb", oval(-8, 2, 6, 16, 0.42));
    solid(context, "#9fe8fb", oval(8, 2, 6, 16, -0.42));
    solid(context, "#e0454e", oval(0, -12, 5, 5));
  },
  clover(context) {
    for (const [x, y] of [
      [-8, -8],
      [8, -8],
      [-8, 8],
      [8, 8],
    ] as const) {
      solid(context, "#66c03a", oval(x, y, 8, 8));
    }
    // The leaves join in the middle: the outlines there go away.
    fill(context, "#66c03a", () => {
      oval(0, 0, 8, 8)(context);
    });
    fill(context, "#d3f59a", () => {
      oval(0, 0, 3.4, 3.4)(context);
    });
  },
  jelly(context) {
    solid(context, "#e09222", corners([-12, -4], [-8, 17], [8, 17], [12, -4]));
    solid(context, "#fff2c4", (path) => {
      path.moveTo(-15, -3);
      path.bezierCurveTo(-14, -19, 14, -19, 15, -3);
      path.bezierCurveTo(12, 4, 6, 1, 5, 7);
      path.bezierCurveTo(2, 11, -2, 9, -3, 2);
      path.bezierCurveTo(-7, 3, -12, 4, -15, -3);
      path.closePath();
    });
  },
  horn(context) {
    solid(context, "#6b4358", (path) => {
      path.moveTo(-9, -12);
      path.bezierCurveTo(-10, 2, -4, 8, 12, 17);
      path.bezierCurveTo(9, 6, 7, -2, 9, -12);
      path.closePath();
    });
    solid(context, "#e6ad3a", corners([-11, -17], [11, -17], [11, -10], [-11, -10]));
    stroke(context, "#b795a8", 2.6, () => {
      context.moveTo(-4, -5);
      context.quadraticCurveTo(-2, 3, 3, 7);
    });
  },
  nettle(context) {
    solid(
      context,
      "#58ad3a",
      corners(
        [0, -17],
        [6, -9],
        [13, -8],
        [10, -1],
        [15, 4],
        [8, 8],
        [0, 18],
        [-8, 8],
        [-15, 4],
        [-10, -1],
        [-13, -8],
        [-6, -9],
      ),
    );
    stroke(context, "#d2f58a", 3, () => {
      context.moveTo(0, -11);
      context.lineTo(0, 11);
      context.moveTo(-7, -3);
      context.lineTo(0, 3);
      context.lineTo(7, -3);
    });
  },
  pearl(context) {
    solid(context, "#6b6948", oval(0, -3, 17, 14));
    fill(context, "#dfe4f4", () => {
      oval(0, 0, 13, 9)(context);
    });
    solid(context, "#ffffff", oval(0, 5, 9, 9));
    fill(context, "#d3cbee", () => {
      oval(3, 8, 4, 3.4)(context);
    });
  },
  airbell(context) {
    solid(context, "#8fd6f2", oval(0, 0, 16, 16));
    stroke(context, "rgba(255, 255, 255, 0.8)", 2, () => {
      context.moveTo(-14, -4);
      context.quadraticCurveTo(0, 5, 14, -4);
      context.moveTo(-10, 10);
      context.quadraticCurveTo(0, 15, 10, 10);
    });
    shine(context, -6, -8, 4.4);
  },
  rubber(context) {
    rod(context, "#f0603a", 7, oval(0, 0, 12, 12));
    stroke(context, "#ffc0a6", 2.6, () => {
      context.arc(0, 0, 12, Math.PI * 1.05, Math.PI * 1.45);
    });
  },
  cherries(context) {
    rod(context, "#7ea634", 2.6, (path) => {
      path.moveTo(-9, 6);
      path.quadraticCurveTo(-6, -8, 0, -16);
      path.quadraticCurveTo(5, -6, 9, 6);
    });
    solid(context, "#e0203a", oval(-9, 9, 8, 8));
    solid(context, "#e0203a", oval(9, 9, 8, 8));
    shine(context, -12, 6);
    shine(context, 6, 6);
  },
  thistle(context) {
    solid(
      context,
      "#c55ac5",
      corners([-7, 0], [-14, -14], [-6, -11], [0, -18], [6, -11], [14, -14], [7, 0]),
    );
    solid(context, "#7fb040", oval(0, 7, 12, 10));
    stroke(context, "#d5ec9a", 2.4, () => {
      for (const x of [-6, 0, 6]) {
        context.moveTo(x - 2.5, 5);
        context.lineTo(x, 9);
        context.lineTo(x + 2.5, 5);
      }
    });
  },
  tooth(context) {
    solid(context, "#a8582a", (path) => {
      path.moveTo(-9, -16);
      path.bezierCurveTo(-14, 2, -6, 14, 11, 18);
      path.bezierCurveTo(5, 11, 3, 6, 4, 2);
      path.lineTo(11, 1);
      path.bezierCurveTo(5, -4, 3, -10, 5, -16);
      path.closePath();
    });
    stroke(context, "#e6a27a", 2.8, () => {
      context.moveTo(-5, -11);
      context.quadraticCurveTo(-7, 2, -1, 9);
    });
  },
  scarab(context) {
    solid(context, "#f2b430", oval(0, 0, 15, 18));
    fill(context, "#22b5a8", () => {
      oval(0, 5, 11, 11)(context);
    });
    fill(context, "#15837a", () => {
      oval(0, -6, 8, 4.6)(context);
    });
    stroke(context, "#ffe08a", 2.6, () => {
      context.moveTo(0, -4);
      context.lineTo(0, 15);
    });
    shine(context, -5, 1);
  },
};

/** True for a talisman (or a thing of the workshop) that hangs on Seven as a pendant. */
export function isPendant(item: string): item is Pendant {
  return item in PAINTERS;
}

/** The picture of one talisman as a pendant. */
export function paintPendant(pendant: Pendant): HTMLCanvasElement {
  return canvasOf(PENDANT_BOX, PENDANT_BOX, PIXELS, PAINTERS[pendant]);
}

/** The width and the height of the picture of the thread, and its turns. */
const COIL = { width: 8, height: 20, reach: 2.6, turns: 4 } as const;

/**
 * The thread of a pendant: red and curled as a spring (the user, 2026-12-22), seen from the side. The strands at the
 * back are darker. The view makes it as long as it needs: the turns then open or close.
 */
export function paintThread(): HTMLCanvasElement {
  const { width, height, reach, turns } = COIL;
  return canvasOf(width, height, 8, (context) => {
    const steps = 12;
    /** Half a turn of the spring, from one side to the other. It starts and ends in the middle of its height. */
    const strand = (half: number) => () => {
      for (let step = 0; step <= steps; step++) {
        const turn = (half + step / steps) * Math.PI;
        const x = Math.cos(turn) * reach;
        const y = -height / 2 + 1 + ((half + step / steps) / (turns * 2)) * (height - 2);
        const bow = Math.sin(turn) * 0.9;
        if (step === 0) context.moveTo(x, y + bow);
        else context.lineTo(x, y + bow);
      }
    };
    const halves = Array.from({ length: turns * 2 }, (_, half) => half);
    const back = halves.filter((half) => half % 2 === 1);
    const front = halves.filter((half) => half % 2 === 0);
    for (const half of halves) stroke(context, OUTLINE, 2.5, strand(half));
    for (const half of back) stroke(context, "#a3262f", 1.2, strand(half));
    for (const half of front) stroke(context, "#ff5a62", 1.4, strand(half));
  });
}

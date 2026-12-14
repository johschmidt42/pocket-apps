import type { LampKind } from "../content/lamps.ts";
import { canvasOf } from "./canvas-of.ts";
import { fill, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { FULL } from "./paint-shapes.ts";

/**
 * Paints the lamps of the cellar from above: a bulb in its wire cage, a candle on a tin saucer, the round iron lid of the
 * stove with the fire under it, a square lantern, the lamp of a miner, the lamp of a ship behind its iron cross, and an iron
 * basket with glowing coal. They have the dark outline of the figures, because a stone can hit them.
 */

/** The side of a picture in field units, and its pixels for one unit. */
export const LAMP_PICTURE = 110;
const SCALE = 2.5;
const OUTLINE = "#1a0d10";
/** A picture has its middle at (0, 0): see `canvasOf()`. */
const MIDDLE = { x: 0, y: 0 };

type Context = CanvasRenderingContext2D;

/** A point at this distance and angle from the middle of the picture. */
function around(distance: number, angle: number) {
  return { x: MIDDLE.x + Math.cos(angle) * distance, y: MIDDLE.y + Math.sin(angle) * distance };
}

function disc(context: Context, radius: number, color: string | CanvasGradient, dx = 0, dy = 0) {
  fill(context, color, () => {
    traceOval(context, { x: MIDDLE.x + dx, y: MIDDLE.y + dy }, radius, radius, 0, 0);
  });
}

/** A soft light from the middle color to the edge color. */
function glow(context: Context, radius: number, stops: string[]): CanvasGradient {
  const { x, y } = MIDDLE;
  const gradient = context.createRadialGradient(x - 2, y - 3, 0, x, y, radius);
  stops.forEach((color, index) => {
    gradient.addColorStop(index / (stops.length - 1), color);
  });
  return gradient;
}

/** A bulb on its cord, seen from above: the socket in the middle, the glass around it, and the cage of bent wire. */
function paintBulb(context: Context): void {
  disc(context, 25, OUTLINE);
  disc(context, 23, glow(context, 23, ["#fff6d8", "#ffe7a6", "#f6bd5e"]));
  // The wires of the cage, and its ring.
  const wires = Array.from({ length: 6 }, (_, index) => (index / 6) * FULL + 0.2);
  for (const [color, width] of [
    [OUTLINE, 6],
    ["#8d8a86", 2.6],
  ] as const) {
    stroke(context, color, width, () => {
      for (const angle of wires) traceLine(context, [around(12, angle), around(33, angle)], 0);
    });
    stroke(context, color, width, () => {
      traceOval(context, MIDDLE, 33, 33, 0, 0);
    });
  }
  disc(context, 13.5, OUTLINE);
  disc(context, 11.5, "#5b4a44");
  disc(context, 8, "#8a6d55", -1.5, -1.5);
  disc(context, 3.4, OUTLINE);
  stroke(context, "rgba(255,255,255,0.75)", 2.4, () => {
    context.arc(MIDDLE.x, MIDDLE.y, 18.5, 3.5, 4.5);
  });
}

/** A thick candle on a saucer: the pool of wax with its dark wick, drops of wax on the tin, and the flame. */
function paintCandle(context: Context): void {
  disc(context, 37, OUTLINE);
  disc(context, 35, "#7d7a80");
  disc(context, 30, "#5f5c66");
  stroke(context, "rgba(255,255,255,0.3)", 2.5, () => {
    context.arc(MIDDLE.x, MIDDLE.y, 32.5, 3.4, 4.8);
  });
  for (const [angle, distance, size] of [
    [0.6, 22, 6],
    [2.4, 24, 5],
    [4.6, 21, 7],
  ] as const) {
    const { x, y } = around(distance, angle);
    disc(context, size + 1.6, OUTLINE, x - MIDDLE.x, y - MIDDLE.y);
    disc(context, size, "#efe2c4", x - MIDDLE.x, y - MIDDLE.y);
  }
  disc(context, 21, OUTLINE);
  disc(context, 19, "#f3e8cd");
  disc(context, 14.5, glow(context, 14.5, ["#fff3c4", "#ffd98a", "#eab765"]));
  // The flame leans a little: from above, it is a drop of light.
  const flame = (size: number) => () => {
    context.moveTo(MIDDLE.x + 4 * size, MIDDLE.y - 15 * size);
    context.quadraticCurveTo(MIDDLE.x + 12 * size, MIDDLE.y, MIDDLE.x, MIDDLE.y + 8 * size);
    context.quadraticCurveTo(
      MIDDLE.x - 11 * size,
      MIDDLE.y,
      MIDDLE.x + 4 * size,
      MIDDLE.y - 15 * size,
    );
  };
  fill(context, "#ff9d3c", flame(1));
  fill(context, "#fff4cf", flame(0.58));
}

/** The round lid of the stove in the floor: thick iron with the fire behind its slits. */
function paintStove(context: Context): void {
  disc(context, 41, OUTLINE);
  disc(context, 39, "#4b4648");
  disc(context, 34, "#37333a");
  disc(context, 29, glow(context, 29, ["#ffe09a", "#ff9a3d", "#c9441d"]));
  const bars = [-22, -11, 0, 11, 22];
  for (const [color, width] of [
    [OUTLINE, 7.5],
    ["#564f52", 4],
  ] as const) {
    stroke(context, color, width, () => {
      for (const x of bars) {
        const half = Math.sqrt(31 ** 2 - x ** 2);
        traceLine(
          context,
          [
            { x: MIDDLE.x + x, y: MIDDLE.y - half },
            { x: MIDDLE.x + x, y: MIDDLE.y + half },
          ],
          0,
        );
      }
    });
  }
  for (let index = 0; index < 6; index++) {
    const { x, y } = around(36.5, (index / 6) * FULL + 0.3);
    disc(context, 2.6, OUTLINE, x - MIDDLE.x, y - MIDDLE.y);
    disc(context, 1.4, "#9a9190", x - MIDDLE.x, y - MIDDLE.y);
  }
  stroke(context, "rgba(255,255,255,0.22)", 2.4, () => {
    context.arc(MIDDLE.x, MIDDLE.y, 36.5, 3.5, 4.6);
  });
}

/** A square lantern: its four panes of glass glow around the iron roof with the ring on it. */
function paintLantern(context: Context): void {
  const square = (half: number) => () => {
    context.roundRect(-half, -half, half * 2, half * 2, half * 0.22);
  };
  context.save();
  context.rotate(0.32);
  fill(context, OUTLINE, square(36));
  fill(context, "#54463c", square(33.6));
  fill(context, glow(context, 40, ["#fff0c0", "#ffcf7a", "#f09a3e"]), square(29.5));
  // The iron bars at the corners and in the middle of each pane.
  for (const [color, width] of [
    [OUTLINE, 7],
    ["#6b5a4c", 3.6],
  ] as const) {
    stroke(context, color, width, () => {
      for (const [x, y] of [
        [-31, -31],
        [31, -31],
        [31, 31],
        [-31, 31],
      ] as const) {
        traceLine(context, [MIDDLE, { x, y }], 0);
      }
    });
  }
  // The roof: a low pyramid with a light side and a dark side.
  fill(context, OUTLINE, square(21));
  const faces = [
    ["#8d7862", -19, -19, 19, -19],
    ["#5c4b3e", 19, -19, 19, 19],
    ["#3e322b", 19, 19, -19, 19],
    ["#745f4e", -19, 19, -19, -19],
  ] as const;
  for (const [color, x, y, toX, toY] of faces) {
    fill(context, color, () => {
      traceLine(context, [MIDDLE, { x, y }, { x: toX, y: toY }], 0, true);
    });
  }
  stroke(context, OUTLINE, 6, () => {
    traceOval(context, { x: 0, y: 0 }, 8, 8, 0, 0);
  });
  stroke(context, "#b09a80", 2.6, () => {
    traceOval(context, { x: 0, y: 0 }, 8, 8, 0, 0);
  });
  context.restore();
}

/** The lamp of a miner: a ring of bright glass, the round lid with its holes for the air, and the hook. */
function paintMiner(context: Context): void {
  disc(context, 35, OUTLINE);
  disc(context, 33, "#7c8288");
  disc(context, 29.5, OUTLINE);
  disc(context, 28, glow(context, 30, ["#ffffff", "#f4f6e4", "#cfdcc8"]));
  // Five thin rods hold the lid over the glass.
  for (const [color, width] of [
    [OUTLINE, 5],
    ["#9aa1a6", 2.2],
  ] as const) {
    stroke(context, color, width, () => {
      for (let rod = 0; rod < 5; rod++) {
        const angle = (rod / 5) * FULL + 0.5;
        traceLine(context, [around(15, angle), around(31, angle)], 0);
      }
    });
  }
  disc(context, 19, OUTLINE);
  disc(context, 17, "#6d747b");
  disc(context, 13, "#8c949a", -1.5, -1.5);
  for (let hole = 0; hole < 8; hole++) {
    const { x, y } = around(13.4, (hole / 8) * FULL);
    disc(context, 1.8, OUTLINE, x, y);
  }
  const hook = () => {
    context.arc(0, 0, 6.5, 0.6, 5.2);
  };
  stroke(context, OUTLINE, 6, hook);
  stroke(context, "#c8ced2", 2.4, hook);
  stroke(context, "rgba(255,255,255,0.5)", 2.2, () => {
    context.arc(MIDDLE.x, MIDDLE.y, 31, 3.4, 4.7);
  });
}

/** The lamp of a ship: thick greenish glass in a heavy ring with bolts, and an iron cross over it. */
function paintShip(context: Context): void {
  disc(context, 39, OUTLINE);
  disc(context, 37, "#5d7a6e");
  disc(context, 33, "#476056");
  stroke(context, "rgba(255,255,255,0.32)", 2.6, () => {
    context.arc(MIDDLE.x, MIDDLE.y, 35, 3.4, 4.8);
  });
  for (let bolt = 0; bolt < 4; bolt++) {
    const { x, y } = around(32.5, (bolt / 4) * FULL);
    disc(context, 4.4, OUTLINE, x, y);
    disc(context, 2.9, "#8fa89b", x, y);
  }
  disc(context, 27, OUTLINE);
  disc(context, 25, glow(context, 26, ["#fffbe0", "#eef0b4", "#a9c98a"]));
  stroke(context, "rgba(70,110,80,0.55)", 1.8, () => {
    for (const ring of [12, 18.5]) traceOval(context, MIDDLE, ring, ring, 0, 0);
  });
  for (const [color, width] of [
    [OUTLINE, 8.4],
    ["#6f8d80", 4.6],
    ["#a3bbae", 1.4],
  ] as const) {
    stroke(context, color, width, () => {
      for (const turn of [0.785, 2.356]) {
        traceLine(context, [around(28, turn), around(28, turn + Math.PI)], 0);
      }
    });
  }
  stroke(context, "rgba(255,255,255,0.8)", 2.4, () => {
    context.arc(MIDDLE.x, MIDDLE.y, 21.5, 4.3, 5.1);
  });
}

/** An iron basket with glowing coal: the fire between black pieces, and the bent bars around it. */
function paintBrazier(context: Context): void {
  for (let foot = 0; foot < 3; foot++) {
    const turn = (foot / 3) * FULL + 0.5;
    for (const [color, width] of [
      [OUTLINE, 11],
      ["#4f4a50", 6.5],
    ] as const) {
      stroke(context, color, width, () => {
        traceLine(context, [around(30, turn), around(44, turn)], 0);
      });
    }
  }
  disc(context, 38, OUTLINE);
  disc(context, 36, "#4c4850");
  disc(context, 31, OUTLINE);
  disc(context, 29.5, glow(context, 30, ["#fff0b8", "#ffb04a", "#d9531f"]));
  for (const [angle, far, size] of [
    [0.3, 19, 8],
    [1.5, 21, 7],
    [2.6, 18, 8.5],
    [3.7, 21, 7.5],
    [4.8, 19, 8],
    [5.6, 22, 6],
    [2, 6, 6.5],
    [5.2, 7, 6],
  ] as const) {
    const { x, y } = around(far, angle);
    const corners = [0, 1, 2, 3, 4].map((corner) => ({
      x: x + Math.cos(corner * 1.257 + angle) * size * (corner % 2 === 0 ? 1 : 0.78),
      y: y + Math.sin(corner * 1.257 + angle) * size * (corner % 2 === 0 ? 1 : 0.78),
    }));
    fill(context, "#4a1c14", () => {
      traceLine(context, corners, 0, true);
    });
    stroke(context, "#ff8a3a", 1.6, () => {
      traceLine(context, corners.slice(0, 3), 0);
    });
  }
  for (let bar = 0; bar < 10; bar++) {
    const { x, y } = around(33.5, (bar / 10) * FULL);
    disc(context, 3.6, OUTLINE, x, y);
    disc(context, 2.2, "#8b848c", x, y);
  }
  stroke(context, "rgba(255,255,255,0.28)", 2.4, () => {
    context.arc(MIDDLE.x, MIDDLE.y, 34, 3.5, 4.7);
  });
}

const PAINTERS: Record<LampKind, (context: Context) => void> = {
  bulb: paintBulb,
  candle: paintCandle,
  stove: paintStove,
  lantern: paintLantern,
  miner: paintMiner,
  ship: paintShip,
  brazier: paintBrazier,
  // The big lamp of the Cockroach King has its own picture and its cord (`roachking-hall-view.ts`).
  hall: () => undefined,
};

/** The side of the picture of the halo, in field units. */
export const HALO_PICTURE = 320;

/**
 * The halo of a lamp: a soft ring of light around it, white, for the color of each light. Its middle is nearly empty: the
 * light shines around the lamp and never covers it.
 */
export function paintHalo(): HTMLCanvasElement {
  return canvasOf(HALO_PICTURE, HALO_PICTURE, 0.5, (context) => {
    const half = HALO_PICTURE / 2;
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, half);
    for (const [part, alpha] of [
      [0, 0.1],
      [0.16, 0.16],
      [0.25, 0.8],
      [0.36, 0.5],
      [0.6, 0.15],
      [1, 0],
    ] as const) {
      gradient.addColorStop(part, `rgba(255,255,255,${String(alpha)})`);
    }
    fill(context, gradient, () => {
      traceOval(context, MIDDLE, half, half, 0, 0);
    });
  });
}

export function paintLamp(kind: LampKind): HTMLCanvasElement {
  return canvasOf(LAMP_PICTURE, LAMP_PICTURE, SCALE, PAINTERS[kind]);
}

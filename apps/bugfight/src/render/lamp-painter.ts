import type { LampKind } from "../content/lamps.ts";
import { canvasOf } from "./canvas-of.ts";
import { fill, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { FULL } from "./paint-shapes.ts";

/**
 * Paints the lamps of the cellar from above: a bulb in its wire cage, a candle on a tin saucer, and the round iron lid of
 * the stove with the fire under it. They have the dark outline of the figures, because a stone can hit them.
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

const PAINTERS: Record<LampKind, (context: Context) => void> = {
  bulb: paintBulb,
  candle: paintCandle,
  stove: paintStove,
};

export function paintLamp(kind: LampKind): HTMLCanvasElement {
  return canvasOf(LAMP_PICTURE, LAMP_PICTURE, SCALE, PAINTERS[kind]);
}

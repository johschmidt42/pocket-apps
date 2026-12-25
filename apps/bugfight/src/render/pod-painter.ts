import type { CanvasTexture } from "three";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { fill, stroke } from "./paint-canvas.ts";

/** The pictures of the ripe pods of the touch-me-not (`pods-view.ts`), painted one time. The light comes from the top left. */

const OUTLINE = "#26380c";

/** The side of the picture of a pod in field units, and its pixels per unit. */
export const POD_SIDE = 60;
const SCALE = 4;

/** The outline of the pod: a fat spindle with a pointed tip at the bottom. The middle is (0, 0), and y goes down. */
function tracePod(context: CanvasRenderingContext2D, grow: number): void {
  const x = 10.5 + grow;
  const y = 21 + grow;
  context.moveTo(0, -y + 2);
  context.bezierCurveTo(x * 0.9, -y + 4, x * 1.25, -4, x * 0.86, 7);
  context.bezierCurveTo(x * 0.62, 14, 2.4, 17, 0.6, y + 2);
  context.bezierCurveTo(-2.4, 17, -x * 0.7, 14, -x * 0.92, 6);
  context.bezierCurveTo(-x * 1.25, -5, -x * 0.9, -y + 4, 0, -y + 2);
  context.closePath();
}

/** One ripe pod: green and yellow, fat with its tension, with light ribs, its stalk and the small leaf at it. */
export function paintPod(): CanvasTexture {
  return textureOf(
    canvasOf(POD_SIDE, POD_SIDE, SCALE, (context) => {
      stroke(context, OUTLINE, 5.4, () => {
        context.moveTo(0, -18);
        context.quadraticCurveTo(1.5, -24, 6.5, -27);
      });
      stroke(context, "#8fb04a", 2.4, () => {
        context.moveTo(0, -18);
        context.quadraticCurveTo(1.5, -24, 6.5, -27);
      });
      // The small leaf at the stalk.
      const leaf = () => {
        context.moveTo(1, -20);
        context.bezierCurveTo(-5, -28, -13, -27, -17, -21);
        context.bezierCurveTo(-11, -17, -5, -16, 1, -20);
        context.closePath();
      };
      fill(context, "#5f9638", leaf);
      stroke(context, OUTLINE, 2.2, leaf);
      fill(context, OUTLINE, () => {
        tracePod(context, 2.2);
      });
      const body = context.createRadialGradient(-4, -7, 1, 0, 0, 22);
      body.addColorStop(0, "#f4fbb0");
      body.addColorStop(0.35, "#c4e458");
      body.addColorStop(0.8, "#8dbb33");
      body.addColorStop(1, "#5f8f2a");
      fill(context, body, () => {
        tracePod(context, 0);
      });
      context.save();
      context.beginPath();
      tracePod(context, 0);
      context.clip();
      // The seams where the shells will open, with a light edge.
      for (const bend of [-10, -3.4, 3.8, 10.5]) {
        stroke(context, "rgba(58, 92, 18, 0.75)", 1.6, () => {
          context.moveTo(0, -20);
          context.bezierCurveTo(bend * 1.3, -10, bend * 1.1, 8, 0.6, 22);
        });
        stroke(context, "rgba(250, 255, 210, 0.55)", 0.9, () => {
          context.moveTo(-1.2, -19);
          context.bezierCurveTo(bend * 1.3 - 1.4, -10, bend * 1.1 - 1.4, 8, -0.4, 21);
        });
      }
      // The seeds press from the inside: soft dark dots.
      fill(context, "rgba(96, 66, 20, 0.35)", () => {
        for (const [x, y] of [
          [-6.4, -4],
          [0.4, -8],
          [6.8, -2],
          [-3, 5],
          [4, 7],
        ] as const) {
          context.moveTo(x + 2.2, y);
          context.ellipse(x, y, 2.2, 2.8, 0.3, 0, Math.PI * 2);
        }
      });
      context.restore();
      fill(context, "rgba(255, 255, 255, 0.85)", () => {
        context.ellipse(-5.2, -10, 1.9, 4, 0.5, 0, Math.PI * 2);
      });
    }),
  );
}

/** A shell of a burst pod: it curls up like a spring. The middle of the curl is (0, 0). */
export function paintShell(): CanvasTexture {
  return textureOf(
    canvasOf(32, 32, SCALE, (context) => {
      const curl = () => {
        context.moveTo(-11, 9);
        context.bezierCurveTo(-13, -8, 8, -15, 10, -1);
        context.bezierCurveTo(10.5, 8, -2, 8.5, -1.5, 1.5);
      };
      stroke(context, OUTLINE, 8.6, curl);
      stroke(context, "#8dbb33", 5, curl);
      stroke(context, "#e0f08c", 1.8, curl);
    }),
  );
}

/** A seed of the touch-me-not: a small brown grain with a light spot. */
export function paintSeed(): CanvasTexture {
  return textureOf(
    canvasOf(16, 16, 6, (context) => {
      fill(context, "#2a1608", () => {
        context.ellipse(0, 0, 5.4, 7, 0, 0, Math.PI * 2);
      });
      fill(context, "#a8662a", () => {
        context.ellipse(0, 0, 3.7, 5.3, 0, 0, Math.PI * 2);
      });
      fill(context, "#ffdf9c", () => {
        context.ellipse(-1.2, -2, 1.2, 1.9, 0.3, 0, Math.PI * 2);
      });
    }),
  );
}

/** Hard resin around an enemy: a round piece of clear amber with a dark rim, two shines and some small bubbles. */
export function paintAmber(): CanvasTexture {
  return textureOf(
    canvasOf(120, 120, 2, (context) => {
      const round = (x: number, y: number, radius: number) => () => {
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      };
      const amber = context.createRadialGradient(-12, -14, 6, 0, 0, 52);
      amber.addColorStop(0, "rgba(255, 224, 140, 0.45)");
      amber.addColorStop(0.6, "rgba(242, 165, 42, 0.62)");
      amber.addColorStop(1, "rgba(190, 104, 14, 0.92)");
      fill(context, amber, round(0, 0, 50));
      stroke(context, "rgba(96, 52, 8, 0.95)", 4, round(0, 0, 50));
      stroke(context, "rgba(255, 250, 220, 0.95)", 5, () => {
        context.arc(0, 0, 39, Math.PI * 1.08, Math.PI * 1.42);
      });
      stroke(context, "rgba(255, 236, 170, 0.6)", 3, () => {
        context.arc(0, 0, 41, Math.PI * 0.15, Math.PI * 0.35);
      });
      for (const [x, y, radius] of [
        [18, 20, 3.4],
        [26, 9, 2],
        [-20, 25, 2.6],
      ] as const) {
        fill(context, "rgba(255, 244, 205, 0.7)", round(x, y, radius));
      }
    }),
  );
}

/** A splash of resin: a thick golden spot with an uneven edge and drops around it. The circle of the splash is 50. */
export function paintResin(): CanvasTexture {
  return textureOf(
    canvasOf(120, 120, 2, (context) => {
      const trace = (grow: number) => () => {
        const corners = 22;
        for (let index = 0; index <= corners; index++) {
          const angle = (index / corners) * Math.PI * 2;
          const step = index % corners;
          const reach = 31 + 12 * Math.sin(step * 2.4) * Math.sin(step * 1.3 + 1) + grow;
          const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
          if (index === 0) context.moveTo(x, y);
          else {
            const before = angle - Math.PI / corners;
            context.quadraticCurveTo(Math.cos(before) * reach, Math.sin(before) * reach, x, y);
          }
        }
        for (const [angle, way, size] of DROPS) {
          const [x, y] = [Math.cos(angle) * way, Math.sin(angle) * way];
          context.moveTo(x + size + grow, y);
          context.arc(x, y, size + grow, 0, Math.PI * 2);
        }
      };
      fill(context, "rgba(96, 52, 8, 0.8)", trace(2.6));
      const amber = context.createRadialGradient(-10, -12, 4, 0, 0, 52);
      amber.addColorStop(0, "#ffd978");
      amber.addColorStop(0.5, "#f2a52a");
      amber.addColorStop(1, "#c87a14");
      fill(context, amber, trace(0));
      stroke(context, "rgba(255, 250, 220, 0.85)", 3.4, () => {
        context.moveTo(-20, -8);
        context.quadraticCurveTo(-17, -20, -5, -21);
      });
      fill(context, "rgba(255, 250, 220, 0.8)", () => {
        context.arc(6, -20, 2, 0, Math.PI * 2);
      });
    }),
  );
}

/** The drops around the splash: their angle, their way from the middle and their size. */
const DROPS = [
  [0.4, 50, 4.6],
  [1.5, 47, 3],
  [2.5, 51, 5],
  [3.7, 48, 3.4],
  [4.6, 51, 4.4],
  [5.6, 49, 2.8],
] as const;

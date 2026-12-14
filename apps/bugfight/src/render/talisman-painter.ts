import { CanvasTexture, SRGBColorSpace } from "three";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { context2d, fill, stroke } from "./paint-canvas.ts";

/** The size of the picture of the maple seed in pixels. */
const WIDTH = 160;
const HEIGHT = 80;

/**
 * The maple seed of the talisman, seen from above: a round nut at the left and one long golden wing with veins. The
 * middle of the picture is the middle of its turn.
 */
export function paintMapleSeed(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = context2d(canvas);
  context.lineJoin = "round";
  context.lineCap = "round";
  // The wing: straight and thick at its front edge, round and thin at its back.
  const wing = context.createLinearGradient(40, 20, 130, 66);
  wing.addColorStop(0, "#f7c65a");
  wing.addColorStop(0.6, "#ffe2a0");
  wing.addColorStop(1, "#e0a13c");
  context.beginPath();
  context.moveTo(34, 30);
  context.bezierCurveTo(70, 12, 120, 8, 148, 20);
  context.bezierCurveTo(158, 38, 140, 62, 112, 64);
  context.bezierCurveTo(84, 66, 62, 54, 40, 52);
  context.closePath();
  context.fillStyle = wing;
  context.fill();
  context.strokeStyle = "#4a260c";
  context.lineWidth = 6;
  context.stroke();
  // The veins run from the front edge to the back.
  context.strokeStyle = "rgba(150, 84, 24, 0.75)";
  context.lineWidth = 2.4;
  for (const [fromX, toX, toY] of [
    [56, 84, 54],
    [74, 108, 56],
    [94, 128, 52],
    [114, 142, 42],
  ] as const) {
    context.beginPath();
    context.moveTo(fromX, 24);
    context.quadraticCurveTo(toX - 8, 30, toX, toY);
    context.stroke();
  }
  context.strokeStyle = "#a85f1c";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(36, 30);
  context.bezierCurveTo(70, 15, 116, 11, 144, 22);
  context.stroke();
  // The nut.
  const nut = context.createRadialGradient(22, 32, 3, 28, 40, 20);
  nut.addColorStop(0, "#d9f08a");
  nut.addColorStop(0.5, "#8fb23c");
  nut.addColorStop(1, "#55701d");
  context.beginPath();
  context.ellipse(28, 40, 20, 17, 0.2, 0, Math.PI * 2);
  context.fillStyle = nut;
  context.fill();
  context.strokeStyle = "#2c3a0c";
  context.lineWidth = 6;
  context.stroke();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/**
 * The lotus leaf on the back of Seven, seen from above: round and blue-green, with a wavy edge and light veins that run
 * from its middle. The pearl of water is a picture of its own: it grows and rolls off.
 */
export function paintLotus(): { leaf: CanvasTexture; pearl: CanvasTexture } {
  const leaf = canvasOf(40, 40, 4, (context) => {
    const edge = () => {
      const steps = 72;
      for (let step = 0; step <= steps; step++) {
        const angle = (step / steps) * Math.PI * 2;
        const reach = 16 + 1.3 * Math.sin(angle * 9) + 0.6 * Math.sin(angle * 4 + 1);
        const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
        if (step === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
    };
    const green = context.createRadialGradient(-4, -5, 1, 0, 0, 18);
    green.addColorStop(0, "#8fe0b4");
    green.addColorStop(0.55, "#4cab82");
    green.addColorStop(1, "#2f8263");
    fill(context, green, edge);
    stroke(context, "rgba(206, 250, 220, 0.8)", 1, () => {
      for (let vein = 0; vein < 11; vein++) {
        const angle = (vein / 11) * Math.PI * 2 + 0.2;
        context.moveTo(Math.cos(angle) * 2, Math.sin(angle) * 2);
        context.lineTo(Math.cos(angle) * 13, Math.sin(angle) * 13);
      }
    });
    stroke(context, "#0d3327", 2.6, edge);
  });
  const pearl = canvasOf(20, 20, 6, (context) => {
    const water = context.createRadialGradient(-2.5, -3, 0.5, 0, 0, 8);
    water.addColorStop(0, "#ffffff");
    water.addColorStop(0.45, "#c2f0ff");
    water.addColorStop(1, "#5fbfe8");
    fill(context, water, () => {
      context.arc(0, 0, 7.6, 0, Math.PI * 2);
    });
    stroke(context, "#14506e", 1.6, () => {
      context.arc(0, 0, 7.6, 0, Math.PI * 2);
    });
    fill(context, "#ffffff", () => {
      context.ellipse(-2.6, -3.2, 2.1, 1.5, -0.6, 0, Math.PI * 2);
      context.moveTo(4.2, 3.4);
      context.arc(3.4, 3.4, 0.9, 0, Math.PI * 2);
    });
  });
  return { leaf: textureOf(leaf), pearl: textureOf(pearl) };
}

/** The bubble of the diving bell: a silver bubble of air in a loose net of silk. It is clear: the player sees Seven. */
export function paintAirbell(): CanvasTexture {
  return textureOf(
    canvasOf(132, 132, 2, (context) => {
      const round = () => {
        context.arc(0, 0, 60, 0, Math.PI * 2);
      };
      const film = context.createRadialGradient(0, 0, 18, 0, 0, 60);
      film.addColorStop(0, "rgba(214, 240, 250, 0.04)");
      film.addColorStop(0.72, "rgba(200, 232, 246, 0.11)");
      film.addColorStop(1, "rgba(232, 248, 255, 0.6)");
      fill(context, film, round);
      stroke(context, "rgba(22, 60, 84, 0.65)", 5, round);
      stroke(context, "rgba(244, 252, 255, 0.95)", 2.4, round);
      // The threads of silk around it: wide bows, none the same.
      stroke(context, "rgba(255, 255, 255, 0.5)", 1.2, () => {
        for (const [tilt, flat] of [
          [0.3, 0.34],
          [1.25, 0.22],
          [2.1, 0.42],
          [2.75, 0.16],
        ] as const) {
          context.moveTo(Math.cos(tilt) * 58, Math.sin(tilt) * 58);
          context.ellipse(0, 0, 58, 58 * flat, tilt, 0, Math.PI * 2);
        }
      });
      // The shine at the top left and its small answer at the bottom right.
      stroke(context, "rgba(255, 255, 255, 0.95)", 6.5, () => {
        context.arc(0, 0, 47, Math.PI * 1.1, Math.PI * 1.36);
      });
      stroke(context, "rgba(255, 255, 255, 0.6)", 3.5, () => {
        context.arc(0, 0, 49, Math.PI * 0.16, Math.PI * 0.3);
      });
    }),
  );
}

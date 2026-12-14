import { CanvasTexture, SRGBColorSpace } from "three";
import { context2d } from "./paint-canvas.ts";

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

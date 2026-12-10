import { CanvasTexture } from "three";

/**
 * A soft tongue of flame: round and bright at its foot (the bottom of the picture), thin and fading at its tip (the
 * top). White: give it a color with the material. The fire on a burning enemy and the trail of a chili stone use it.
 */
export function createFlameTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  const light = context.createLinearGradient(0, 128, 0, 0);
  light.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  light.addColorStop(0.45, "rgba(255, 255, 255, 0.7)");
  light.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = light;
  // A blur makes the edge of the tongue soft.
  context.filter = "blur(5px)";
  context.beginPath();
  context.moveTo(32, 6);
  context.bezierCurveTo(44, 40, 58, 70, 54, 96);
  context.bezierCurveTo(50, 118, 14, 118, 10, 96);
  context.bezierCurveTo(6, 70, 20, 40, 32, 6);
  context.fill();
  return new CanvasTexture(canvas);
}

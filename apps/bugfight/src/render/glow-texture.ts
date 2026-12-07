import { CanvasTexture } from "three";

/**
 * A soft round glow: white in the middle, fading smoothly to nothing at the edge. Give it a color with the
 * material. The enemy drops and the halo of the bubble of a drop use it.
 */
export function createGlowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  // Many stops on a soft curve: the light fades evenly, with no bend that shows as a ring.
  for (let stop = 0; stop <= 10; stop++) {
    const part = stop / 10;
    const light = 0.9 * (1 - part) ** 2.2;
    glow.addColorStop(part, `rgba(255, 255, 255, ${light.toFixed(3)})`);
  }
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

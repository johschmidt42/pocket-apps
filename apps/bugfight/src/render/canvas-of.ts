import { CanvasTexture, SRGBColorSpace } from "three";
import { context2d } from "./paint-canvas.ts";

/** A canvas of `width` x `high` field units with (0, 0) in its middle and `scale` pixels per unit, painted one time. */
export function canvasOf(
  width: number,
  height: number,
  scale: number,
  paint: (context: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = context2d(canvas);
  context.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  context.lineJoin = "round";
  context.lineCap = "round";
  paint(context);
  return canvas;
}

/**
 * The shadow of a picture in one color. `small`: the width of a step in between. A small one gives a soft shadow: the
 * browser smooths it when it draws it large again. Thus no blur filter is necessary.
 */
export function shadowOf(
  picture: HTMLCanvasElement,
  color: string,
  small: number,
): HTMLCanvasElement {
  const high = Math.max(Math.round((small * picture.height) / picture.width), 1);
  const step = document.createElement("canvas");
  step.width = small;
  step.height = high;
  const context = context2d(step);
  context.drawImage(picture, 0, 0, small, high);
  context.globalCompositeOperation = "source-in";
  context.fillStyle = color;
  context.fillRect(0, 0, small, high);
  return step;
}

export function textureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

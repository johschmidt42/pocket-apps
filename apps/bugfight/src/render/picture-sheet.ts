import { context2d } from "./paint-canvas.ts";

/** A picture of a sheet: `part` is the part of its square that it fills, with 0, 0 in the middle and -1 to 1 as its edges. */
export type SheetPicture = { part: number; paint: (context: CanvasRenderingContext2D) => void };

/** Paints pictures side by side. `size`: the pixels of one picture. Nothing of a picture goes over into the next one. */
export function paintPictures(pictures: readonly SheetPicture[], size: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size * pictures.length;
  canvas.height = size;
  const context = context2d(canvas);
  pictures.forEach(({ part, paint }, index) => {
    context.save();
    context.setTransform(1, 0, 0, 1, index * size, 0);
    context.beginPath();
    context.rect(0, 0, size, size);
    context.clip();
    context.translate(size / 2, size / 2);
    context.scale((size / 2) * part, (size / 2) * part);
    context.lineJoin = "round";
    context.lineCap = "round";
    paint(context);
    context.restore();
  });
  return canvas;
}

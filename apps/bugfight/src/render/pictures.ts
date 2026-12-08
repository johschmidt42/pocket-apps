import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";
import type { PictureName } from "../models/model.ts";
import { EARTHS, paintClodCanvas } from "./clod-painter.ts";
import { paintPerch } from "./perch-painter.ts";

/** The painter of each picture that a figure can show (`PictureShape` in `models/model.ts`). */
const PAINTERS: Record<PictureName, () => HTMLCanvasElement> = {
  "caterpillar-perch": paintPerch,
  // The big clods of a cave-in: big painted chunks of loam, red clay, dark humus and gray stone, and a rich one with
  // veins of pollen.
  "earth-clod": () => paintClodCanvas(4711, 256, EARTHS.loam),
  "clay-clod": () => paintClodCanvas(5821, 256, EARTHS.clay),
  "humus-clod": () => paintClodCanvas(6131, 256, EARTHS.humus),
  "stone-clod": () => paintClodCanvas(7243, 256, EARTHS.stone),
  "rich-clod": () => paintClodCanvas(8353, 256, EARTHS.rich),
};

/** Each picture is painted one time: all figures share its texture, as they share their shapes. */
const textures = new Map<PictureName, CanvasTexture>();

/** The texture of a picture. The first call paints it. */
export function pictureTexture(name: PictureName): CanvasTexture {
  let texture = textures.get(name);
  if (texture === undefined) {
    texture = new CanvasTexture(PAINTERS[name]());
    texture.colorSpace = SRGBColorSpace;
    // The field shows the picture at about its own size: it needs no smaller copies (mipmaps).
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    textures.set(name, texture);
  }
  return texture;
}

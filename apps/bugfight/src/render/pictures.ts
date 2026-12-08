import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";
import type { PictureName } from "../models/model.ts";
import { paintClodCanvas } from "./clod-painter.ts";
import { paintPerch } from "./perch-painter.ts";

/** The painter of each picture that a figure can show (`PictureShape` in `models/model.ts`). */
const PAINTERS: Record<PictureName, () => HTMLCanvasElement> = {
  "caterpillar-perch": paintPerch,
  // The big clod of a cave-in: a big painted chunk of loam.
  "earth-clod": () => paintClodCanvas(4711, 256),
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

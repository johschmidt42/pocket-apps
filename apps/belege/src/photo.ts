// The photo of a line: smaller than the photo of the camera, so that it loads fast from a cloud.

/** The longest side of a stored photo in pixels: sharp on a phone, about 300 KB as a JPEG. */
export const PHOTO_MAX_SIDE = 1600;

/** The JPEG quality of a stored photo (0 to 1). */
const JPEG_QUALITY = 0.85;

/** Makes a photo smaller for the app folder. Unit tests give a fake: jsdom has no canvas. */
export type ShrinkPhoto = (file: Blob) => Promise<Blob>;

/** The size of a photo with its longest side at most `max`. A small photo keeps its size. */
export function fitSize(
  width: number,
  height: number,
  max: number,
): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Makes a photo smaller: at most 1600 pixels on its longest side, as a JPEG. The browser turns
 * it as the camera says (EXIF orientation). Fails if the browser cannot read the image.
 */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file);
  try {
    const size = fitSize(image.width, image.height, PHOTO_MAX_SIDE);
    const canvas = new OffscreenCanvas(size.width, size.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The browser has no 2D canvas.");
    context.drawImage(image, 0, 0, size.width, size.height);
    return await canvas.convertToBlob({ type: "image/jpeg", quality: JPEG_QUALITY });
  } finally {
    image.close();
  }
}

/** A new file name for the photo of a line. Each photo gets a new name: no old copy shows. */
export function photoName(id: string): string {
  return `foto-${id}.jpg`;
}

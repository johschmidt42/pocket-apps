import { afterEach, describe, expect, it, vi } from "vitest";
import { fitSize, photoName, PHOTO_MAX_SIDE, shrinkPhoto } from "./photo.ts";

describe("photo", () => {
  it("makes the longest side at most the maximum, and keeps a small photo", () => {
    expect(fitSize(4000, 3000, PHOTO_MAX_SIDE)).toEqual({ width: 1600, height: 1200 });
    expect(fitSize(3000, 4000, PHOTO_MAX_SIDE)).toEqual({ width: 1200, height: 1600 });
    expect(fitSize(800, 600, PHOTO_MAX_SIDE)).toEqual({ width: 800, height: 600 });
    expect(fitSize(1000, 333, 500)).toEqual({ width: 500, height: 167 });
  });

  it("names a photo by its ID", () => {
    expect(photoName("1a2b")).toBe("foto-1a2b.jpg");
  });
});

describe("shrinkPhoto", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** jsdom has no canvas and no `createImageBitmap`. */
  function fakeCanvas(context: { drawImage: () => void } | null) {
    const image = { width: 4000, height: 3000, close: vi.fn() };
    const sizes: number[][] = [];
    vi.stubGlobal("createImageBitmap", () => Promise.resolve(image));
    vi.stubGlobal(
      "OffscreenCanvas",
      class {
        constructor(width: number, height: number) {
          sizes.push([width, height]);
        }
        getContext() {
          return context;
        }
        convertToBlob(options: { type: string }) {
          return Promise.resolve(new Blob(["klein"], options));
        }
      },
    );
    return { image, sizes };
  }

  it("makes a smaller JPEG and frees the image", async () => {
    const drawImage = vi.fn();
    const { image, sizes } = fakeCanvas({ drawImage });
    const small = await shrinkPhoto(new Blob(["gross"]));
    expect(small.type).toBe("image/jpeg");
    expect(sizes).toEqual([[1600, 1200]]);
    expect(drawImage).toHaveBeenCalledWith(image, 0, 0, 1600, 1200);
    expect(image.close).toHaveBeenCalled();
  });

  it("fails without a 2D canvas, and frees the image", async () => {
    const { image } = fakeCanvas(null);
    await expect(shrinkPhoto(new Blob(["x"]))).rejects.toThrow("no 2D canvas");
    expect(image.close).toHaveBeenCalled();
  });
});

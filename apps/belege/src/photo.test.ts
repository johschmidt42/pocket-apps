import { describe, expect, it } from "vitest";
import { fitSize, photoName, PHOTO_MAX_SIDE } from "./photo.ts";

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

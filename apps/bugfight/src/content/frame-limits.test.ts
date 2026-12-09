import { expect, it } from "vitest";
import { drawsNow } from "./frame-limits.ts";

/** The pictures in one second on a screen with this rate. */
function picturesPerSecond(hertz: number, limit: "screen" | "60"): number {
  let pictures = 0;
  let last = 0;
  for (let frame = 1; frame <= hertz; frame++) {
    const now = (frame * 1000) / hertz;
    if (drawsNow(now - last, limit)) {
      pictures++;
      last = now;
    }
  }
  return pictures;
}

it("draws a picture in each frame of the screen without a limit", () => {
  expect(picturesPerSecond(120, "screen")).toBe(120);
  expect(picturesPerSecond(144, "screen")).toBe(144);
});

it("draws in each second frame of a screen of 120 Hz with the limit 60, and in each frame of a screen of 60 Hz", () => {
  expect(picturesPerSecond(120, "60")).toBe(60);
  expect(picturesPerSecond(60, "60")).toBe(60);
  // A screen of 144 Hz gets about 60 too: each second or third frame.
  expect(picturesPerSecond(144, "60")).toBeLessThanOrEqual(72);
});

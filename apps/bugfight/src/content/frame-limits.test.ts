import { describe, expect, it } from "vitest";
import { createFramePacer, type FrameLimit } from "./frame-limits.ts";

/** The pictures in four seconds after the first second, as a number per second. `late` moves the time of each frame. */
function picturesPerSecond(
  hertz: number,
  limit: FrameLimit,
  late: (frame: number) => number = () => 0,
): number {
  const draws = createFramePacer();
  let pictures = 0;
  for (let frame = 0; frame < hertz * 5; frame++) {
    const drawn = draws((frame * 1000) / hertz + late(frame), limit);
    if (drawn && frame >= hertz) pictures++;
  }
  return pictures / 4;
}

describe("the limit of the frame rate", () => {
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

  it("leaves out no frame of a screen of 60 Hz when some frames start late", () => {
    // Each fifth frame starts 6 ms late: the next one comes after 10.7 ms.
    expect(picturesPerSecond(60, "60", (frame) => (frame % 5 === 0 ? 6 : 0))).toBe(60);
  });

  it("keeps the limit on a screen of 120 Hz after a long stop", () => {
    const draws = createFramePacer();
    let now = 0;
    for (let frame = 0; frame < 120; frame++) draws((now += 1000 / 120), "60");
    now += 5000;
    expect(draws(now, "60")).toBe(true);
    expect(draws((now += 1000 / 120), "60")).toBe(false);
    expect(draws(now + 1000 / 120, "60")).toBe(true);
  });
});

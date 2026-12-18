import { describe, expect, it } from "vitest";
import {
  createResolution,
  edgeSamples,
  fixedResolution,
  nextResolution,
  RESOLUTION,
  type Resolution,
} from "./resolution.ts";

/** The resolution after `count` frames of `frameMs` milliseconds each. */
function frames(start: Resolution, count: number, frameMs: number): Resolution {
  let resolution = start;
  for (let index = 0; index < count; index++) resolution = nextResolution(resolution, frameMs);
  return resolution;
}

/** The resolution after `count` blocks of frames of `frameMs` milliseconds each. */
function blocks(start: Resolution, count: number, frameMs: number): Resolution {
  return frames(start, count * Math.ceil(RESOLUTION.blockMs / frameMs), frameMs);
}

/** 40 frames per second on a screen of 60 Hz: one frame of the screen with a picture, then one without, and so on. */
function jerky(start: Resolution, count: number): Resolution {
  let resolution = start;
  // About 20 frames make a block of half a second.
  for (let index = 0; index < count * 24; index++) {
    resolution = nextResolution(resolution, index % 2 === 0 ? 16.7 : 33.3);
  }
  return resolution;
}

/** A resolution one step down after slow frames. */
function oneDown(): Resolution {
  return blocks(createResolution(), RESOLUTION.slowBlocks, 30);
}

describe("the resolution of the picture", () => {
  it("stays at the full resolution at 60 frames per second, and also at 55", () => {
    expect(frames(createResolution(), 3000, 16.7).factor).toBe(1);
    expect(frames(createResolution(), 3000, 18).factor).toBe(1);
  });

  it("gets fewer pixels after some slow blocks, step by step, down to the lowest factor", () => {
    const start = createResolution();
    // One slow block less than a step needs changes nothing.
    expect(blocks(start, RESOLUTION.slowBlocks - 1, 30).factor).toBe(1);
    const one = oneDown();
    expect(one.factor).toBe(RESOLUTION.step);
    expect(blocks(one, RESOLUTION.slowBlocks, 30).factor).toBeCloseTo(
      RESOLUTION.step * RESOLUTION.step,
    );
    // Never lower than the lowest factor.
    expect(blocks(start, RESOLUTION.slowBlocks * 20, 30).factor).toBe(RESOLUTION.lowest);
  });

  it("gets fewer pixels when only every second frame of the screen has a picture", () => {
    expect(jerky(createResolution(), RESOLUTION.slowBlocks).factor).toBe(RESOLUTION.step);
  });

  it("gets fewer pixels on a device that draws in software, at a few frames per second", () => {
    expect(blocks(createResolution(), RESOLUTION.slowBlocks, 400).factor).toBe(RESOLUTION.step);
  });

  it("does not count single long frames, as when a new background paints or a tab was hidden", () => {
    let resolution = createResolution();
    for (let index = 0; index < 200; index++) {
      resolution = nextResolution(resolution, 1200);
      resolution = frames(resolution, 5, 16.7);
    }
    expect(resolution.factor).toBe(1);
  });

  it("gets more pixels again after many fast blocks, up to the full resolution", () => {
    const low = blocks(createResolution(), RESOLUTION.slowBlocks * 20, 30);
    expect(blocks(low, RESOLUTION.fastBlocks - 1, 16.7).factor).toBe(RESOLUTION.lowest);
    const up = blocks(low, RESOLUTION.fastBlocks, 16.7);
    expect(up.factor).toBeCloseTo(RESOLUTION.lowest / RESOLUTION.step);
    expect(blocks(low, RESOLUTION.fastBlocks * 20, 16.7).factor).toBe(1);
  });

  it("keeps the resolution between slow and fast", () => {
    const one = oneDown();
    expect(blocks(one, RESOLUTION.fastBlocks * 2, 19).factor).toBe(one.factor);
  });

  it("stays at the lower step when the picture is slow again soon after a step up", () => {
    const up = blocks(oneDown(), RESOLUTION.fastBlocks, 16.7);
    expect(up.factor).toBe(1);
    const back = blocks(up, RESOLUTION.slowBlocks, 30);
    expect(back.factor).toBe(RESOLUTION.step);
    expect(back.upLocked).toBe(true);
    expect(blocks(back, RESOLUTION.fastBlocks * 5, 16.7).factor).toBe(RESOLUTION.step);
    // It can still go down.
    expect(blocks(back, RESOLUTION.slowBlocks, 30).factor).toBeCloseTo(RESOLUTION.step ** 2);
  });

  it("can step up again after a slow scene that comes long after a step up", () => {
    const up = blocks(oneDown(), RESOLUTION.fastBlocks, 16.7);
    const later = blocks(up, RESOLUTION.failedUpBlocks, 16.7);
    const back = blocks(later, RESOLUTION.slowBlocks, 30);
    expect(back.factor).toBe(RESOLUTION.step);
    expect(back.upLocked).toBe(false);
    expect(blocks(back, RESOLUTION.fastBlocks, 16.7).factor).toBe(1);
  });

  it("stays at a fixed factor (?pixels) after slow and fast frames", () => {
    const half = fixedResolution(0.5);
    expect(frames(half, 100, 200).factor).toBe(0.5);
    expect(frames(half, 1000, 5).factor).toBe(0.5);
  });

  it("keeps a fixed factor between a quarter and the full resolution", () => {
    expect(fixedResolution(0.1).factor).toBe(0.25);
    expect(fixedResolution(3).factor).toBe(1);
  });
});

describe("the smoothing of the edges", () => {
  it("smooths the edges only on a screen that is not sharp: there, the steps show", () => {
    expect(edgeSamples(1)).toBe(4);
    expect(edgeSamples(1.5)).toBe(4);
    expect(edgeSamples(2)).toBe(0);
    expect(edgeSamples(3)).toBe(0);
  });
});

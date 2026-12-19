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

const { slowBlocks, fastBlocks, failedUpBlocks, waitDown, waitUp } = RESOLUTION;
/** 50 frames per second: slow, but not very slow. */
const SLOW = 20;
/** 60 frames per second. */
const FAST = 16.7;

/** A resolution one step down after slow frames. The next frames are fast: the step helped. */
function oneDown(): Resolution {
  return blocks(blocks(createResolution(), slowBlocks, SLOW), 1, FAST);
}

/** The resolution of a device that needs `full` milliseconds for a frame with all pixels, and less with fewer pixels. */
function device(full: number, count: number, start = createResolution()): Resolution {
  let resolution = start;
  for (let index = 0; index < count; index++) {
    resolution = blocks(resolution, 1, Math.max(full * resolution.factor ** 2, FAST));
  }
  return resolution;
}

describe("the resolution of the picture", () => {
  it("stays at the full resolution at 60 frames per second, and also at 56", () => {
    expect(frames(createResolution(), 3000, FAST).factor).toBe(1);
    expect(frames(createResolution(), 3000, 1000 / 56).factor).toBe(1);
  });

  it("gets a little fewer pixels after some slow blocks", () => {
    // One slow block less than a step needs changes nothing.
    expect(blocks(createResolution(), slowBlocks - 1, SLOW).factor).toBe(1);
    expect(blocks(createResolution(), slowBlocks, SLOW).factor).toBe(0.9);
  });

  it("takes two steps at once under 40 frames per second", () => {
    expect(blocks(createResolution(), slowBlocks, 30).factor).toBe(0.8);
  });

  it("does not take a long frame at the start of a level for a very slow fight", () => {
    const start = nextResolution(createResolution(), 700);
    expect(blocks(start, slowBlocks - 1, SLOW).factor).toBe(0.9);
  });

  it("finds the sharpest picture that is fast enough for the device", () => {
    // 52 and 35 frames per second with all pixels: two fights of the iPad.
    expect(device(1000 / 52, 20).factor).toBe(0.9);
    expect(device(1000 / 35, 20).factor).toBe(0.7);
  });

  it("goes down to half the pixels in each direction, and not lower", () => {
    expect(device(400, 30).factor).toBe(0.5);
  });

  it("gets fewer pixels when only every second frame of the screen has a picture", () => {
    expect(jerky(createResolution(), slowBlocks).factor).toBe(0.9);
  });

  it("does not count single long frames, as when a new background paints or a tab was hidden", () => {
    let resolution = createResolution();
    for (let index = 0; index < 200; index++) {
      resolution = nextResolution(resolution, 1200);
      resolution = frames(resolution, 5, FAST);
    }
    expect(resolution.factor).toBe(1);
  });

  it("goes back to the sharper picture when fewer pixels do not help", () => {
    // The low power mode of an iPad: 30 pictures per second, with any number of pixels.
    const down = blocks(createResolution(), slowBlocks, 33.3);
    expect(down.factor).toBe(0.8);
    const back = blocks(down, slowBlocks, 33.3);
    expect(back.factor).toBe(1);
    // It waits before it tries again, and longer each time.
    expect(blocks(back, waitDown - 1, 33.3).factor).toBe(1);
    const again = blocks(back, waitDown + slowBlocks, 33.3);
    expect(again.factor).toBe(0.8);
    const backAgain = blocks(again, slowBlocks, 33.3);
    expect(backAgain.factor).toBe(1);
    expect(blocks(backAgain, waitDown + slowBlocks, 33.3).factor).toBe(1);
  });

  it("waits the short time again after a step that helped", () => {
    const failed = blocks(createResolution(), slowBlocks * 2, SLOW);
    expect(failed.failedSteps).toBe(1);
    const helped = device(SLOW, waitDown + slowBlocks + 1, failed);
    expect(helped.factor).toBe(0.9);
    expect(helped.failedSteps).toBe(0);
  });

  it("gets more pixels again after many fast blocks, step by step up to the full resolution", () => {
    const low = blocks(device(400, 30), 1, FAST);
    expect(blocks(low, fastBlocks - 2, FAST).factor).toBe(0.5);
    expect(blocks(low, fastBlocks - 1, FAST).factor).toBe(0.6);
    expect(blocks(low, fastBlocks * 10, FAST).factor).toBe(1);
  });

  it("also gets more pixels again when a long frame comes now and then", () => {
    let resolution = oneDown();
    for (let index = 0; index < 20; index++) {
      resolution = blocks(resolution, 9, FAST);
      resolution = blocks(resolution, 1, SLOW);
    }
    expect(resolution.factor).toBe(1);
  });

  it("stays at the lower step for a time when the picture is slow again soon after a step up", () => {
    const up = blocks(oneDown(), fastBlocks, FAST);
    expect(up.factor).toBe(1);
    const back = blocks(up, slowBlocks, SLOW);
    expect(back.factor).toBe(0.9);
    expect(blocks(back, waitUp - 1, FAST).factor).toBe(0.9);
    expect(blocks(back, waitUp + 1, FAST).factor).toBe(1);
    // It can still go down.
    expect(blocks(blocks(back, 1, FAST), slowBlocks, SLOW).factor).toBe(0.8);
  });

  it("can step up again soon after a slow scene that comes long after a step up", () => {
    const up = blocks(oneDown(), fastBlocks, FAST);
    const later = blocks(up, failedUpBlocks, FAST);
    const back = blocks(later, slowBlocks, SLOW);
    expect(back.factor).toBe(0.9);
    expect(blocks(back, fastBlocks, FAST).factor).toBe(1);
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

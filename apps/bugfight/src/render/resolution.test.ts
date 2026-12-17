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

describe("the resolution of the picture", () => {
  it("stays at the full resolution on a fast computer", () => {
    expect(frames(createResolution(), 1000, 16).factor).toBe(1);
  });

  it("gets fewer pixels after many slow frames, step by step, down to the lowest factor", () => {
    const start = createResolution();
    // One slow frame less than a step needs changes nothing.
    expect(frames(start, RESOLUTION.slowFrames - 1, 200).factor).toBe(1);
    const one = frames(start, RESOLUTION.slowFrames, 200);
    expect(one.factor).toBe(RESOLUTION.step);
    expect(frames(one, RESOLUTION.slowFrames, 200).factor).toBeCloseTo(
      RESOLUTION.step * RESOLUTION.step,
    );
    // Never lower than the lowest factor.
    expect(frames(start, RESOLUTION.slowFrames * 20, 200).factor).toBe(RESOLUTION.lowest);
  });

  it("does not react to single long frames, as when a new background paints", () => {
    let resolution = createResolution();
    for (let index = 0; index < 50; index++) {
      resolution = nextResolution(resolution, 1200);
      resolution = frames(resolution, 5, 16);
    }
    expect(resolution.factor).toBe(1);
  });

  it("gets more pixels again after many fast frames, up to the full resolution", () => {
    const low = frames(createResolution(), RESOLUTION.slowFrames * 20, 200);
    expect(frames(low, RESOLUTION.fastFrames - 1, 10).factor).toBe(RESOLUTION.lowest);
    const up = frames(low, RESOLUTION.fastFrames, 10);
    expect(up.factor).toBeCloseTo(RESOLUTION.lowest / RESOLUTION.step);
    expect(frames(low, RESOLUTION.fastFrames * 20, 10).factor).toBe(1);
  });

  it("keeps the resolution between slow and fast", () => {
    const one = frames(createResolution(), RESOLUTION.slowFrames, 200);
    expect(frames(one, 1000, 35).factor).toBe(one.factor);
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

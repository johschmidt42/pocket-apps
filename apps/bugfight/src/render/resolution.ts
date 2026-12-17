/**
 * The resolution of the picture follows the speed of the computer. A computer without a graphics card draws WebGL in
 * software: there, the number of pixels decides the time of a frame. When many frames one after the other are slow,
 * the picture gets fewer pixels, step by step, down to a lowest factor. When many frames one after the other are fast
 * again, it gets more pixels again, up to the full resolution. The gap between "slow" and "fast" keeps the
 * resolution from jumping up and down: a step down makes a slow frame about 45 % faster, and that is not "fast".
 * A computer with a graphics card stays at the full resolution.
 */
export const RESOLUTION = {
  /** The lowest factor of the pixel ratio: half the pixels in each direction. */
  lowest: 0.5,
  /** A step down multiplies the factor by this number. A step up divides it by this number. */
  step: 0.75,
  /** A frame that takes longer is slow: under 20 frames per second. */
  slowMs: 50,
  /** A frame that takes less time is fast: over 40 frames per second. */
  fastMs: 25,
  /**
   * This many slow frames one after the other make a step down. One long frame (a new background, a tab that was
   * hidden) is not sufficient.
   */
  slowFrames: 10,
  /** This many fast frames one after the other make a step up: about 3 seconds at 60 frames per second. */
  fastFrames: 180,
};

/**
 * The factor of the pixel ratio, and the slow and the fast frames one after the other. A fixed resolution
 * (`fixedResolution`) never changes.
 */
export type Resolution = { factor: number; slowFrames: number; fastFrames: number; fixed: boolean };

export function createResolution(): Resolution {
  return { factor: 1, slowFrames: 0, fastFrames: 0, fixed: false };
}

/** The lowest factor of a fixed resolution: a quarter of the pixels in each direction. */
const LOWEST_FIXED = 0.25;

/**
 * A resolution that stays at `factor`, for the test option `?pixels=0.5`. It shows if the pixels make a frame slow (the
 * graphics chip) or not (the processor). The factor is between 0.25 and 1.
 */
export function fixedResolution(factor: number): Resolution {
  return {
    factor: Math.min(Math.max(factor, LOWEST_FIXED), 1),
    slowFrames: 0,
    fastFrames: 0,
    fixed: true,
  };
}

/** The resolution after one more frame that took `frameMs` milliseconds. */
export function nextResolution(resolution: Resolution, frameMs: number): Resolution {
  if (resolution.fixed) return resolution;
  const slowFrames = frameMs > RESOLUTION.slowMs ? resolution.slowFrames + 1 : 0;
  const fastFrames = frameMs < RESOLUTION.fastMs ? resolution.fastFrames + 1 : 0;
  if (slowFrames >= RESOLUTION.slowFrames && resolution.factor > RESOLUTION.lowest) {
    const factor = Math.max(resolution.factor * RESOLUTION.step, RESOLUTION.lowest);
    return { factor, slowFrames: 0, fastFrames: 0, fixed: false };
  }
  if (fastFrames >= RESOLUTION.fastFrames && resolution.factor < 1) {
    const factor = Math.min(resolution.factor / RESOLUTION.step, 1);
    return { factor, slowFrames: 0, fastFrames: 0, fixed: false };
  }
  return { factor: resolution.factor, slowFrames, fastFrames, fixed: false };
}

/**
 * The samples of the smoothing of the edges (MSAA) for a screen with this pixel ratio. On a sharp screen (a pixel
 * ratio of 2 or more), the pixels are so small that steps at the edges are hard to see, and the smoothing cost the
 * most time of a frame: in full screen on a laptop with a sharp screen (3024 x 1700 pixels), the game ran at 73 frames
 * per second with 4 samples and at 155 without them (measured on 2026-12-09). Thus a sharp screen gets none, and the
 * other screens get 4.
 */
export function edgeSamples(pixelRatio: number): number {
  return pixelRatio >= 2 ? 0 : 4;
}

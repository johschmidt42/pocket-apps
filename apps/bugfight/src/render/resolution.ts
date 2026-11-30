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

/** The factor of the pixel ratio, and the slow and the fast frames one after the other. */
export type Resolution = { factor: number; slowFrames: number; fastFrames: number };

export function createResolution(): Resolution {
  return { factor: 1, slowFrames: 0, fastFrames: 0 };
}

/** The resolution after one more frame that took `frameMs` milliseconds. */
export function nextResolution(resolution: Resolution, frameMs: number): Resolution {
  const slowFrames = frameMs > RESOLUTION.slowMs ? resolution.slowFrames + 1 : 0;
  const fastFrames = frameMs < RESOLUTION.fastMs ? resolution.fastFrames + 1 : 0;
  if (slowFrames >= RESOLUTION.slowFrames && resolution.factor > RESOLUTION.lowest) {
    const factor = Math.max(resolution.factor * RESOLUTION.step, RESOLUTION.lowest);
    return { factor, slowFrames: 0, fastFrames: 0 };
  }
  if (fastFrames >= RESOLUTION.fastFrames && resolution.factor < 1) {
    const factor = Math.min(resolution.factor / RESOLUTION.step, 1);
    return { factor, slowFrames: 0, fastFrames: 0 };
  }
  return { factor: resolution.factor, slowFrames, fastFrames };
}

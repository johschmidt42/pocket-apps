/**
 * The resolution of the picture follows the speed of the device. On a tablet (the iPad, 2026-12-18) and on a computer
 * without a graphics card, the number of pixels decides much of the time of a frame. The game takes the mean time of
 * blocks of frames. When some blocks one after the other are slow (under 50 frames per second), the picture gets fewer
 * pixels, step by step, down to a lowest factor. When many blocks one after the other are fast again, it gets more
 * pixels again, up to the full resolution. If the picture is slow again soon after such a step up, it stays at the
 * lower step: its sharpness must not jump up and down. A device that shows 60 frames per second keeps the full
 * resolution.
 */
export const RESOLUTION = {
  /** The lowest factor of the pixel ratio: half the pixels in each direction. */
  lowest: 0.5,
  /** A step down multiplies the factor by this number. A step up divides it by this number. */
  step: 0.75,
  /** A block ends when its frames took this time: about 30 frames at 60 frames per second. Its mean counts. */
  blockMs: 500,
  /** A block with a longer mean is slow: under 50 frames per second. */
  slowMs: 20,
  /** A block with a shorter mean is fast: about 60 frames per second or more. */
  fastMs: 17.5,
  /** This many slow blocks one after the other make a step down: about 2 seconds. */
  slowBlocks: 3,
  /** This many fast blocks one after the other make a step up: about 20 seconds at 60 frames per second. */
  fastBlocks: 40,
  /** A step down within this many blocks after a step up stops all steps up: about 10 seconds. */
  failedUpBlocks: 20,
  /**
   * A longer frame does not count: a tab that was hidden, a new background that paints. A device that draws in software
   * takes up to about 500 milliseconds for a frame: its frames count.
   */
  longestMs: 1000,
};

/**
 * The factor of the pixel ratio and what the resolution counts: the frames and their time in the open block, the
 * slow and the fast blocks one after the other, and the blocks since the last step up (null if there was none). After
 * a failed step up (`upLocked`), the factor only goes down. A fixed resolution (`fixedResolution`) never changes.
 */
export type Resolution = {
  factor: number;
  frames: number;
  frameMs: number;
  slowBlocks: number;
  fastBlocks: number;
  sinceUp: number | null;
  upLocked: boolean;
  fixed: boolean;
};

export function createResolution(): Resolution {
  return {
    factor: 1,
    frames: 0,
    frameMs: 0,
    slowBlocks: 0,
    fastBlocks: 0,
    sinceUp: null,
    upLocked: false,
    fixed: false,
  };
}

/** The lowest factor of a fixed resolution: a quarter of the pixels in each direction. */
const LOWEST_FIXED = 0.25;

/**
 * A resolution that stays at `factor`, for the test option `?pixels=0.5`. It shows if the pixels make a frame slow (the
 * graphics chip) or not (the processor). The factor is between 0.25 and 1.
 */
export function fixedResolution(factor: number): Resolution {
  return {
    ...createResolution(),
    factor: Math.min(Math.max(factor, LOWEST_FIXED), 1),
    fixed: true,
  };
}

/** The resolution after one more frame that took `frameMs` milliseconds. */
export function nextResolution(resolution: Resolution, frameMs: number): Resolution {
  if (resolution.fixed || frameMs > RESOLUTION.longestMs) return resolution;
  const frames = resolution.frames + 1;
  const sum = resolution.frameMs + frameMs;
  if (sum < RESOLUTION.blockMs) return { ...resolution, frames, frameMs: sum };
  // A block is full: its mean decides.
  const mean = sum / frames;
  const slowBlocks = mean > RESOLUTION.slowMs ? resolution.slowBlocks + 1 : 0;
  const fastBlocks = mean < RESOLUTION.fastMs ? resolution.fastBlocks + 1 : 0;
  const sinceUp = resolution.sinceUp === null ? null : resolution.sinceUp + 1;
  const counted = { ...resolution, frames: 0, frameMs: 0, slowBlocks, fastBlocks, sinceUp };
  if (slowBlocks >= RESOLUTION.slowBlocks && resolution.factor > RESOLUTION.lowest) {
    return {
      ...counted,
      factor: Math.max(resolution.factor * RESOLUTION.step, RESOLUTION.lowest),
      slowBlocks: 0,
      fastBlocks: 0,
      sinceUp: null,
      upLocked: resolution.upLocked || (sinceUp !== null && sinceUp <= RESOLUTION.failedUpBlocks),
    };
  }
  if (fastBlocks >= RESOLUTION.fastBlocks && resolution.factor < 1 && !resolution.upLocked) {
    return {
      ...counted,
      factor: Math.min(resolution.factor / RESOLUTION.step, 1),
      slowBlocks: 0,
      fastBlocks: 0,
      sinceUp: 0,
    };
  }
  return counted;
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

/**
 * The resolution of the picture follows the speed of the device. On a tablet (the iPad, 2026-12-19) and on a computer
 * without a graphics card, the number of pixels decides much of the time of a frame. The game takes the mean time of
 * blocks of frames. When some blocks one after the other are slow (under 55 frames per second), the picture gets fewer
 * pixels, in small steps: at 90 % of the pixels in each direction, nobody sees a difference. When the picture is fast for
 * a long time, it gets more pixels again, up to the full resolution.
 *
 * Fewer pixels do not always help: the processor can be the limit, or the screen shows only 30 or 50 pictures per second
 * (the low power mode of an iPad). Then a step down changes nothing, and the picture goes back to its old sharpness.
 */
export const RESOLUTION = {
  /** The factors of the pixel ratio, from the full resolution to half the pixels in each direction. */
  factors: [1, 0.9, 0.8, 0.7, 0.6, 0.5],
  /** A block ends when its frames took this time: about 30 frames at 60 frames per second. Its mean counts. */
  blockMs: 500,
  /**
   * A block with a longer mean is slow: under 55 frames per second. Some fights stay at 56 on the iPad with fewer pixels
   * too (2026-12-19), thus the border is below that.
   */
  slowMs: 18.2,
  /** Slow blocks with a longer mean make a step of two factors: under 40 frames per second. */
  verySlowMs: 25,
  /** This many slow blocks one after the other make a step down: about 2 seconds. */
  slowBlocks: 3,
  /** This many fast blocks make a step up: about 20 seconds. */
  fastBlocks: 40,
  /** One slow block takes away this many fast blocks: a single long frame does not start the count again. */
  slowBlockCosts: 4,
  /** A step down helps if the frames then take at most this part of their time before. */
  helps: 0.98,
  /**
   * After a step down that did not help, no step down comes for so many blocks: about 10 seconds. The wait doubles with
   * each step that does not help.
   */
  waitDown: 20,
  /** The most times that the wait doubles: about 5 minutes. */
  mostDoubled: 5,
  /** A step down within this many blocks after a step up means that the step up failed: about 10 seconds. */
  failedUpBlocks: 20,
  /** After a failed step up, no step up comes for so many blocks: about 2 minutes. Then the fight is mostly over. */
  waitUp: 240,
  /**
   * A longer frame does not count: a tab that was hidden, a new background that paints. A device that draws in software
   * takes up to about 500 milliseconds for a frame: its frames count.
   */
  longestMs: 1000,
};

/** The factor of the pixel ratio and what the resolution counts. A fixed resolution (`fixedResolution`) never changes. */
export type Resolution = {
  factor: number;
  fixed: boolean;
  /** The frames and their time in the open block. */
  frames: number;
  frameMs: number;
  /** The slow blocks one after the other, and the mean of the fastest one: a single long frame does not change it. */
  slowBlocks: number;
  slowMs: number;
  fastBlocks: number;
  /** The last step down, until a fast block shows that it helped: the factor and the time of a frame before it. */
  stepDown: { factor: number; ms: number } | null;
  /** The steps down one after the other that did not help. */
  failedSteps: number;
  /** The blocks until the next step down and the next step up can come. */
  waitDown: number;
  waitUp: number;
  /** The blocks since the last step up. Null without one, and after a step down. */
  sinceUp: number | null;
};

export function createResolution(): Resolution {
  return {
    factor: 1,
    fixed: false,
    frames: 0,
    frameMs: 0,
    slowBlocks: 0,
    slowMs: Infinity,
    fastBlocks: 0,
    stepDown: null,
    failedSteps: 0,
    waitDown: 0,
    waitUp: 0,
    sinceUp: null,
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

/** The factor that is so many steps below (or above, with a number under 0), at most up to the end of the list. */
function factorAt(factor: number, steps: number): number {
  const { factors } = RESOLUTION;
  const index = Math.min(Math.max(factors.indexOf(factor) + steps, 0), factors.length - 1);
  return factors[index] ?? factor;
}

/** The resolution after one more frame that took `frameMs` milliseconds. */
export function nextResolution(resolution: Resolution, frameMs: number): Resolution {
  if (resolution.fixed || frameMs > RESOLUTION.longestMs) return resolution;
  const frames = resolution.frames + 1;
  const sum = resolution.frameMs + frameMs;
  if (sum < RESOLUTION.blockMs) return { ...resolution, frames, frameMs: sum };
  // A block is full: its mean decides.
  const mean = sum / frames;
  const counted = {
    ...resolution,
    frames: 0,
    frameMs: 0,
    waitDown: Math.max(resolution.waitDown - 1, 0),
    waitUp: Math.max(resolution.waitUp - 1, 0),
    sinceUp: resolution.sinceUp === null ? null : resolution.sinceUp + 1,
  };
  return mean > RESOLUTION.slowMs ? afterSlowBlock(counted, mean) : afterFastBlock(counted);
}

function afterSlowBlock(resolution: Resolution, mean: number): Resolution {
  const slowBlocks = resolution.slowBlocks + 1;
  const ms = Math.min(resolution.slowMs, mean);
  const fastBlocks = Math.max(resolution.fastBlocks - RESOLUTION.slowBlockCosts, 0);
  if (slowBlocks < RESOLUTION.slowBlocks) {
    return { ...resolution, slowBlocks, slowMs: ms, fastBlocks };
  }
  const { factor, stepDown, failedSteps, sinceUp } = resolution;
  const decided = { ...resolution, slowBlocks: 0, slowMs: Infinity, fastBlocks: 0, stepDown: null };
  if (stepDown !== null && ms > stepDown.ms * RESOLUTION.helps) {
    // Fewer pixels did not help: back to the sharper picture.
    return {
      ...decided,
      factor: stepDown.factor,
      failedSteps: failedSteps + 1,
      waitDown: RESOLUTION.waitDown * 2 ** Math.min(failedSteps, RESOLUTION.mostDoubled),
    };
  }
  const helped = { ...decided, failedSteps: stepDown === null ? failedSteps : 0 };
  const next = factorAt(factor, ms > RESOLUTION.verySlowMs ? 2 : 1);
  if (resolution.waitDown > 0 || next === factor) return helped;
  const upFailed = sinceUp !== null && sinceUp <= RESOLUTION.failedUpBlocks;
  return {
    ...helped,
    factor: next,
    stepDown: { factor, ms },
    waitUp: upFailed ? RESOLUTION.waitUp : resolution.waitUp,
    sinceUp: null,
  };
}

function afterFastBlock(resolution: Resolution): Resolution {
  const fastBlocks = Math.min(resolution.fastBlocks + 1, RESOLUTION.fastBlocks);
  const helped = {
    ...resolution,
    slowBlocks: 0,
    slowMs: Infinity,
    fastBlocks,
    stepDown: null,
    failedSteps: resolution.stepDown === null ? resolution.failedSteps : 0,
  };
  if (
    fastBlocks < RESOLUTION.fastBlocks ||
    resolution.waitUp > 0 ||
    resolution.factor === factorAt(resolution.factor, -1)
  ) {
    return helped;
  }
  return { ...helped, factor: factorAt(resolution.factor, -1), fastBlocks: 0, sinceUp: 0 };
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

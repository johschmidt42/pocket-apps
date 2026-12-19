/**
 * The limit of the frame rate, a setting (the user's wish, 2026-12-09). "60" (the default, the user's choice): at most
 * 60 pictures per second, which saves the battery of a laptop. "screen": a picture for each frame of the screen (120
 * on a screen of 120 Hz). A browser
 * shows a picture only with a frame of the screen: thus only a part of the rate of the screen is smooth (60 on 120 Hz).
 * A limit such as 90 on a screen of 120 Hz shows the pictures after one frame and after two frames in turn: it jerks.
 */
export const FRAME_LIMITS = ["60", "screen"] as const;
export type FrameLimit = (typeof FRAME_LIMITS)[number];

/** The shortest time between two pictures in milliseconds, or null for no limit. */
const GAPS: Record<FrameLimit, number | null> = { screen: null, "60": 1000 / 60 };

/**
 * A frame of the screen comes a little early or late. A picture comes when this part of the gap is over. On a screen
 * of 120 Hz, each second frame gets a picture (16.7 ms after the last one). On a screen of 60 Hz, each frame gets one.
 * A screen of up to 75 Hz gets a picture in each frame: it has no rate between 60 and its own that is smooth.
 */
const TOLERANCE = 0.8;

/** A longer time between two frames does not count in full: a tab that was hidden, a new background that paints. */
const LONGEST_FRAME = 50;
/** How much one frame changes the mean time between two frames: the mean follows the last 20 to 40 frames. */
const MEAN_SHARE = 0.05;

/** Decides for each frame of the screen if the game draws a picture. `now` is the time of the frame in milliseconds. */
export type FramePacer = (now: number, limit: FrameLimit) => boolean;

/**
 * The time since the last picture alone is not enough: Safari gives the time at which the frame starts to work, not
 * the time of the screen. When one frame starts 4 ms late, the next one comes after 12.7 ms. Until 87.4, the game left
 * that frame out, and a device that can show 60 pictures per second showed 50 to 60 (the iPad of the user, 2026-12-19).
 * Thus the pacer also looks at the mean time between the frames of the screen: a screen that is not faster than the
 * limit gets a picture in each frame, early or late.
 */
export function createFramePacer(): FramePacer {
  /** The time of the last frame of the screen, and of the last picture. Null before the first one. */
  let lastFrame: number | null = null;
  let lastPicture: number | null = null;
  /** The mean time between two frames of the screen. 0 at the start: then only the time since the last picture counts. */
  let mean = 0;
  return (now, limit) => {
    if (lastFrame !== null) {
      const time = Math.min(Math.max(now - lastFrame, 0), LONGEST_FRAME);
      mean = mean === 0 ? time : mean + (time - mean) * MEAN_SHARE;
    }
    lastFrame = now;
    const gap = GAPS[limit];
    const shortest = gap === null ? 0 : gap * TOLERANCE;
    if (lastPicture !== null && now - lastPicture < shortest && mean < shortest) return false;
    lastPicture = now;
    return true;
  };
}

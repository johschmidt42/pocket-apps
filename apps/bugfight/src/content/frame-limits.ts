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

/** True if the game draws a picture in this frame: `since` is the time since the last picture, in milliseconds. */
export function drawsNow(since: number, limit: FrameLimit): boolean {
  const gap = GAPS[limit];
  return gap === null || since >= gap * TOLERANCE;
}

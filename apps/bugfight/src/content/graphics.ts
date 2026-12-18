import { z } from "zod";

/**
 * The settings of the picture (the user's wish, 2026-12-18: the test options of the address also in the settings).
 * - "resolution": "auto" lowers the pixels when the frames are slow and raises them again (`render/resolution.ts`).
 *   "full" always draws all pixels: the picture is always sharp. "half" draws half the pixels in each direction: a
 *   slow device gets more frames.
 * - "glow": the glow effect of the bright things (the bloom). Off, the graphics chip has less work.
 * - "showFps": the counter of the pictures per second at the top right of the field, with the time of the JavaScript of
 *   a picture and the part of the pixels that the picture draws.
 */
export const RESOLUTIONS = ["auto", "full", "half"] as const;
export type ResolutionChoice = (typeof RESOLUTIONS)[number];

export const graphicsSchema = z.object({
  resolution: z.enum(RESOLUTIONS),
  glow: z.boolean(),
  showFps: z.boolean(),
});
export type GraphicsSettings = z.infer<typeof graphicsSchema>;

export const DEFAULT_GRAPHICS: GraphicsSettings = {
  resolution: "auto",
  glow: true,
  showFps: false,
};

/** The fixed factor of the pixels of a choice, or null: the factor follows the speed of the device. */
export function pixelsOf(resolution: ResolutionChoice): number | null {
  switch (resolution) {
    case "auto":
      return null;
    case "full":
      return 1;
    case "half":
      return 0.5;
  }
}

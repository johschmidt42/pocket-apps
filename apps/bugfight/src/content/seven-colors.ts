/**
 * The colors of Seven. The player chooses them in the settings (the user's wish, after a photo of native and Asian
 * ladybugs): a red, yellow or orange back with black spots, or a black back with red, yellow or orange spots. The
 * head, the body and the legs stay black.
 */
export const SEVEN_COLORS = [
  "red",
  "yellow",
  "orange",
  "black-red",
  "black-yellow",
  "black-orange",
] as const;
export type SevenColor = (typeof SEVEN_COLORS)[number];

/** The colors of the back of Seven: the wing covers and the spots. */
export type ShellColors = { shell: string; spots: string };

const BLACK = "#1b1b22";
const RED = "#e0241b";
const YELLOW = "#f2b81c";
const ORANGE = "#f2761c";

export const SHELL_COLORS: Record<SevenColor, ShellColors> = {
  red: { shell: RED, spots: BLACK },
  yellow: { shell: YELLOW, spots: BLACK },
  orange: { shell: ORANGE, spots: BLACK },
  "black-red": { shell: BLACK, spots: RED },
  "black-yellow": { shell: BLACK, spots: YELLOW },
  "black-orange": { shell: BLACK, spots: ORANGE },
};

/** The mechanic paints Seven in another color for this many pollen (the user's wish, 2026-12-13). */
export const PAINT_PRICE = 10;

/** Seven starts red, as before the choice. */
export const DEFAULT_SEVEN_COLOR: SevenColor = "red";

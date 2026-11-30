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

/** The colors of the back of Seven: the wing covers, the spots, and a lost spot on the badge of the cockpit. */
export type ShellColors = { shell: string; spots: string; lost: string };

const BLACK = "#1b1b22";
const RED = "#e0241b";
const YELLOW = "#f2b81c";
const ORANGE = "#f2761c";

export const SHELL_COLORS: Record<SevenColor, ShellColors> = {
  red: { shell: RED, spots: BLACK, lost: "#b31f18" },
  yellow: { shell: YELLOW, spots: BLACK, lost: "#c4911a" },
  orange: { shell: ORANGE, spots: BLACK, lost: "#c25a14" },
  "black-red": { shell: BLACK, spots: RED, lost: "#3a3a44" },
  "black-yellow": { shell: BLACK, spots: YELLOW, lost: "#3a3a44" },
  "black-orange": { shell: BLACK, spots: ORANGE, lost: "#3a3a44" },
};

/** Seven starts red, as before the choice. */
export const DEFAULT_SEVEN_COLOR: SevenColor = "red";

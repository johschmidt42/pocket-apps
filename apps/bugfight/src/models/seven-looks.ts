import type { SevenColor } from "../content/seven-colors.ts";
import type { SevenLook } from "../content/seven-looks.ts";
import type { Figure } from "./model.ts";
import { SEVEN_FIGURES } from "./seven.ts";
import { CLASSIC_SEVEN_FIGURES } from "./seven-classic.ts";

const FIGURES: Record<SevenLook, Record<SevenColor, Figure>> = {
  new: SEVEN_FIGURES,
  classic: CLASSIC_SEVEN_FIGURES,
};

/**
 * Seven in a look and a color. Both looks have the same parts that the game and the views use by name (the weapons,
 * the tops of the barrel and the acorn cap) and the same motions: a new thing on Seven goes on both, at the same names
 * (`seven-looks.test.ts` checks it). Each look loses its own spots in its own pose.
 */
export function sevenFigure(look: SevenLook, color: SevenColor): Figure {
  return FIGURES[look][color];
}

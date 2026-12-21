import { Fragment } from "react";

/** A percentage in a text of the game: "15 %", "+25 %", "−20 %" or "2,5 %". */
const PERCENT = /([+\-−]?\d+(?:[.,]\d+)?\s?%)/;

/**
 * The color of the percentages: orange on the dark wood, a deep orange on the light paper of a bubble. In a line with a
 * color of its own (the next step, in green), only bold: the line keeps its color.
 */
const TONES = {
  dark: "font-bold text-[#ffb02e]",
  light: "font-bold text-[#c2410c]",
  line: "font-bold",
} as const;

/** The parts of a text: each one with its place in the text (a stable key) and true for a percentage. */
function partsOf(text: string): { at: number; part: string; percent: boolean }[] {
  const parts = text.split(PERCENT);
  return parts.map((part, index) => ({
    at: parts.slice(0, index).join("").length,
    part,
    percent: index % 2 === 1,
  }));
}

/**
 * A text of the game with its percentages in their own color (the user, 2026-12-21: "the percentages should always be
 * highlighted in a different color"). The descriptions and the values of the steps of the talismans, the special
 * weapons and the upgrades use it.
 */
export function PercentText({ text, tone = "dark" }: { text: string; tone?: keyof typeof TONES }) {
  return (
    <>
      {partsOf(text).map(({ at, part, percent }) =>
        percent ? (
          <span key={at} className={TONES[tone]}>
            {part}
          </span>
        ) : (
          <Fragment key={at}>{part}</Fragment>
        ),
      )}
    </>
  );
}

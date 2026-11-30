import type { ReactNode } from "react";
import { SHELL_COLORS, type SevenColor } from "../content/seven-colors.ts";

/** The places of the spots on the small back of an icon, in a box of 40 by 40 units. */
const SPOTS: [number, number][] = [
  [14, 17],
  [26, 17],
  [12, 27],
  [28, 27],
  [20, 33],
];

/** A small ladybug from above in one color of Seven: the back with its spots, and the head. */
function ladybugIn(color: SevenColor): ReactNode {
  const colors = SHELL_COLORS[color];
  return (
    <>
      <circle cx="20" cy="9" r="6.5" fill="#1b1b22" stroke="#f4f1e8" strokeWidth="1.2" />
      <ellipse
        cx="20"
        cy="23"
        rx="14"
        ry="14"
        fill={colors.shell}
        stroke="#f4f1e8"
        strokeWidth="1.2"
      />
      <line x1="20" y1="9.5" x2="20" y2="37" stroke="#1a0d10" strokeWidth="1.2" />
      {SPOTS.map(([x, y]) => (
        <circle key={`${String(x)} ${String(y)}`} cx={x} cy={y} r="2.9" fill={colors.spots} />
      ))}
    </>
  );
}

/** The icon of each color of Seven for the choice in the settings. */
export const SEVEN_COLOR_ICONS: Record<SevenColor, ReactNode> = {
  red: ladybugIn("red"),
  yellow: ladybugIn("yellow"),
  orange: ladybugIn("orange"),
  "black-red": ladybugIn("black-red"),
  "black-yellow": ladybugIn("black-yellow"),
  "black-orange": ladybugIn("black-orange"),
};

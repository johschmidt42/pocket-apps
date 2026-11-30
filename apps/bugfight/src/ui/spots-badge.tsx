import { cn } from "@pocket-apps/ui/lib/utils";
import { SHELL_COLORS, type SevenColor } from "../content/seven-colors.ts";
import { PLAYER } from "../content/tuning.ts";
import { useTexts } from "./texts.ts";

/**
 * The places of the 7 spots on the small ladybug, in the order in which Seven loses them:
 * from the back to the front, and the spot in the middle last. It is the order of the figure in the game.
 */
const SPOTS: [number, number][] = [
  [61, 85],
  [39, 85],
  [73, 66],
  [27, 66],
  [70, 45],
  [30, 45],
  [50, 37],
];
/** With this number of spots or fewer, the badge warns the player. */
const FEW_SPOTS = 2;

/**
 * The lives of Seven as a small picture of himself, seen from above: a ladybug with pilot goggles.
 * Each spot on his back is one life. A lost spot is only a pale mark. The back has the color that the player chose.
 */
export function SpotsBadge({ spots, color }: { spots: number; color: SevenColor }) {
  const texts = useTexts();
  const colors = SHELL_COLORS[color];
  const lost = PLAYER.spots - spots;
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={texts.lives(spots, PLAYER.spots)}
      // The badge pulses when Seven has few lives left.
      className={cn("size-[5.4cqw] shrink-0", spots <= FEW_SPOTS && "animate-pulse")}
    >
      {/* The head with the goggles. The back covers its lower half. */}
      <circle cx="50" cy="22" r="20" fill="#1b1b22" stroke="#1a0d10" strokeWidth="4" />
      <circle cx="41" cy="13" r="6.5" fill="#9fe3ff" stroke="#d39a2f" strokeWidth="3" />
      <circle cx="59" cy="13" r="6.5" fill="#9fe3ff" stroke="#d39a2f" strokeWidth="3" />
      {/* The back with the line between the two wing covers. */}
      <ellipse
        cx="50"
        cy="60"
        rx="38"
        ry="37"
        fill={colors.shell}
        stroke="#1a0d10"
        strokeWidth="5"
      />
      <line x1="50" y1="25" x2="50" y2="96" stroke="#1a0d10" strokeWidth="3" />
      {SPOTS.map(([x, y], index) => (
        <circle
          key={`${String(x)} ${String(y)}`}
          cx={x}
          cy={y}
          r="7.5"
          fill={index >= lost ? colors.spots : colors.lost}
        />
      ))}
    </svg>
  );
}

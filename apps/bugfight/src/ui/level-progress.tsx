import type { SevenColor } from "../content/seven-colors.ts";
import { SEVEN_COLOR_ICONS } from "./seven-color-icons.tsx";
import { useTexts } from "./texts.ts";

/** The width of the track of the bar, in the units of its picture. */
const TRACK = 360;
/** The left end of the track. */
const START = 14;

/**
 * The way to the goal of a level of the campaign, at the top of the field (the user's wish: the waves are only inside
 * the game). A golden track fills from the left; a small Seven flies along it to a flower at its end, the goal.
 */
export function LevelProgress({ progress, color }: { progress: number; color: SevenColor }) {
  const texts = useTexts();
  const percent = Math.round(progress * 100);
  const end = START + TRACK * progress;
  return (
    <svg
      viewBox="0 0 420 44"
      role="progressbar"
      aria-label={texts.levelProgress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="pointer-events-none absolute top-[2%] left-1/2 h-[3.4cqw] w-[34%] -translate-x-1/2 drop-shadow-[0_0.15cqw_0.3cqw_rgb(0_0_0/0.6)]"
    >
      <rect
        x={START - 4}
        y="15"
        width={TRACK + 8}
        height="14"
        rx="7"
        fill="#10171a"
        stroke="#ff9a1f"
        strokeWidth="2"
      />
      <rect
        x={START}
        y="19"
        width={TRACK * progress}
        height="6"
        rx="3"
        fill="#ffcf3a"
        className="transition-[width] duration-300"
      />
      {/* The goal: a flower at the end of the way. */}
      <g transform={`translate(${String(START + TRACK + 22)} 22)`}>
        {[0, 72, 144, 216, 288].map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-9"
            rx="6"
            ry="9"
            fill="#fff6e8"
            stroke="#1a0d10"
            strokeWidth="1.5"
            transform={`rotate(${String(angle)})`}
          />
        ))}
        <circle r="6" fill="#ffcf3a" stroke="#1a0d10" strokeWidth="1.5" />
      </g>
      {/* The small Seven flies along the way. */}
      <svg
        x={end - 16}
        y="4"
        width="32"
        height="32"
        viewBox="0 0 40 40"
        className="transition-[x] duration-300"
      >
        <g transform="rotate(90 20 20)">{SEVEN_COLOR_ICONS[color]}</g>
      </svg>
    </svg>
  );
}

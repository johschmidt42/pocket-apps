import { useEffect, useRef } from "react";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { SevenColor } from "../content/seven-colors.ts";
import { SEVEN_COLOR_ICONS } from "./seven-color-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The width of the track of the bar, in the units of its picture. */
const TRACK = 360;
/** The left end of the track. */
const START = 14;

/** The sparks at the goal: each flies to its own side (full class names, in the units of the picture). */
const SPARKS = [
  "slide-out-to-top-[30px]",
  "slide-out-to-bottom-[30px]",
  "slide-out-to-left-[30px]",
  "slide-out-to-right-[30px]",
  "slide-out-to-top-[22px] slide-out-to-left-[22px]",
  "slide-out-to-top-[22px] slide-out-to-right-[22px]",
  "slide-out-to-bottom-[22px] slide-out-to-left-[22px]",
  "slide-out-to-bottom-[22px] slide-out-to-right-[22px]",
];

/**
 * The way to the goal of a level of the campaign, at the top of the field (the user's wish: the waves are only inside
 * the game). A golden track fills from the left; a small Seven flies along it to a flower at its end, the goal. At the
 * goal, the flower pops (the user wanted a sign that the goal is reached).
 */
export function LevelProgress({ progress, color }: { progress: number; color: SevenColor }) {
  const texts = useTexts();
  const percent = Math.round(progress * 100);
  const end = START + TRACK * progress;
  const reached = progress >= 1;
  const play = useUiSound();
  // The sound is an external system: the pop plays once, when the goal is reached. The ref keeps it once, also when
  // React runs the effect twice (StrictMode in development).
  const popped = useRef(false);
  useEffect(() => {
    if (!reached) {
      popped.current = false;
      return;
    }
    if (popped.current) return;
    popped.current = true;
    play("goalPop");
  }, [reached, play]);
  return (
    <svg
      viewBox="0 0 420 44"
      role="progressbar"
      aria-label={texts.levelProgress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="pointer-events-none absolute top-[2%] left-1/2 h-[3.4cqw] w-[34%] -translate-x-1/2 overflow-visible drop-shadow-[0_0.15cqw_0.3cqw_rgb(0_0_0/0.6)]"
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
        // No transition: the progress of a shower of rain changes in each picture, and a transition that starts again
        // in each picture never reaches its end (the track stayed behind Seven).
        fill="#ffcf3a"
        data-testid="track-fill"
      />
      {/* The goal: a flower at the end of the way. When Seven reaches it, it pops with a turn, a ring of golden light
          grows out of it, and sparks fly. */}
      <g transform={`translate(${String(START + TRACK + 22)} 22)`}>
        {reached && (
          <circle
            r="14"
            fill="none"
            stroke="#ffd83a"
            strokeWidth="4"
            className="origin-center animate-out duration-1000 ease-out fill-mode-forwards [transform-box:fill-box] fade-out zoom-out-[3]"
          />
        )}
        {reached &&
          SPARKS.map((spark) => (
            <circle
              key={spark}
              r="2.5"
              fill="#fff3b0"
              className={cn(
                "animate-out duration-1000 ease-out fill-mode-forwards fade-out",
                spark,
              )}
            />
          ))}
        <g
          // A new key starts the pop again when the goal is reached.
          key={reached ? "reached" : "waiting"}
          className={cn(
            "origin-center [transform-box:fill-box]",
            reached && "animate-in duration-1000 ease-out spin-in-[200deg] zoom-in-[2.2]",
          )}
        >
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cx="0"
              cy="-9"
              rx="6"
              ry="9"
              fill={reached ? "#ffe45c" : "#fff6e8"}
              stroke="#1a0d10"
              strokeWidth="1.5"
              transform={`rotate(${String(angle)})`}
            />
          ))}
          <circle r="6" fill={reached ? "#ff9a1f" : "#ffcf3a"} stroke="#1a0d10" strokeWidth="1.5" />
        </g>
      </g>
      {/* The small Seven flies along the way. */}
      <svg x={end - 16} y="4" width="32" height="32" viewBox="0 0 40 40" data-testid="track-seven">
        <g transform="rotate(90 20 20)">{SEVEN_COLOR_ICONS[color]}</g>
      </svg>
    </svg>
  );
}

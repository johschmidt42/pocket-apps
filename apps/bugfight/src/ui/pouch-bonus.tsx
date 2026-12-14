import { useId } from "react";
import { BONUS_SCENE } from "./cleared-show.ts";
import { jolt, phase, placed } from "./cleared-motion.ts";

const OUTLINE = "#1a0d10";
const THREAD = "#c8323a";

/**
 * The bonus of the pollen pouch (a talisman): the green pouch falls down, swells, its red thread jumps open, and it
 * spits its grains out. `time` is the seconds since the start of the scene. Its middle at the bottom is 0, 0.
 */
export function PouchBonus({ time }: { time: number }) {
  const id = useId();
  const fall = phase(time, 0, 0.12) ** 2;
  // It lands, pulls its belly in, and then it goes up like a spring.
  const landed = jolt(time, 0.12);
  const spit = jolt(time, BONUS_SCENE.act);
  const high = 1 - landed * 0.22 + spit * 0.3;
  const open = phase(time, BONUS_SCENE.act - 0.04, 0.08);
  return (
    <g
      transform={placed({ y: (1 - fall) * -30, high, wide: 2 - high })}
      opacity={phase(time, 0, 0.05)}
    >
      <defs>
        <radialGradient id={`${id}-cloth`} cx="0.32" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#c3dc82" />
          <stop offset="0.45" stopColor="#8aaa42" />
          <stop offset="1" stopColor="#4b6420" />
        </radialGradient>
      </defs>
      <ellipse cx="0" cy="0.4" rx="10" ry="1.5" fill="#000" opacity="0.35" />
      {/* The inside of the mouth with the grains, then the frill of the cloth. */}
      <ellipse cx="0" cy="-14.6" rx={3.4 + open * 2.4} ry={1.2 + open * 1.2} fill="#33430f" />
      {open > 0 && (
        <g fill="#ffd23a" stroke={OUTLINE} strokeWidth="0.6">
          <circle cx="-2.6" cy="-15.2" r="1.7" />
          <circle cx="2.5" cy="-15.4" r="1.7" />
          <circle cx="0" cy="-16" r="1.9" />
        </g>
      )}
      <path
        d="M -4 -12.2 Q -11.4 -8 -10.6 -3.4 Q -9.8 0 0 0 Q 9.8 0 10.6 -3.4 Q 11.4 -8 4 -12.2 Z"
        fill={`url(#${id}-cloth)`}
        stroke={OUTLINE}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d={`M -3.8 -12 L ${String(-5 - open * 2)} -15.4 L ${String(-2.6 - open)} -14.2 L 0 -15 L ${String(2.6 + open)} -14.2 L ${String(5 + open * 2)} -15.4 L 3.8 -12 Z`}
        fill="#8aaa42"
        stroke={OUTLINE}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M -8 -5.6 Q -8 -8 -5.4 -9.4"
        fill="none"
        stroke="#e9f7b8"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M -1.4 -9.6 Q -2.4 -5 -1 -1.8 M 3.4 -9.6 Q 5 -5.6 4.4 -2.4"
        fill="none"
        stroke="#4b6420"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
      {/* The red thread: a bow at first, then its two ends hang down. */}
      <path d="M -4.3 -12 Q 0 -10.8 4.3 -12" fill="none" stroke={OUTLINE} strokeWidth="2.6" />
      <path d="M -4.3 -12 Q 0 -10.8 4.3 -12" fill="none" stroke={THREAD} strokeWidth="1.5" />
      <path
        d={
          open > 0
            ? "M 2.6 -11.6 Q 7 -11 7.4 -6.6 M 2.6 -11.6 Q 4.6 -9 3.8 -5.8"
            : "M 2 -11.4 q 4.6 -4 4.6 -0.6 q -1.6 2 -4.6 0.6 M 2 -11.4 q -4.6 -3 -4.2 0 q 1.6 1.6 4.2 0"
        }
        fill="none"
        stroke={THREAD}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </g>
  );
}

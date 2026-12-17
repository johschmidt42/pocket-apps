import { useId } from "react";
import { BONUS_SCENE } from "./cleared-show.ts";
import { jolt, phase, placed } from "./cleared-motion.ts";

const OUTLINE = "#1a0d10";

/** The thin florets of the purple tuft: their tips, from left to right. */
const FLORETS = [-5.4, -3.2, -1, 1.2, 3.4, 5.6] as const;

/** The line of one floret: from the head to its tip, which goes out and up as the tuft opens (`open` from 0 to 1). */
const floretPath = (tip: number, open: number) =>
  `M ${String(tip * 0.4)} -10 L ${String(tip * (1 + open * 0.5))} ${String(-17 - open * 2.4 + Math.abs(tip) * 0.3)}`;

/**
 * The bonus of the thistle head (a talisman): the thistle falls down, its spiny base squeezes, and at `BONUS_SCENE.act`
 * its purple tuft springs open and spits its grains out. `time` is the seconds since the start of the scene. Its middle
 * at the bottom is 0, 0.
 */
export function ThistleBonus({ time }: { time: number }) {
  const id = useId();
  const fall = phase(time, 0, 0.12) ** 2;
  const landed = jolt(time, 0.12);
  const spit = jolt(time, BONUS_SCENE.act);
  const high = 1 - landed * 0.2 + spit * 0.28;
  const open = phase(time, BONUS_SCENE.act - 0.04, 0.08);
  return (
    <g
      transform={placed({ y: (1 - fall) * -30, high, wide: 2 - high })}
      opacity={phase(time, 0, 0.05)}
    >
      <defs>
        <radialGradient id={`${id}-base`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#b6d47a" />
          <stop offset="0.5" stopColor="#6f9a3a" />
          <stop offset="1" stopColor="#3f5a1c" />
        </radialGradient>
      </defs>
      <ellipse cx="0" cy="0.4" rx="9" ry="1.5" fill="#000" opacity="0.35" />
      {/* The tuft: thin purple florets that fan out when it opens. */}
      {FLORETS.map((tip) => (
        <path
          key={tip}
          d={floretPath(tip, open)}
          stroke={OUTLINE}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ))}
      {FLORETS.map((tip, index) => (
        <path
          key={`light-${String(tip)}`}
          d={floretPath(tip, open)}
          stroke={index % 2 === 0 ? "#a64ca6" : "#d68ad0"}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      ))}
      {open > 0 && (
        <g fill="#ffd23a" stroke={OUTLINE} strokeWidth="0.6">
          <circle cx="-3" cy={-20 - open * 3} r="1.6" />
          <circle cx="3.2" cy={-20.6 - open * 3} r="1.6" />
          <circle cx="0" cy={-22 - open * 3.4} r="1.8" />
        </g>
      )}
      {/* The round base with its spines. */}
      <path
        d="M -7 -9 L -9.6 -10.6 L -7.6 -6.4 L -10.4 -4.4 L -6.6 -3.4 L -7.4 0 L -3 -1.2 L 0 1 L 3 -1.2 L 7.4 0 L 6.6 -3.4 L 10.4 -4.4 L 7.6 -6.4 L 9.6 -10.6 L 7 -9 Q 0 -12.4 -7 -9 Z"
        fill={`url(#${id}-base)`}
        stroke={OUTLINE}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M -4.6 -7.4 L 3.6 -2.6 M 4.6 -7.4 L -3.6 -2.6"
        fill="none"
        stroke="#d4e8a0"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
    </g>
  );
}

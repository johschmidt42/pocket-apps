import { useId } from "react";
import { ACTION_FONT } from "./action-font.ts";
import { TITLE_HIT } from "./cleared-show.ts";
import { jolt, phase, placed } from "./cleared-motion.ts";

/** The dust that the title throws up when it hits: the angles of its short strokes, in degrees. */
const DUST = [-168, -155, -140, -40, -25, -12, 14, 166];

/**
 * The title of the screen after a won level, on a flat bow. It falls out of the picture onto the field: it gets wide and
 * flat, swings, and throws up a few strokes of dust. The heading of the screen holds the words for screen readers.
 */
export function ClearedTitle({ title, time }: { title: string; time: number }) {
  const id = useId();
  const fall = phase(time, 0, TITLE_HIT) ** 2;
  const hit = jolt(time, TITLE_HIT);
  const size = 1 + (1 - fall) * 1.6;
  const dust = phase(time, TITLE_HIT, 0.35);
  const words = (
    <textPath href={`#${id}-bow`} startOffset="50%" textAnchor="middle">
      {title}
    </textPath>
  );
  return (
    <g
      transform={placed({ x: 80, y: 14.4, wide: size + hit * 0.14, high: size - hit * 0.3 })}
      opacity={phase(time, 0, 0.1)}
    >
      <defs>
        <path id={`${id}-bow`} d="M -110 8 Q 0 -8.2 110 8" />
        <linearGradient
          id={`${id}-fire`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="-9.4"
          x2="0"
          y2="1.6"
        >
          <stop offset="0" stopColor="#fff9c9" />
          <stop offset="0.35" stopColor="#ffd83a" />
          <stop offset="0.68" stopColor="#ff7a1a" />
          <stop offset="1" stopColor="#d0122a" />
        </linearGradient>
      </defs>
      {dust > 0 && dust < 1 && (
        <g stroke="#ffe9b0" strokeLinecap="round" opacity={1 - dust}>
          {DUST.map((angle) => (
            <path
              key={angle}
              d={`M ${String(44 + dust * 12)} 0 h ${String(7 * (1 - dust))}`}
              strokeWidth={1.6 * (1 - dust)}
              transform={`translate(0 -4) scale(1 0.5) rotate(${String(angle)})`}
            />
          ))}
        </g>
      )}
      <g
        className={ACTION_FONT}
        fontSize="11.8"
        fontStyle="italic"
        letterSpacing="0.4"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {/* The side of the letters, then the letters. */}
        <text fill="#5a0717" stroke="#1a0508" strokeWidth="3" transform="translate(0 1)">
          {words}
        </text>
        <text fill={`url(#${id}-fire)`} stroke="#1a0508" strokeWidth="2.2">
          {words}
        </text>
      </g>
    </g>
  );
}

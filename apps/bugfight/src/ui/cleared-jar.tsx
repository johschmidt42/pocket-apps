import { useId } from "react";
import { ACTION_FONT } from "./action-font.ts";
import { jolt, phase, placed, scattered } from "./cleared-motion.ts";

const OUTLINE = "#1a0d10";
/** The inside of the jar over its bottom: the pollen of an empty and of a full jar. */
const EMPTY = -1.5;
const FULL = -27.5;

/** The grains in the jar: a fixed, loose pile. Only the ones under the top of the pollen show. */
const GRAINS = Array.from({ length: 46 }, (_, id) => ({
  id,
  x: (scattered(id, 1) - 0.5) * 22,
  y: -2 - scattered(id, 2) * 25,
  size: 0.7 + scattered(id, 3) * 0.6,
  light: scattered(id, 4) > 0.4,
}));

/** The grains on top of the pile: they make its top uneven. */
const TOP = [-10, -7, -4.2, -1.4, 1.6, 4.4, 7.2, 10];

/**
 * The jar of pollen on the screen after a won level, drawn as the figures are: a dark outline, cool glass, warm pollen.
 * Its middle at the bottom is the point 0, 0. The label names the pollen that Seven found, out of all. The wooden lid
 * comes at the end of the count, and it is golden after a perfect level.
 */
export function ClearedJar({
  level,
  label,
  lidTime,
  golden,
}: {
  /** How full the jar is, from 0 to 1. */
  level: number;
  /** The words on the label, for example "40 / 60". */
  label: string;
  /** The seconds since the lid clapped on the jar. Less than 0 before. */
  lidTime: number;
  golden: boolean;
}) {
  const id = useId();
  const top = EMPTY + (FULL - EMPTY) * level;
  // The pile is round: flat in an empty jar, high in a full one.
  const heap = 0.6 + level * 1.4;
  const onPile = (x: number) => top + heap * (x / 11) ** 2;
  const fall = phase(lidTime, -0.16, 0.16) ** 2;
  return (
    <g>
      <defs>
        <clipPath id={`${id}-inside`}>
          <path d="M -8.4 -31 V -28 Q -12 -27 -12 -22 V -6 Q -12 -1.4 -7 -1.4 H 7 Q 12 -1.4 12 -6 V -22 Q 12 -27 8.4 -28 V -31 Z" />
        </clipPath>
        <linearGradient id={`${id}-pollen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe879" />
          <stop offset="0.4" stopColor="#ffc52e" />
          <stop offset="1" stopColor="#ee8512" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#cfeaf5" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#7fb0c4" stopOpacity="0.2" />
          <stop offset="1" stopColor="#365a70" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <ellipse cx="0" cy="0.6" rx="15" ry="2.2" fill="#000" opacity="0.35" />
      {/* The glass behind the pollen. */}
      <path
        d="M -9 -30 V -28.6 Q -13.4 -27.4 -13.4 -22 V -6 Q -13.4 0 -7.4 0 H 7.4 Q 13.4 0 13.4 -6 V -22 Q 13.4 -27.4 9 -28.6 V -30 Z"
        fill={`url(#${id}-glass)`}
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {level > 0 && (
        <g clipPath={`url(#${id}-inside)`}>
          <path
            d={`M -13 2 V ${String(onPile(12))} Q 0 ${String(top - heap)} 13 ${String(onPile(12))} V 2 Z`}
            fill={`url(#${id}-pollen)`}
          />
          {TOP.map((x) => (
            <circle key={x} cx={x} cy={onPile(x) + 0.2} r="1.7" fill="#ffe879" />
          ))}
          {GRAINS.filter(({ x, y }) => y > onPile(x) + 1.4).map((grain) => (
            <circle
              key={grain.id}
              cx={grain.x}
              cy={grain.y}
              r={grain.size}
              fill={grain.light ? "#fff3b4" : "#c9690a"}
              opacity={grain.light ? 0.9 : 0.45}
            />
          ))}
        </g>
      )}
      {/* The light on the glass, and its inner edge. */}
      <path
        d="M -12.2 -21.8 V -6.2 Q -12.2 -1.2 -7.2 -1.2 H 7.2 Q 12.2 -1.2 12.2 -6.2 V -21.8 Q 12.2 -26.6 8 -27.8"
        fill="none"
        stroke="#e6f7ff"
        strokeWidth="0.7"
        opacity="0.55"
      />
      <path
        d="M -9.8 -22.4 Q -10.4 -15 -9.9 -11"
        fill="none"
        stroke="#fff"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.85"
      />
      <circle cx="-9.7" cy="-7.4" r="0.9" fill="#fff" opacity="0.8" />
      {/* The rim of the glass. */}
      <rect
        x="-9.8"
        y="-31.6"
        width="19.6"
        height="2.8"
        rx="1.4"
        fill="#a9cfdd"
        stroke={OUTLINE}
        strokeWidth="1.2"
      />
      {/* The label of paper. */}
      <g transform="rotate(-3)">
        <path
          d="M -8.6 -14.4 L 8.4 -14.8 L 8.9 -7.2 L -8.2 -6.8 Z"
          fill="#f6e7c1"
          stroke={OUTLINE}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <text
          x="0.2"
          y={label.length > 7 ? "-9.4" : "-9"}
          textAnchor="middle"
          // The numbers of a whole part have three digits.
          fontSize={label.length > 7 ? "3.7" : "4.8"}
          fill="#4a2410"
          className={ACTION_FONT}
        >
          {label}
        </text>
      </g>
      {fall > 0 && (
        <g
          transform={placed({
            y: -31.4 - (1 - fall) * 26,
            turn: (1 - fall) * -24 + jolt(lidTime, 0) * 3,
            high: 1 - jolt(lidTime, 0) * 0.35,
          })}
        >
          <path
            d="M -11.4 -0.2 Q -11.8 -5.4 -9.4 -5.8 Q 0 -7.2 9.4 -5.8 Q 11.8 -5.4 11.4 -0.2 Q 0 1.2 -11.4 -0.2 Z"
            fill={golden ? "#ffc62e" : "#b0662a"}
            stroke={OUTLINE}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M -9.4 -4.2 Q 0 -5.6 9 -4.2"
            fill="none"
            stroke={golden ? "#fff6c0" : "#dc9450"}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M -9.8 -1.6 Q 0 -0.4 9.8 -1.6"
            fill="none"
            stroke={golden ? "#c87d0a" : "#7d4217"}
            strokeWidth="1"
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
}

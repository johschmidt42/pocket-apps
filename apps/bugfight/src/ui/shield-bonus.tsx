import { useId } from "react";
import { SHELL_COLORS, type SevenColor } from "../content/seven-colors.ts";
import { BONUS_SCENE } from "./cleared-show.ts";
import { SHIELD } from "./shield-shape.ts";
import { easeOut, jolt, onBow, phase, placed, pop } from "./cleared-motion.ts";

const OUTLINE = "#1a0d10";
/** The seven spots of his back: three on each wing cover and one in the middle. */
const SPOTS: [number, number, number][] = [
  [0, -6.4, 2.1],
  [-5.6, -3.6, 1.9],
  [5.6, -3.6, 1.9],
  [-6, 2.2, 1.8],
  [6, 2.2, 1.8],
  [-3, 6.4, 1.5],
  [3, 6.4, 1.5],
];

/** The right one of his two antennae. */
const FEELER = "M 3 -5 Q 5 -9.6 8.4 -9.4";

/** A hot shot flies in from the side, hits the shield, and flies off in pieces of light. */
const SHOT = { from: { x: -34, y: -12 }, hit: { x: -9.5, y: -2 }, away: { x: -30, y: -30 } };
const SPARKS = [-150, -115, -75, 160, 125];

/**
 * The bonus for no damage: Seven hides behind a shield of his own back, a shot bounces off it, and he looks over its
 * edge. There is no scratch on it. `time` is the seconds since the start of the scene.
 */
export function ShieldBonus({ time, color }: { time: number; color: SevenColor }) {
  const id = useId();
  const { shell, spots } = SHELL_COLORS[color];
  const grown = pop(phase(time, 0, 0.2));
  const hit = jolt(time, BONUS_SCENE.act);
  const coming = phase(time, 0.04, BONUS_SCENE.act - 0.04);
  const going = phase(time, BONUS_SCENE.act, 0.28);
  const shot =
    going > 0
      ? onBow(SHOT.hit, SHOT.away, 3, easeOut(going))
      : onBow(SHOT.from, SHOT.hit, 2, coming);
  // He looks over the edge after the hit.
  const up = pop(phase(time, BONUS_SCENE.act + 0.1, 0.24));
  const gleam = phase(time, BONUS_SCENE.act + 0.2, 0.45);
  return (
    <g transform={placed({ x: hit * 3.4, turn: hit * 9, wide: grown, high: grown })}>
      <defs>
        <radialGradient id={`${id}-shell`} cx="0.32" cy="0.2" r="0.95">
          <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.6" stopColor="#2a0030" stopOpacity="0" />
          <stop offset="1" stopColor="#2a0030" stopOpacity="0.6" />
        </radialGradient>
        <radialGradient id={`${id}-shot`}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor="#ff7ad0" />
          <stop offset="0.6" stopColor="#ff2fa0" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff2fa0" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <path d={SHIELD} />
        </clipPath>
      </defs>
      {/* Seven: his head with the goggles. */}
      <g transform={placed({ y: -6.4 - up * 5.6, high: 0.9 + up * 0.1 })}>
        {[-1, 1].map((side) => (
          <g key={side} transform={placed({ wide: side })} fill="#57505f" strokeLinecap="round">
            <path d={FEELER} fill="none" stroke={OUTLINE} strokeWidth="2.6" />
            <circle cx="8.6" cy="-9.3" r="1.5" stroke={OUTLINE} strokeWidth="1" />
            <path d={FEELER} fill="none" stroke="#57505f" strokeWidth="1.1" />
          </g>
        ))}
        <path
          d="M -7.6 4 Q -8.4 -6 0 -6.6 Q 8.4 -6 7.6 4 Z"
          fill="#24222c"
          stroke={OUTLINE}
          strokeWidth="1.2"
        />
        <path d="M -7.8 -1 H 7.8" stroke="#6b3d1c" strokeWidth="2" />
        {[-3.5, 3.5].map((x) => (
          <g key={x}>
            <circle cx={x} cy="-0.8" r="3.5" fill="#f2b631" stroke={OUTLINE} strokeWidth="1" />
            <circle cx={x} cy="-0.8" r="2.4" fill="#d8f6ff" stroke="#8a5a03" strokeWidth="0.5" />
            {/* The happy eyes behind the glasses. */}
            <path
              d={`M ${String(x - 1.3)} -0.3 Q ${String(x)} -2.4 ${String(x + 1.3)} -0.3`}
              fill="none"
              stroke={OUTLINE}
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
      {/* The shield. */}
      <path d={SHIELD} fill={shell} stroke={OUTLINE} strokeWidth="4.6" strokeLinejoin="round" />
      <path d={SHIELD} fill={shell} stroke="#ffcf45" strokeWidth="2.2" strokeLinejoin="round" />
      <g clipPath={`url(#${id}-clip)`}>
        {SPOTS.map(([x, y, size]) => (
          <circle key={`${String(x)} ${String(y)}`} cx={x} cy={y} r={size} fill={spots} />
        ))}
        <path d="M 0 -4.4 V 12.6" stroke={OUTLINE} strokeWidth="0.9" />
        <path d={SHIELD} fill={`url(#${id}-shell)`} />
        <path
          d="M -8.2 -2 Q -8 -5.8 -4.4 -6.9"
          fill="none"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.9"
        />
        {/* A gleam runs over the shield: no scratch. */}
        {gleam > 0 && gleam < 1 && (
          <path
            d="M -2.5 -14 h 5 L -4 16 h -5 Z"
            fill="#fff"
            opacity="0.75"
            transform={`translate(${String(-16 + gleam * 34)} 0)`}
          />
        )}
      </g>
      <path d={SHIELD} fill="none" stroke={OUTLINE} strokeWidth="0.6" />
      {/* The shot, and the star where it hits. */}
      {coming > 0 && going < 1 && (
        <circle cx={shot.x} cy={shot.y} r={4.2 * (1 - going * 0.7)} fill={`url(#${id}-shot)`} />
      )}
      {going > 0 && going < 1 && (
        <g
          transform={`translate(${String(SHOT.hit.x)} ${String(SHOT.hit.y)})`}
          stroke="#fff6c8"
          strokeLinecap="round"
        >
          <circle r={2 + going * 7} fill="none" strokeWidth={2 * (1 - going)} />
          {SPARKS.map((angle) => (
            <path
              key={angle}
              d={`M ${String(3 + going * 9)} 0 h ${String(4 * (1 - going))}`}
              strokeWidth={1.4 * (1 - going)}
              transform={`rotate(${String(angle)})`}
            />
          ))}
        </g>
      )}
    </g>
  );
}

import { useId } from "react";
import { BONUS_SCENE } from "./cleared-show.ts";
import { jolt, phase, placed, pop } from "./cleared-motion.ts";

const OUTLINE = "#1a0d10";
const PETALS = Array.from({ length: 10 }, (_, index) => index);
/** The grains around the middle of the flower. The last one, in the middle, is missing at first. */
const RING = [0, 60, 120, 180, 240, 300].map((angle) => ({
  angle,
  x: Math.cos((angle * Math.PI) / 180) * 3.1,
  y: Math.sin((angle * Math.PI) / 180) * 3.1,
}));

/**
 * The bonus for all pollen: the last grain falls into the gap in the middle of a bud, and the flower opens its petals
 * one after the other. `time` is the seconds since the start of the scene.
 */
export function FlowerBonus({ time }: { time: number }) {
  const id = useId();
  const grown = pop(phase(time, 0, 0.18));
  const falling = phase(time, 0.06, BONUS_SCENE.act - 0.06) ** 2;
  const hit = jolt(time, BONUS_SCENE.act);
  const burst = phase(time, BONUS_SCENE.act, 0.4);
  return (
    <g transform={placed({ y: 12, wide: grown, high: grown })}>
      <defs>
        <radialGradient id={`${id}-grain`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff6bd" />
          <stop offset="0.45" stopColor="#ffd030" />
          <stop offset="1" stopColor="#f08a12" />
        </radialGradient>
        <linearGradient id={`${id}-petal`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f3b84a" />
          <stop offset="0.35" stopColor="#fff3d6" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      {/* A ring of light behind the petals. */}
      {burst > 0 && burst < 1 && (
        <circle
          cy="-14"
          r={6 + burst * 13}
          fill="none"
          stroke="#ffe879"
          strokeWidth={3 * (1 - burst)}
        />
      )}
      {/* The stem with its two leaves. */}
      <path d="M 0 -12 Q 1.6 -5 0 0" fill="none" stroke={OUTLINE} strokeWidth="3.4" />
      {[-1, 1].map((side) => (
        <path
          key={side}
          d="M 0 -0.4 Q 4 -5.4 10.4 -3.4 Q 6.6 1.6 0 -0.4 Z"
          transform={placed({ wide: side, turn: -hit * 14 * side })}
          fill={side < 0 ? "#6fae3c" : "#4f8f2c"}
          stroke={OUTLINE}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      ))}
      <path d="M 0 -12 Q 1.6 -5 0 0" fill="none" stroke="#5b9a33" strokeWidth="1.6" />
      <g
        transform={placed({
          y: -14 + hit * 2,
          wide: 1 + hit * 0.12,
          high: 1 - hit * 0.12,
        })}
      >
        {PETALS.map((index) => {
          const open = pop(phase(time, BONUS_SCENE.act + index * 0.014, 0.2));
          return (
            <path
              key={index}
              d="M 0 -3 C -4.6 -6 -4 -12.4 0 -12.6 C 4 -12.4 4.6 -6 0 -3 Z"
              transform={placed({
                turn: index * 36 + (1 - pop(burst)) * -60,
                wide: 0.5 + open * 0.5,
                high: 0.45 + open * 0.55,
              })}
              fill={open > 0.3 ? `url(#${id}-petal)` : "#7fae45"}
              stroke={OUTLINE}
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          );
        })}
        <circle r="5.4" fill="#a85a0c" stroke={OUTLINE} strokeWidth="1.2" />
        {RING.map(({ angle, x, y }) => (
          <circle key={angle} cx={x} cy={y} r="1.75" fill={`url(#${id}-grain)`} />
        ))}
        {falling > 0 && (
          <circle cy={-26 * (1 - falling)} r={1.9 + (1 - falling)} fill={`url(#${id}-grain)`} />
        )}
      </g>
    </g>
  );
}

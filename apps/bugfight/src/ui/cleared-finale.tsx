import { ACTION_FONT } from "./action-font.ts";
import { CONFETTI_SECONDS, RIBBON_AFTER } from "./cleared-show.ts";
import { easeOut, jolt, phase, placed, scattered } from "./cleared-motion.ts";

const OUTLINE = "#1a0d10";
/** The colors of the game: gold, the orange of fire, the red of Seven, leaf green, white. */
const COLORS = ["#ffd83a", "#ff9a1f", "#e0241b", "#7fc04f", "#ffffff"];
/** The pieces of the confetti: each flies to its own side. A perfect level throws all of them, else the first 18. */
const CONFETTI = Array.from({ length: 34 }, (_, id) => {
  const angle = -Math.PI * (0.08 + 0.84 * scattered(id, 5));
  const reach = 26 + scattered(id, 6) * 34;
  return {
    id,
    x: Math.cos(angle) * reach * 1.5,
    y: Math.sin(angle) * reach * 0.75,
    turn: 200 + scattered(id, 7) * 500,
    color: COLORS[id % COLORS.length],
  };
});

/**
 * The end of the show at the mouth of the jar (0, 0): a ring of light and confetti when the lid claps, and after a
 * perfect level a ribbon over the jar with the word. `time` is the seconds since the lid.
 */
export function ClearedFinale({
  time,
  perfect,
}: {
  time: number;
  /** The word on the ribbon. Null if the level is not perfect. */
  perfect: string | null;
}) {
  if (time < 0) return null;
  const flight = phase(time, 0, CONFETTI_SECONDS);
  const ring = phase(time, 0, 0.4);
  const slam = phase(time, RIBBON_AFTER - 0.14, 0.14) ** 2;
  const hit = jolt(time, RIBBON_AFTER);
  const size = 0.82 + (1 - slam) * 1.4;
  return (
    <>
      {ring < 1 && (
        <circle
          r={10 + easeOut(ring) * 26}
          fill="none"
          stroke="#ffe879"
          strokeWidth={3.6 * (1 - ring)}
          opacity={1 - ring * 0.6}
        />
      )}
      {flight < 1 &&
        (perfect === null ? CONFETTI.slice(0, 18) : CONFETTI).map((piece) => (
          <rect
            key={piece.id}
            x="-0.8"
            y="-1.3"
            width="1.6"
            height="2.6"
            rx="0.3"
            fill={piece.color}
            opacity={Math.min((1 - flight) * 2.5, 1)}
            transform={placed({
              x: piece.x * easeOut(flight),
              y: piece.y * easeOut(flight) + flight ** 2 * 30,
              turn: piece.turn * flight,
              high: Math.cos(flight * 14 + piece.id),
            })}
          />
        ))}
      {perfect !== null && slam > 0 && (
        <g
          transform={placed({
            y: 18.4,
            turn: -5 + hit * 3,
            wide: size + hit * 0.1,
            high: size - hit * 0.25,
          })}
          opacity={slam}
          stroke={OUTLINE}
          strokeWidth="1.3"
          strokeLinejoin="round"
        >
          <path d="M -15 -1 L -24.5 1 L -21 5 L -24 9.4 L -14 7.4 Z" fill="#8f1016" />
          <path d="M 15 -1 L 24.5 1 L 21 5 L 24 9.4 L 14 7.4 Z" fill="#8f1016" />
          <path d="M -19 -3.6 Q 0 -6.6 19 -3.6 V 5.4 Q 0 2.4 -19 5.4 Z" fill="#e0241b" />
          <path
            d="M -17.6 -2.2 Q 0 -5 17.6 -2.2"
            fill="none"
            stroke="#ff8a6a"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <text
            y="1.9"
            textAnchor="middle"
            fontSize="7"
            fontStyle="italic"
            letterSpacing="0.4"
            strokeWidth="1.3"
            paintOrder="stroke"
            fill="#fff3c0"
            className={ACTION_FONT}
          >
            {perfect}
          </text>
        </g>
      )}
    </>
  );
}

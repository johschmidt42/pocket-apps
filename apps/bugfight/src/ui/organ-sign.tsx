const OUTLINE = "#2a1608";

/** The pipes from the left to the right: the place, half the width, and the height of the mouth. */
const PIPES = [
  { x: 8, half: 4.2, mouth: 15 },
  { x: 18, half: 3.8, mouth: 18 },
  { x: 27, half: 3.3, mouth: 21 },
  { x: 34.6, half: 2.8, mouth: 24 },
] as const;

/**
 * The sign of the dripstone organ on the map: four pipes of stone from above, one of them full of green light, and the wave
 * of a chord over them. For `LEVEL_ICONS`.
 */
export function OrganSign() {
  return (
    <>
      <path
        d="M3 9 Q20 -1 37 13"
        fill="none"
        stroke="#bfe0b4"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {PIPES.map(({ x, half, mouth }, index) => (
        <g key={x}>
          <path
            d={`M${String(x - half)} ${String(mouth)} L${String(x - half - 0.8)} 37 L${String(x + half + 0.8)} 37 L${String(x + half)} ${String(mouth)} Z`}
            fill={index % 2 === 0 ? "#a08f6c" : "#84876c"}
            stroke={OUTLINE}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d={`M${String(x - half)} ${String(mouth + 7)} Q${String(x)} ${String(mouth + 9.4)} ${String(x + half)} ${String(mouth + 7)}`}
            fill="none"
            stroke="#5c5138"
            strokeWidth="1"
          />
          <ellipse
            cx={x}
            cy={mouth}
            rx={half}
            ry={half * 0.72}
            fill={index === 1 ? "#a6ebae" : "#1d2a26"}
            stroke={OUTLINE}
            strokeWidth="1.3"
          />
        </g>
      ))}
    </>
  );
}

const OUTLINE = "#2a1608";

/** The threads: their place, and how far they hang down. One pair is gone: there is the gap. */
const THREADS = [
  { x: 5, beads: 5 },
  { x: 10, beads: 4 },
  { x: 15, beads: 5 },
  { x: 30, beads: 4 },
  { x: 35, beads: 5 },
] as const;

/**
 * The sign of the glowing curtain on the map: threads with drops of glue, a gap in them, and the larva with its light that
 * holds them. For `LEVEL_ICONS`.
 */
export function CurtainSign() {
  return (
    <>
      <path d="M2 28 Q11 32 20 28 Q29 32 38 28" fill="none" stroke="#5f8f78" strokeWidth="1.6" />
      {THREADS.map(({ x, beads }) => (
        <g key={x}>
          <path
            d={`M${String(x)} 28 V${String(28 - beads * 5)}`}
            stroke="#5f8f78"
            strokeWidth="1"
          />
          {Array.from({ length: beads }, (_, index) => (
            <circle
              key={index * 5}
              cx={x}
              cy={26 - index * 5}
              r={2 - index * 0.22}
              fill="#a6ebc0"
              stroke={OUTLINE}
              strokeWidth="0.6"
            />
          ))}
        </g>
      ))}
      <circle cx="10" cy="31" r="7.5" fill="#a6ebae" opacity="0.35" />
      <path
        d="M10.4 25 C13 27 7.6 29.6 9.6 33.6"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M10.4 25 C13 27 7.6 29.6 9.6 33.6"
        fill="none"
        stroke="#c9f0bd"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <circle cx="9.8" cy="35" r="2.6" fill="#6b4c30" stroke={OUTLINE} strokeWidth="1" />
    </>
  );
}

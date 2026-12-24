const OUTLINE = "#2a1608";

/** The sign of "Morning Fog" on the map: a pale sun behind bands of fog, and a bare twig. For `LEVEL_ICONS`. */
export function FogSign() {
  return (
    <>
      <circle cx="20" cy="17" r="10.5" fill="#d8b482" stroke={OUTLINE} strokeWidth="1.5" />
      <circle cx="17.4" cy="14" r="3.4" fill="#ecd2a8" />
      <path
        d="M36 4 C32 12 30.4 20 31 36 M31.4 14 L25.6 8 M30.6 24 L37 17.6"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {[
        { d: "M3 20 Q10 16.6 17 20 T31 20 T37.6 19", width: 4.2 },
        { d: "M2.4 27.4 Q9.4 24 16.4 27.4 T30.4 27.4 T37 26.6", width: 4.6 },
        { d: "M5 34.4 Q12 31.4 19 34.4 T34 34", width: 3.8 },
      ].map(({ d, width }) => (
        <g key={d} fill="none" strokeLinecap="round">
          <path d={d} stroke={OUTLINE} strokeWidth={width + 1.8} />
          <path d={d} stroke="#b9bdb4" strokeWidth={width} />
        </g>
      ))}
    </>
  );
}

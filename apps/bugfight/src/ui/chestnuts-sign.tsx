const OUTLINE = "#2a1608";

/** The sign of the chestnut rain on the map: a green husk that is half open, and the brown chestnut in it. */
export function ChestnutsSign() {
  return (
    <>
      <g stroke="#6f7a34" strokeWidth="2.4" strokeLinecap="round">
        {Array.from({ length: 14 }, (_, index) => index * (360 / 14)).map((turn) => (
          <path key={turn} d="M20 8 V3.4" transform={`rotate(${turn.toFixed(1)} 20 20)`} />
        ))}
      </g>
      <circle cx="20" cy="20" r="13" fill="#7c8840" stroke={OUTLINE} strokeWidth="1.4" />
      <path
        d="M9.4 21 Q14 8.6 30.6 17 Q29 31.4 18 30.6 Q11 29 9.4 21 Z"
        fill="#cbbd94"
        stroke={OUTLINE}
        strokeWidth="1"
      />
      <circle cx="20" cy="21" r="8.2" fill="#7a3a1c" stroke={OUTLINE} strokeWidth="1.2" />
      <ellipse cx="22.6" cy="24" rx="4" ry="3.2" fill="#d0b083" />
      <ellipse cx="17" cy="17.4" rx="2.4" ry="1.5" fill="#d99b70" />
    </>
  );
}

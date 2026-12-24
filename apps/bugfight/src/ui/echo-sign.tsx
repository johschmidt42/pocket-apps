const OUTLINE = "#2a1608";

/**
 * The sign of the echo on the map: a dark lake with rings of light around a crystal, and two eyes in the dark. For
 * `LEVEL_ICONS`.
 */
export function EchoSign() {
  return (
    <>
      <circle cx="20" cy="20" r="17.5" fill="#14211f" stroke={OUTLINE} strokeWidth="1.5" />
      {[14.5, 9.8].map((radius) => (
        <circle
          key={radius}
          cx="18"
          cy="23"
          r={radius * 0.9}
          fill="none"
          stroke="#bfe0b4"
          strokeWidth={radius > 12 ? 1.2 : 2}
          opacity={radius > 12 ? 0.55 : 0.95}
        />
      ))}
      <path
        d="M18 15 L21 21 L26 20 L22 25 L24 30 L18 27.4 L12.5 30.5 L14 25 L10 21 L15.4 21 Z"
        fill="#a6ebae"
        stroke={OUTLINE}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M18 15 L18.4 23 L12.5 30.5 M18.4 23 L26 20"
        fill="none"
        stroke="#5fa878"
        strokeWidth="1"
      />
      {[27, 31.6].map((x) => (
        <circle
          key={x}
          cx={x}
          cy="10.5"
          r="1.7"
          fill="#ffd778"
          stroke={OUTLINE}
          strokeWidth="0.6"
        />
      ))}
    </>
  );
}

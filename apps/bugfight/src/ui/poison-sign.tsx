const OUTLINE = "#2a1608";

/**
 * The sign of the poison of the gardener on the map: a hand sprayer of the garden with its brass nozzle, and a dull
 * yellow-green cloud of poison in front of it. For `LEVEL_ICONS`.
 */
export function PoisonSign() {
  return (
    <>
      <circle cx="11" cy="11" r="7.5" fill="#a2a65e" opacity="0.55" />
      <circle cx="6.5" cy="15" r="5" fill="#c4c684" opacity="0.6" />
      <circle cx="13" cy="6.5" r="4.6" fill="#d4d49a" opacity="0.7" />
      <path
        d="M19 13 H28 Q31 13 31 16 V18 H19 Z"
        fill="#c48a2c"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M19 15.5 L14.5 14.4 V16.6 L19 17"
        fill="#e0b450"
        stroke={OUTLINE}
        strokeWidth="1.3"
      />
      <path
        d="M21 18 H31 Q34 18 34 22 V34 Q34 37 31 37 H21 Q18 37 18 34 V22 Q18 18 21 18 Z"
        fill="#5d8a48"
        stroke={OUTLINE}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M21 22 V33" stroke="#9cc27a" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <path
        d="M31 13 Q36 13 36 18"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </>
  );
}

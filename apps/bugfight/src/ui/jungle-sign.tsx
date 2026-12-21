const OUTLINE = "#10200e";

/**
 * The sign of the jungle on the map: two large leaves of the palm house with a dark gap between them, and the eyes of
 * the guests in the gap. For `LEVEL_ICONS`.
 */
export function JungleSign() {
  return (
    <>
      <path d="M8 34 Q20 22 32 34 Q20 40 8 34 Z" fill="#14240f" />
      <path
        d="M3 30 Q2 12 18 4 Q16 14 19 20 Q12 26 3 30 Z"
        fill="#4f8a3a"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M37 30 Q38 12 22 4 Q24 14 21 20 Q28 26 37 30 Z"
        fill="#3f7a32"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M5 27 Q10 14 17 6 M9 21 L5.6 16 M12.4 15 L9.6 10 M35 27 Q30 14 23 6 M31 21 L34.4 16 M27.6 15 L30.4 10"
        fill="none"
        stroke="#9ccb6a"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M10 38 Q14 26 20 24 Q26 26 30 38"
        fill="#2f6428"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <ellipse cx="16.4" cy="18.4" rx="1.8" ry="2.3" fill="#ffd25a" />
      <ellipse cx="23.6" cy="18.4" rx="1.8" ry="2.3" fill="#ffd25a" />
      <circle cx="16.8" cy="18.8" r="0.9" fill={OUTLINE} />
      <circle cx="23.2" cy="18.8" r="0.9" fill={OUTLINE} />
    </>
  );
}

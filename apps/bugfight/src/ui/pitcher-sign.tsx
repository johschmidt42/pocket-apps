const OUTLINE = "#201408";

/**
 * The sign of the bog bench on the map: a pitcher plant from above, with its red veins, its open mouth and its lid, and
 * a sundew leaf with its sticky drops beside it. For `LEVEL_ICONS`.
 */
export function PitcherSign() {
  return (
    <>
      <path
        d="M4 34 Q4 26 10 25 Q15 26 14 32 Q12 37 4 34 Z"
        fill="#8a9a3a"
        stroke={OUTLINE}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="28" r="1.2" fill="#e86a6a" />
      <circle cx="10.6" cy="27.6" r="1.2" fill="#e86a6a" />
      <circle cx="8.8" cy="31.6" r="1.2" fill="#e86a6a" />
      <ellipse
        cx="23"
        cy="22"
        rx="13"
        ry="13.5"
        fill="#9cb43e"
        stroke={OUTLINE}
        strokeWidth="1.7"
      />
      <ellipse
        cx="23"
        cy="23.5"
        rx="9"
        ry="9.5"
        fill="#b8402e"
        stroke={OUTLINE}
        strokeWidth="1.4"
      />
      <ellipse cx="23" cy="24.5" rx="6" ry="6.5" fill="#2a120c" />
      <path
        d="M14.6 16 Q18 19 16 24 M31.4 16 Q28 19 30 24 M23 9 V13.4 M15 28 Q18 30 17.6 33 M31 28 Q28 30 28.4 33"
        fill="none"
        stroke="#7a2418"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <path
        d="M14 9.6 Q23 2 32 9.6 Q27 12 23 11.4 Q19 12 14 9.6 Z"
        fill="#8aa034"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </>
  );
}

const OUTLINE = "#2a1608";

/**
 * The sign of the midday heat on the map: the sun, a drop of water on the glass under it, and the burning spot of light
 * that the drop makes on the floor. For `LEVEL_ICONS`.
 */
export function HeatSign() {
  return (
    <>
      <circle cx="11" cy="9" r="6" fill="#ffc94a" stroke={OUTLINE} strokeWidth="1.4" />
      <path
        d="M11 0.8 V2.4 M11 15.6 V17.2 M2.8 9 H4.4 M17.6 9 H19.2 M5.2 3.2 L6.3 4.3 M15.7 13.7 L16.8 14.8 M16.8 3.2 L15.7 4.3 M5.2 14.8 L6.3 13.7"
        stroke="#e09a2a"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M26 7 C30 12 31.5 15 31.5 17.4 C31.5 20.6 29 22.6 26 22.6 C23 22.6 20.5 20.6 20.5 17.4 C20.5 15 22 12 26 7 Z"
        fill="#9cc4d2"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <ellipse cx="24" cy="16" rx="1.6" ry="2.4" fill="#f4fbff" />
      <ellipse cx="22" cy="32" rx="12" ry="6" fill="#f08a2a" opacity="0.35" />
      <ellipse
        cx="22"
        cy="32"
        rx="7.5"
        ry="3.8"
        fill="#ffb347"
        stroke={OUTLINE}
        strokeWidth="1.3"
      />
      <ellipse cx="22" cy="32" rx="3.4" ry="1.7" fill="#ffe7a6" />
      <path
        d="M17 26 Q15.6 23.6 17 21.6 M27.5 26 Q28.8 23.4 27.4 21.4"
        fill="none"
        stroke="#8c8278"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </>
  );
}

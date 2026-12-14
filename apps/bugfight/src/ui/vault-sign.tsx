const OUTLINE = "#14182c";

/** The sign of the old vault on the map: a round arch of stones with the dark behind it, and eyes. For `LEVEL_ICONS`. */
export function VaultSign() {
  return (
    <>
      <path
        d="M4 36.5 V20 A16 16 0 0 1 36 20 V36.5 Z"
        fill="#8c94a8"
        stroke={OUTLINE}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M11 36.5 V20.4 A9 9 0 0 1 29 20.4 V36.5 Z"
        fill="#171c34"
        stroke={OUTLINE}
        strokeWidth="1.6"
      />
      <path
        d="M4.6 27 H11 M29 27 H35.4 M5.6 15.4 L11.6 18 M34.4 15.4 L28.4 18 M11.4 6.8 L14.8 13 M28.6 6.8 L25.2 13 M18.2 4.2 L18.8 11.4 M21.8 4.2 L21.2 11.4"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <ellipse cx="16.6" cy="22.6" rx="2" ry="2.6" fill="#ffe27a" />
      <ellipse cx="23.4" cy="22.6" rx="2" ry="2.6" fill="#ffe27a" />
      <circle cx="17.2" cy="23.2" r="1" fill={OUTLINE} />
      <circle cx="22.8" cy="23.2" r="1" fill={OUTLINE} />
      <path d="M14 18.8 L18 20.2 M26 18.8 L22 20.2" stroke="#ffe27a" strokeLinecap="round" />
    </>
  );
}

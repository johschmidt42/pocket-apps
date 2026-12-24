const OUTLINE = "#2a1608";

/**
 * The sign of "The Larder" on the map: a guest in a bundle of silk, with only its wing and two legs outside. It hangs in the
 * threads of the Great Weaver. For `LEVEL_ICONS`.
 */
export function LarderSign() {
  return (
    <>
      <path
        d="M20 9 L20 1 M12 14 L3 5 M28 14 L37 5 M12 30 L4 37 M28 30 L36 37"
        fill="none"
        stroke="#b9b6a6"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M26 17 C34 12 39 17 36.4 22 C33 25.4 28 24 26 21 Z"
        fill="#8fa79c"
        stroke={OUTLINE}
        strokeWidth="1.2"
      />
      <path
        d="M13 20 L6 18 L4 21.6 M13.4 25 L7 26.4 L6 30"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse
        cx="20"
        cy="22"
        rx="9.4"
        ry="13.6"
        fill="#a7a391"
        stroke={OUTLINE}
        strokeWidth="1.5"
      />
      <path
        d="M12.4 14.4 Q20 19.4 27.6 13.6 M10.8 20.4 Q20 26 29.2 19 M11.4 27 Q20 32 28.8 25.6 M14.4 32 Q20 34.4 26 31.4"
        fill="none"
        stroke="#d6d2be"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M11.6 17.6 Q20 14.6 28.4 17 M11 24 Q20 20.6 29 23"
        fill="none"
        stroke="#6f6b5c"
        strokeWidth="1"
      />
    </>
  );
}

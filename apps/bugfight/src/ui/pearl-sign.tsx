const OUTLINE = "#1c2440";

/** The sign of the water pearl on the map: a shining drop on a round lotus leaf. For `LEVEL_ICONS`. */
export function PearlSign() {
  return (
    <>
      <path
        d="M20 5.5 C28 4.6 35.4 10.6 35 19.4 C36.4 28 29.4 35.4 20.4 34.6 C11.4 35.8 4.4 28.6 5.2 20 C4 11.6 11.4 5 20 5.5 Z"
        fill="#4d9f80"
        stroke={OUTLINE}
        strokeWidth="1.8"
      />
      <path
        d="M20 20 L20 8 M20 20 L30.4 13.4 M20 20 L32 22.6 M20 20 L26.6 31 M20 20 L14 31.4 M20 20 L8 23 M20 20 L9.4 13.6"
        fill="none"
        stroke="#a4dcae"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <circle cx="20.6" cy="20" r="9.2" fill="#4aa5e0" stroke={OUTLINE} strokeWidth="1.8" />
      <path
        d="M14.4 22.6 A7 7 0 0 0 27.4 22 Q25 26.6 20.8 26.4 Q16.6 26.2 14.4 22.6 Z"
        fill="#c8f4ff"
      />
      <ellipse
        cx="17.2"
        cy="15.8"
        rx="3.1"
        ry="1.9"
        fill="#ffffff"
        transform="rotate(-38 17.2 15.8)"
      />
    </>
  );
}

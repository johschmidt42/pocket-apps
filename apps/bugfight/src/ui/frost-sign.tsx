const OUTLINE = "#2a1608";

/** The sign of the first frost on the map: crystals of ice around a warm lantern. */
export function FrostSign() {
  return (
    <>
      <g fill="#8c9a93" stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M3 4 L12 2 L15 9 L8 14 L3 12 Z" />
        <path d="M37 4 L29 2 L26 8 L32 14 L37 12 Z" fill="#7d8a84" />
        <path d="M3 37 L3 27 L10 25 L14 32 L11 37 Z" fill="#a9b5ad" />
        <path d="M37 37 L37 27 L31 25 L26 32 L29 37 Z" />
      </g>
      <g fill="none" stroke="#c3ccc2" strokeWidth="1.2" strokeLinecap="round">
        <path d="M4.5 5.5 L11 10 M7 7.2 L7.4 4.6 M7 7.2 L4.6 9 M9 8.6 L10.4 5.4" />
        <path d="M35.5 5.5 L29 10 M33 7.2 L32.6 4.6 M33 7.2 L35.4 9 M31 8.6 L30 5" />
        <path d="M4.5 35.5 L10 29 M6.4 33.2 L5 30.4 M6.4 33.2 L9.4 34.4" />
        <path d="M35.5 35.5 L30 29 M33.6 33.2 L35 30.4 M33.6 33.2 L30.6 34.4" />
      </g>
      <g stroke={OUTLINE} strokeWidth="2.2" strokeLinejoin="round">
        <circle cx="20" cy="20" r="9.5" fill="#b3582c" />
        <path d="M20 10.5 C13 14 13 26 20 29.5 C27 26 27 14 20 10.5 Z" fill="#d57a3c" />
      </g>
      <circle cx="20" cy="20" r="3.2" fill="#4f3a26" stroke={OUTLINE} strokeWidth="1.4" />
      <ellipse
        cx="15.4"
        cy="15.2"
        rx="2.4"
        ry="1.4"
        fill="#efb482"
        transform="rotate(-40 15.4 15.2)"
      />
    </>
  );
}

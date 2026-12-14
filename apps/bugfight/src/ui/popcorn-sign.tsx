const OUTLINE = "#2b1a12";

/** One piece of popcorn: white soft lobes around a warm middle. */
const PIECE =
  "M0 -6 C3 -9 7 -6.4 5.8 -3 C9.4 -2.4 9 3 5.4 3.2 C5.4 7 0.6 7.6 -0.6 4.8 C-3.6 7.6 -7.8 4.6 -6 1.4 C-9.4 -0.6 -7.4 -5.4 -3.8 -4.4 C-3.4 -6.4 -1.4 -7.2 0 -6 Z";

/** The sign of the popcorn on the map: three pieces of popcorn over a glowing kernel. For `LEVEL_ICONS`. */
export function PopcornSign() {
  return (
    <>
      <circle cx="20" cy="31" r="8.5" fill="#ff7a2a" opacity="0.35" />
      <path
        d="M20 23.6 C24.6 25.6 26.4 30 25 34 C23.6 37.4 16.4 37.4 15 34 C13.6 30 15.4 25.6 20 23.6 Z"
        fill="#d2491c"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M17.6 29.4 Q18 27.2 19.6 26.2"
        fill="none"
        stroke="#ffd2a0"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {[
        "translate(10.4 18.6) rotate(-20) scale(0.95)",
        "translate(30 18) rotate(24) scale(0.95)",
        "translate(20 10) scale(1.2)",
      ].map((at) => (
        <g key={at} transform={at}>
          <path
            d={PIECE}
            fill="#fff8e6"
            stroke={OUTLINE}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M-2.4 -1.6 Q0 -3.4 2 -1.2 M-1 2 Q1.4 2.6 2.6 0.8"
            fill="none"
            stroke="#e2b56a"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      ))}
    </>
  );
}

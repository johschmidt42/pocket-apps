const OUTLINE = "#2a1608";

/** The sign of the candles on the map: one candle that burns, with its light. For `LEVEL_ICONS`. */
export function CandleSign() {
  return (
    <>
      <circle cx="20" cy="13" r="12" fill="#ffb52e" opacity="0.35" />
      <circle cx="20" cy="13" r="8" fill="#ffd25a" opacity="0.45" />
      <path
        d="M13 22 Q20 18.6 27 22 V33 H13 Z"
        fill="#f6ecd2"
        stroke={OUTLINE}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M16 21 V27 Q17.4 29 18.8 27 V21.4"
        fill="#fffaf0"
        stroke={OUTLINE}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M20 20.6 V16" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M20 3.4 C24.8 9 25.4 12.4 23.8 14.8 C22.2 17.4 17.8 17.4 16.2 14.8 C14.6 12.4 15.6 9 20 3.4 Z"
        fill="#ff8a1f"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M20 9 C22.4 12 22.2 15.2 20 15.4 C17.8 15.2 17.6 12 20 9 Z" fill="#fff1a8" />
      <path
        d="M7.5 32.4 H32.5 Q31 37 26 37 H14 Q9 37 7.5 32.4 Z"
        fill="#8d97aa"
        stroke={OUTLINE}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </>
  );
}

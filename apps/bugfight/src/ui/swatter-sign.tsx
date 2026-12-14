const OUTLINE = "#2b1a12";

/** The sign of the fly swatter on the map: a red swatter with its grid, and the lines of its stroke. For `LEVEL_ICONS`. */
export function SwatterSign() {
  return (
    <>
      <path d="M4 14 L8 10 M2.5 22 L6 20" stroke="#ffd83a" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M36 14 L32 10 M37.5 22 L34 20"
        stroke="#ffd83a"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M20 23 L20 38" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
      <path d="M20 23 L20 37.6" stroke="#f3efe6" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M15.5 25.5 L9.5 21.5 Q8.6 13 10 4.6 Q20 1.6 30 4.6 Q31.4 13 30.5 21.5 L24.5 25.5 Z"
        fill="#e0342b"
        stroke={OUTLINE}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {[12.6, 16.2, 19.8, 23.4].flatMap((x) =>
        [6.6, 10.6, 14.6, 18.6].map((y) => (
          <rect
            key={`${String(x)}-${String(y)}`}
            x={x}
            y={y}
            width="2.2"
            height="2.6"
            rx="0.6"
            fill="#6d120f"
          />
        )),
      )}
      <path
        d="M11.8 6 Q20 3.6 28.2 6"
        fill="none"
        stroke="#ff9a86"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </>
  );
}

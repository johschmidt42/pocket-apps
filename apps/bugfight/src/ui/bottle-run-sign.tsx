const OUTLINE = "#2b1a12";

/** The sign of the bottle run on the map: two bottles and the winding way of pollen between them. For `LEVEL_ICONS`. */
export function BottleRunSign() {
  return (
    <>
      <path
        d="M20 38 C20 31 29 29 25 21 C22 15 15 13 20 4"
        fill="none"
        stroke="#ffd83a"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeDasharray="0.1 5"
      />
      {[
        { at: "translate(9.5 19) rotate(-14)", glass: "#2c8a50" },
        { at: "translate(31 22) rotate(13)", glass: "#2a6f8c" },
      ].map(({ at, glass }) => (
        <g key={at} transform={at}>
          <path
            d="M-2.2 -16 H2.2 V-7 C2.6 -4 6.2 -3 6.2 2 V13 C6.2 15 5 16 3 16 H-3 C-5 16 -6.2 15 -6.2 13 V2 C-6.2 -3 -2.6 -4 -2.2 -7 Z"
            fill={glass}
            stroke={OUTLINE}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <rect
            x="-2.6"
            y="-16.8"
            width="5.2"
            height="4.6"
            rx="1"
            fill="#6d7cc0"
            stroke={OUTLINE}
          />
          <rect x="-5.3" y="4" width="10.6" height="7" fill="#efe6cf" />
          <circle cx="0" cy="7.4" r="1.9" fill="#7a2038" />
          <path d="M-3.6 -0.5 V2.4" stroke="#e8fbff" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

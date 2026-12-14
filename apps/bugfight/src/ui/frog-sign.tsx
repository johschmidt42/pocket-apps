const OUTLINE = "#1c2440";

/** The sign of the frog on the map: its head from above, with the tongue out. For `LEVEL_ICONS`. */
export function FrogSign() {
  return (
    <>
      <path
        d="M20 20 Q21.6 10 18.6 6"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M20 20 Q21.6 10 18.6 6"
        fill="none"
        stroke="#f2788c"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="18.4" cy="5.2" r="3" fill="#f79aa9" stroke={OUTLINE} strokeWidth="1.5" />
      <path
        d="M20 13.4 C29 13.4 36.4 20.6 35.6 28 C34.8 34.8 28 37.2 20 37.2 C12 37.2 5.2 34.8 4.4 28 C3.6 20.6 11 13.4 20 13.4 Z"
        fill="#6fb83a"
        stroke={OUTLINE}
        strokeWidth="1.8"
      />
      <path
        d="M8.6 24 Q20 13.6 31.4 24"
        fill="none"
        stroke="#3f7f2a"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {[10.2, 29.8].map((x) => (
        <g key={x}>
          <circle cx={x} cy="21.6" r="5.4" fill="#8fd04e" stroke={OUTLINE} strokeWidth="1.7" />
          <circle cx={x} cy="21" r="3.4" fill="#ffd83a" />
          <ellipse cx={x} cy="21" rx="2.7" ry="1.3" fill="#10131c" />
        </g>
      ))}
      <path
        d="M13 31.4 Q20 34.4 27 31.4"
        fill="none"
        stroke="#b9e87a"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </>
  );
}

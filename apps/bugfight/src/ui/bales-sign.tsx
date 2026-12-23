const OUTLINE = "#2a1608";

/**
 * The sign of the rolling bales on the map: a round bale of straw that rolls to the left, with the lines of the storm
 * behind it. For `LEVEL_ICONS`.
 */
export function BalesSign() {
  return (
    <>
      <path
        d="M31 10 H40 M33 18 H42 M31 27 H40"
        fill="none"
        stroke="#cbb98a"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse cx="18" cy="34" rx="14" ry="3" fill={OUTLINE} opacity="0.3" />
      <circle cx="18" cy="19" r="14.5" fill="#d2a850" stroke={OUTLINE} strokeWidth="1.6" />
      <path
        d="M18 19 C20 16 23.5 18 22.6 21.4 C21.4 25.4 14.8 26 12.4 21.6 C9.6 16 14.4 9.8 20.4 10.4 C27.4 11.2 30 18.4 27.6 24"
        fill="none"
        stroke="#7c5722"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M6.6 14 L3 11.4 M8 28 L4.6 30.8 M14 32.4 L12.6 36"
        fill="none"
        stroke="#d2a850"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <ellipse
        cx="12.6"
        cy="11.6"
        rx="3.6"
        ry="1.8"
        fill="#f2dc9a"
        transform="rotate(-38 12.6 11.6)"
      />
    </>
  );
}

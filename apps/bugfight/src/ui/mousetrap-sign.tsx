const OUTLINE = "#1c2440";

/** The sign of the mousetraps on the map: one trap from above, with its cheese. For `LEVEL_ICONS`. */
export function MousetrapSign() {
  return (
    <g transform="rotate(-14 20 20)">
      <rect x="8" y="4" width="24" height="32" rx="2.4" fill="#c99a5e" />
      <path d="M13 5.5 V34.5 M20.5 5.5 V34.5 M27 5.5 V34.5" stroke="#a87a42" strokeWidth="1" />
      <rect
        x="8"
        y="4"
        width="24"
        height="32"
        rx="2.4"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="1.8"
      />
      <path
        d="M11.5 21 V33 H28.5 V21"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 21 V33 H28.5 V21"
        fill="none"
        stroke="#cfd6e2"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect
        x="10"
        y="18.4"
        width="20"
        height="4.6"
        rx="2.3"
        fill="#8d97aa"
        stroke={OUTLINE}
        strokeWidth="1.5"
      />
      <path d="M14 18.8 V22.6 M18 18.8 V22.6 M22 18.8 V22.6 M26 18.8 V22.6" stroke={OUTLINE} />
      <path
        d="M14 14.6 L20.4 6.8 L27 14.6 Z"
        fill="#ffd25a"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="12.6" r="1.2" fill="#d99a24" />
      <circle cx="22.4" cy="11.4" r="1.1" fill="#d99a24" />
    </g>
  );
}

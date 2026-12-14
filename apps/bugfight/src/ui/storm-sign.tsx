const OUTLINE = "#1c2440";

/** The sign of the thunderstorm on the map: a dark cloud with a flash of lightning. For `LEVEL_ICONS`. */
export function StormSign() {
  return (
    <>
      <path
        d="M9 25.4 L6.6 31.4 M14.4 26 L12.4 31 M32 25.4 L29.8 31 M35.4 23.6 L33.6 28"
        stroke="#8fd0f2"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M9.6 25 C4.6 25 2.6 20.6 4.6 17 C5.6 14.8 7.8 13.8 10 14 C10.4 8.4 14.8 4.6 20 4.8 C24.6 4.8 28 7.4 29.2 11.4 C34 11 37.6 14.4 37.2 18.8 C36.8 22.8 34 25 30.4 25 Z"
        fill="#56648c"
        stroke={OUTLINE}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M11.6 13.4 Q13.6 8.2 19.4 7.6"
        fill="none"
        stroke="#a9b6da"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M22.4 17.4 L13.8 28.4 L19.2 28.4 L16 38 L27 25.4 L21.4 25.4 L25.4 17.4 Z"
        fill="#ffe24a"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </>
  );
}

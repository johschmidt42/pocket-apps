const OUTLINE = "#0e1222";

/** The sign of the coal chute on the map: a lump of coal that breaks, with a fern in the stone. For `LEVEL_ICONS`. */
export function CoalSign() {
  return (
    <>
      <path
        d="M9 12 L20 5.5 L31.5 11 L35 22.5 L27.5 33 L14 34.5 L5 24.5 Z"
        fill="#3c4663"
        stroke={OUTLINE}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M9 12 L20 5.5 L31.5 11 L19 15.5 Z" fill="#7683a8" />
      <path d="M31.5 11 L35 22.5 L26 22.5 L19 15.5 Z" fill="#56618a" />
      <path d="M9 12 L19 15.5 L14 26 L5 24.5 Z" fill="#4a5578" />
      <path d="M14 26 L26 22.5 L27.5 33 L14 34.5 Z" fill="#2c3450" />
      <path
        d="M16.6 29 Q20 23 22.4 16.6 M18.2 26 L14.8 24 M19.4 23.6 L16.4 21 M20.6 21 L18.4 18.6 M18.8 26 L22.6 26.4 M20 23.4 L23.8 23 M21.2 20.6 L24.4 19.6"
        fill="none"
        stroke="#e8e2cc"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M31 4 L36 6 L34 9.6 Z M4 33 L8.6 33.6 L6.4 37 Z"
        fill="#56618a"
        stroke={OUTLINE}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </>
  );
}

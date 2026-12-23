const OUTLINE = "#2a1608";

/**
 * The sign of the harvester on the map, from above: its wide header with the reel in front, the red body with the cab, and
 * the tank full of seeds. For `LEVEL_ICONS`.
 */
export function HarvesterSign() {
  return (
    <>
      <rect
        x="11"
        y="11"
        width="18"
        height="25"
        rx="3"
        fill="#a33a26"
        stroke={OUTLINE}
        strokeWidth="1.5"
      />
      <rect
        x="7.5"
        y="16"
        width="4"
        height="10"
        rx="1.8"
        fill="#3a2f28"
        stroke={OUTLINE}
        strokeWidth="1.2"
      />
      <rect
        x="28.5"
        y="16"
        width="4"
        height="10"
        rx="1.8"
        fill="#3a2f28"
        stroke={OUTLINE}
        strokeWidth="1.2"
      />
      <rect
        x="14"
        y="13"
        width="12"
        height="6.5"
        rx="2.4"
        fill="#dfe6cf"
        stroke={OUTLINE}
        strokeWidth="1.2"
      />
      <rect
        x="14"
        y="22.5"
        width="12"
        height="10"
        rx="1.6"
        fill="#d9a23e"
        stroke={OUTLINE}
        strokeWidth="1.2"
      />
      <path
        d="M16.5 25.5 h1.6 M20 24.6 h1.6 M23 26 h1.4 M17.4 28.6 h1.6 M21 28 h1.6 M18.8 31 h1.6 M23 30.6 h1.2"
        stroke="#5a3a14"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <rect
        x="2.5"
        y="4.5"
        width="35"
        height="7"
        rx="1.8"
        fill="#7c2a1a"
        stroke={OUTLINE}
        strokeWidth="1.5"
      />
      <path
        d="M4.5 6.6 H35.5 M4.5 9.4 H35.5"
        stroke="#ecd79a"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M5 4.4 V2 M10 4.4 V2 M15 4.4 V2 M20 4.4 V2 M25 4.4 V2 M30 4.4 V2 M35 4.4 V2"
        stroke="#8c8278"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </>
  );
}

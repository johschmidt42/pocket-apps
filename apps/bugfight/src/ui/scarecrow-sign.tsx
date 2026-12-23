const OUTLINE = "#2a170c";

/** The sign of "The Scarecrow" on the map: its straw hat from above, with its two arms and the straw at their ends. For `LEVEL_ICONS`. */
export function ScarecrowSign() {
  return (
    <>
      <path
        d="M2.6 17 L0.8 14.6 M2.6 19.4 L0.2 19.4 M2.6 21.8 L0.8 24.4 M37.4 17 L39.2 14.6 M37.4 19.4 L39.8 19.4 M37.4 21.8 L39.2 24.4"
        fill="none"
        stroke="#d9b45a"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M2.4 15.4 L37.6 15.4 L36.4 19.4 L37.6 23.6 L2.4 23.6 L3.6 19.4 Z"
        fill="#5a4a63"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M28 16.6 h4.4 v4.4 h-4.4 Z" fill="#a8482e" stroke="#e6d2ad" strokeWidth="0.7" />
      <circle cx="20" cy="19.6" r="13" fill="#d2a75c" stroke={OUTLINE} strokeWidth="1.6" />
      <circle cx="20" cy="19.6" r="10.6" fill="none" stroke="#a87f3e" strokeWidth="0.9" />
      <circle cx="20" cy="19.6" r="7.2" fill="#7a2f22" stroke={OUTLINE} strokeWidth="1.2" />
      <circle cx="19.4" cy="19" r="5.8" fill="#e0bb72" />
      <path
        d="M16.4 17.6 Q18.4 14.8 21.6 15.6"
        fill="none"
        stroke="#fbe6b4"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path d="M24 13 Q30 6 34.6 5.4 Q32.6 11 25.4 14.6 Z" fill="#2b2530" />
    </>
  );
}

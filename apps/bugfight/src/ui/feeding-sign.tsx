const OUTLINE = "#1c2410";

/**
 * The sign of "Feeding Time" on the map: an open Venus flytrap from above, with its red inside and its teeth, and a
 * fungus gnat that flies into it. For `LEVEL_ICONS`.
 */
export function FeedingSign() {
  return (
    <>
      <path
        d="M20 36 Q6 34 4.4 20 Q4 12 9 8 Q14 14 20 15 Z"
        fill="#7aa23c"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M20 36 Q34 34 35.6 20 Q36 12 31 8 Q26 14 20 15 Z"
        fill="#7aa23c"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M20 33 Q9 31 8.4 20 Q8.6 15 11 12 Q15 16 20 17.4 Z" fill="#c8423a" />
      <path d="M20 33 Q31 31 31.6 20 Q31.4 15 29 12 Q25 16 20 17.4 Z" fill="#c8423a" />
      <path d="M20 17.4 V33" stroke="#8a2420" strokeWidth="1.2" />
      <path
        d="M9 8 L6.4 4.6 M11.4 10.4 L9.8 6 M14 12.6 L13.4 8.2 M31 8 L33.6 4.6 M28.6 10.4 L30.2 6 M26 12.6 L26.6 8.2"
        stroke="#dfe8a8"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <ellipse cx="20" cy="9" rx="1.6" ry="2.6" fill="#3a3028" stroke={OUTLINE} strokeWidth="0.8" />
      <ellipse cx="17.6" cy="7.6" rx="2.2" ry="1.1" fill="#e8eef4" opacity="0.85" />
      <ellipse cx="22.4" cy="7.6" rx="2.2" ry="1.1" fill="#e8eef4" opacity="0.85" />
    </>
  );
}

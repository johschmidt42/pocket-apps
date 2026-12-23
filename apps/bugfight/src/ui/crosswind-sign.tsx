/**
 * The sign of "Crosswind" on the map: three gusts that blow from the right to the left, with a leaf in them. In this level,
 * the enemies come from the right. For `LEVEL_ICONS`.
 */
export function CrosswindSign() {
  return (
    <>
      <path
        d="M38 12 H14 Q7.6 12 7.6 7.4 Q7.6 3.6 11.2 3.6 Q14.2 3.6 14.2 6.4 M38 20 H4 M38 28 H11 Q4.8 28 4.8 32.6 Q4.8 36.4 8.4 36.4 Q11.4 36.4 11.4 33.6"
        fill="none"
        stroke="#1d1810"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M38 12 H14 Q7.6 12 7.6 7.4 Q7.6 3.6 11.2 3.6 Q14.2 3.6 14.2 6.4 M38 20 H4 M38 28 H11 Q4.8 28 4.8 32.6 Q4.8 36.4 8.4 36.4 Q11.4 36.4 11.4 33.6"
        fill="none"
        stroke="#f1e6c8"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M17 20 Q22 12.6 31 15.6 Q28.6 25 17 20 Z"
        fill="#c98a2e"
        stroke="#1d1810"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M18 19.8 Q23.6 18.4 29.4 16.4" fill="none" stroke="#7a4e16" strokeWidth="1" />
    </>
  );
}

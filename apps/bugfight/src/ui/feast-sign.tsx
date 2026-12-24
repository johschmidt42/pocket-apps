const OUTLINE = "#2a1608";

/** The sign of "The Last Feast" on the map: a half pear with bites at its edge, and a leaf under it. For `LEVEL_ICONS`. */
export function FeastSign() {
  return (
    <>
      <path
        d="M4 31 C6 18 16 9 35 6 C36.6 22 28 35 12 36 C8.6 36 5.4 34.6 4 31 Z"
        fill="#a4502c"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M5 32 C13 26 23 17 34 7" fill="none" stroke="#6e3019" strokeWidth="1.3" />
      <path
        d="M21.6 6.4 C25.6 7 26 11 26 14 C26.6 18.6 32 20.6 32 26.8 C32 33 27 36.4 21 36.4 C18.4 36.4 17.6 33.8 15 33.6 C12.6 33.4 12.4 30.4 10.4 29 C8.6 24.4 12.8 19.6 15 15.6 C16.4 12.4 17.4 6.4 21.6 6.4 Z"
        fill="#b9a552"
        stroke={OUTLINE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M21.6 11 C23.6 13 22.8 17 25 20 C28 24 28.6 27 26.4 30 C23.4 33 18.6 31.4 16.4 28.6 C14 25 17.4 20.4 19 16.6 C19.8 14 20 11.6 21.6 11 Z"
        fill="#e0cf96"
      />
      <ellipse cx="20.6" cy="26" rx="1.5" ry="2.6" fill={OUTLINE} />
      <ellipse cx="24" cy="25.4" rx="1.4" ry="2.4" fill={OUTLINE} />
      <path
        d="M21.6 6.4 C21.4 4.4 22.4 2.8 24 2"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </>
  );
}

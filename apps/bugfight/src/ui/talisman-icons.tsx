import type { ReactNode } from "react";
import type { Talisman } from "../content/talismans.ts";

// The icons of the talismans, in a box of 40 by 40 units: the things of the workbench (`src/models/talismans.ts`) drawn
// flat, with the dark outline of the other icons.

const OUTLINE = "#1a0d10";
const THREAD = "#c8323a";

/** The loop of red thread at the top of a talisman. */
const loop = <circle cx="20" cy="5.5" r="3" fill="none" stroke={THREAD} strokeWidth="2" />;

const pouch = (
  <>
    {loop}
    <path
      d="M14 14 Q4 24 9 33 Q20 40 31 33 Q36 24 26 14 Z"
      fill="#7d9a3c"
      stroke={OUTLINE}
      strokeWidth="2"
    />
    <circle cx="16" cy="11" r="3" fill="#ffd23a" />
    <circle cx="21" cy="10" r="3" fill="#ffd23a" />
    <circle cx="25" cy="12" r="2.6" fill="#ffd23a" />
    <path d="M13 15 H27" stroke={THREAD} strokeWidth="2.6" strokeLinecap="round" />
    <path
      d="M12 23 Q11 27 13 30"
      fill="none"
      stroke="#c3dc82"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </>
);

const acorn = (
  <>
    <path
      d="M20 10 Q21 5 25 4"
      fill="none"
      stroke="#5f3c18"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M4 27 Q5 9 20 9 Q35 9 36 27 Z"
      fill="#a8753a"
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M9 24 q3 -5 6 0 q3 -5 6 0 q3 -5 6 0 q2 -4 5 0 M11 18 q3 -5 6 0 q3 -5 6 0 q3 -5 6 0 M16 13.5 q3 -4 7 0"
      fill="none"
      stroke="#5f3c18"
      strokeWidth="1.6"
    />
    <rect
      x="2.5"
      y="26"
      width="35"
      height="6.5"
      rx="3.2"
      fill="#7a4e22"
      stroke={OUTLINE}
      strokeWidth="2"
    />
  </>
);

const amber = (
  <>
    {loop}
    <path
      d="M20 9 Q33 20 30 29 Q27 37 20 37 Q13 37 10 29 Q7 20 20 9 Z"
      fill="#f0951a"
      stroke={OUTLINE}
      strokeWidth="2"
    />
    <path
      d="M14.5 21 Q12.5 25 13.5 29"
      fill="none"
      stroke="#ffe0a0"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M22 22 V30 M18 25 L26 28 M18 29 L26 24"
      stroke="#3a1c08"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </>
);

const wing = (
  <>
    <ellipse
      cx="13"
      cy="17"
      rx="5.6"
      ry="14"
      transform="rotate(-22 13 17)"
      fill="#8fe0f5"
      stroke={OUTLINE}
      strokeWidth="2"
    />
    <ellipse
      cx="27"
      cy="17"
      rx="5.6"
      ry="14"
      transform="rotate(22 27 17)"
      fill="#8fe0f5"
      stroke={OUTLINE}
      strokeWidth="2"
    />
    <path d="M18 30 L9 7 M22 30 L31 7" stroke="#2b6d8c" strokeWidth="1.4" />
    <circle cx="20" cy="32" r="4.4" fill={THREAD} stroke={OUTLINE} strokeWidth="1.8" />
  </>
);

const clover = (
  <>
    <path
      d="M20 20 Q23 30 18 38"
      fill="none"
      stroke="#3b6f1f"
      strokeWidth="3"
      strokeLinecap="round"
    />
    {[0, 90, 180, 270].map((turn) => (
      <path
        key={turn}
        d="M20 19 C9 13 12 2 20 8 C28 2 31 13 20 19 Z"
        transform={`rotate(${String(turn + 45)} 20 19)`}
        fill="#5fb135"
        stroke={OUTLINE}
        strokeWidth="1.8"
      />
    ))}
    <circle cx="20" cy="19" r="2.2" fill="#b9e67c" />
  </>
);

const jelly = (
  <>
    {loop}
    <path d="M9 17 L12 35 H28 L31 17 Z" fill="#d98a1e" stroke={OUTLINE} strokeWidth="2" />
    <path
      d="M8 17 Q10 9 20 9 Q30 9 32 17 Q31 20 28 19 V26 Q26 29 24.5 26 V20 H18 V23 Q16 26 14 23 V19 Q9 20 8 17 Z"
      fill="#fff2c4"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M14 14 Q16 11.5 20 11.5"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </>
);

const horn = (
  <>
    <path
      d="M11 34 Q10 20 20 12 L17 4 L24 9 L31 5 L28 13 Q21 20 25 34 Z"
      fill="#3a2430"
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 29 Q15 21 21 15"
      fill="none"
      stroke="#9b7c8d"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <rect
      x="8"
      y="31"
      width="20"
      height="6"
      rx="2"
      fill="#d39a2f"
      stroke={OUTLINE}
      strokeWidth="2"
    />
  </>
);

export const TALISMAN_ICONS: Record<Talisman, ReactNode> = {
  pouch,
  acorn,
  amber,
  wing,
  clover,
  jelly,
  horn,
};

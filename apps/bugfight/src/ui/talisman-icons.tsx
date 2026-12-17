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

const maple = (
  <>
    {loop}
    <path
      d="M13 27 Q18 12 34 9 Q39 20 30 28 Q24 33 17 33 Z"
      fill="#ffd98a"
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M17 26 Q22 15 33 11 M22 20 Q27 23 28 28 M27 15 Q32 18 33 23 M19 25 Q22 27 23 31"
      fill="none"
      stroke="#a86420"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <ellipse
      cx="13"
      cy="30"
      rx="7"
      ry="6"
      transform="rotate(-30 13 30)"
      fill="#8fb23c"
      stroke={OUTLINE}
      strokeWidth="2"
    />
    <ellipse cx="11.5" cy="28.5" rx="2.4" ry="1.6" fill="#dcf09a" />
  </>
);

const nettle = (
  <>
    {loop}
    <path
      d="M20 9 L24 14 L28 15 L28 20 L32 23 L29 27 L29 32 L24 33 L20 38 L16 33 L11 32 L11 27 L8 23 L12 20 L12 15 L16 14 Z"
      fill="#4f9a34"
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M20 12 V35 M20 20 L26 17 M20 20 L14 17 M20 27 L27 24 M20 27 L13 24"
      fill="none"
      stroke="#c2ea7a"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M33 14 L36 11 M34.5 25 L38 25.5 M7 14 L4 11 M5.5 25 L2 25.5"
      stroke="#d8ff8a"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </>
);

const pearl = (
  <>
    {loop}
    <path
      d="M4 20 Q6 8 20 8 Q34 8 36 20 Q28 25 20 25 Q12 25 4 20 Z"
      fill="#4a4a34"
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M7 19.5 Q10 12 20 12 Q30 12 33 19.5 Q26 23 20 23 Q14 23 7 19.5 Z" fill="#d5dcf0" />
    <path
      d="M3 23 Q10 20 20 20 Q30 20 37 23 Q34 37 20 37 Q6 37 3 23 Z"
      fill="#5b593c"
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M6.5 24.5 Q20 20 33.5 24.5 Q30 33 20 33 Q10 33 6.5 24.5 Z" fill="#eef1fb" />
    <circle cx="20" cy="23" r="7" fill="#fbf9ff" stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M24 27 A5.4 5.4 0 0 1 17 27.6" fill="none" stroke="#c9c2e6" strokeWidth="1.8" />
    <circle cx="17.6" cy="20.4" r="1.9" fill="#ffffff" />
  </>
);

const airbell = (
  <>
    {loop}
    <path
      d="M6 38 Q3 24 7 12 M6 30 L2 26 M6 22 L2 18 M34 38 Q37 24 33 12 M34 30 L38 26 M34 22 L38 18"
      fill="none"
      stroke="#3f8a4c"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <ellipse
      cx="20"
      cy="23.5"
      rx="12.5"
      ry="13.5"
      fill="#8fd6f2"
      stroke={OUTLINE}
      strokeWidth="2"
    />
    <path
      d="M8.5 18 Q20 24 31.5 18 M8.5 29 Q20 35 31.5 29 M14 11.6 Q10 23 14 35.4 M26 11.6 Q30 23 26 35.4"
      fill="none"
      stroke="#f2fbff"
      strokeWidth="1.1"
    />
    <path
      d="M12 21 Q12 15.5 17 13.8"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </>
);

const key = (
  <>
    {loop}
    <g transform="rotate(38 20 22)">
      <path
        d="M20 18 V38 M20 31 H27 M20 36.5 H28.5"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M20 18 V38 M20 31 H27 M20 36.5 H28.5"
        fill="none"
        stroke="#d9a441"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {[
        [14.6, 14],
        [25.4, 14],
        [20, 7.4],
      ].map(([cx, cy]) => (
        <g key={`${String(cx)}-${String(cy)}`} fill="none">
          <circle cx={cx} cy={cy} r="4.4" stroke={OUTLINE} strokeWidth="6" />
          <circle cx={cx} cy={cy} r="4.4" stroke="#e9bb62" strokeWidth="2.8" />
        </g>
      ))}
    </g>
  </>
);

const rubber = (
  <>
    {loop}
    <path
      d="M10 31 Q4 34 3 39 Q10 39 14 35 Z"
      fill="#e2542c"
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <circle cx="18" cy="24" r="11" fill="none" stroke={OUTLINE} strokeWidth="9" />
    <circle cx="18" cy="24" r="11" fill="none" stroke="#e2542c" strokeWidth="5.4" />
    <path
      d="M9.5 19.5 A9.6 9.6 0 0 1 17 14.4"
      fill="none"
      stroke="#ffb090"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M32 25 L37 19"
      stroke="#ffe9a8"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeDasharray="2.5 3.4"
    />
    <ellipse
      cx="34.5"
      cy="10.5"
      rx="3.8"
      ry="4.8"
      transform="rotate(30 34.5 10.5)"
      fill="#f3d39a"
      stroke={OUTLINE}
      strokeWidth="1.8"
    />
  </>
);

const cherries = (
  <>
    {loop}
    <path
      d="M20 9 Q16 16 11 24 M20 9 Q24 17 28 25"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="4"
      strokeLinecap="round"
    />
    <path
      d="M20 9 Q16 16 11 24 M20 9 Q24 17 28 25"
      fill="none"
      stroke="#6b8a2a"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M21 10 Q28 6 33 10 Q27 14 21 10 Z"
      fill="#5f9a34"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="11" cy="29" r="7" fill="#c4182c" stroke={OUTLINE} strokeWidth="2" />
    <circle cx="28" cy="30" r="7" fill="#c4182c" stroke={OUTLINE} strokeWidth="2" />
    <ellipse cx="8.6" cy="26.4" rx="2" ry="1.4" fill="#ff9a9a" />
    <ellipse cx="25.6" cy="27.4" rx="2" ry="1.4" fill="#ff9a9a" />
  </>
);

const honeycomb = (
  <>
    {loop}
    {(
      [
        [20, 22],
        [13, 18],
        [27, 18],
        [13, 26],
        [27, 26],
        [20, 14],
        [20, 30],
      ] as const
    ).map(([x, y]) => (
      <path
        key={`${String(x)}-${String(y)}`}
        d={`M${String(x - 4)} ${String(y)} L${String(x - 2)} ${String(y - 3.5)} L${String(x + 2)} ${String(y - 3.5)} L${String(x + 4)} ${String(y)} L${String(x + 2)} ${String(y + 3.5)} L${String(x - 2)} ${String(y + 3.5)} Z`}
        fill="#f2b33a"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    ))}
    <circle cx="20" cy="22" r="1.8" fill="#ffe28a" />
    <path
      d="M27 29 Q28 34 27 36 Q25 34 27 29 Z"
      fill="#f0a020"
      stroke={OUTLINE}
      strokeWidth="1.2"
    />
  </>
);

const sting = (
  <>
    {loop}
    <ellipse cx="20" cy="15" rx="7" ry="6" fill="#f2c230" stroke={OUTLINE} strokeWidth="2" />
    <path d="M14 15 Q20 18 26 15" fill="none" stroke={OUTLINE} strokeWidth="2.4" />
    <path d="M16 11 Q20 13 24 11" fill="none" stroke={OUTLINE} strokeWidth="2" />
    <path
      d="M16 19 L20 37 L24 19 Z"
      fill="#3a2a1a"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M18.6 22 L20 30" stroke="#9a8060" strokeWidth="1" strokeLinecap="round" />
  </>
);

const cocoon = (
  <>
    {loop}
    <ellipse cx="20" cy="23" rx="8.5" ry="13" fill="#f1ede0" stroke={OUTLINE} strokeWidth="2" />
    <path
      d="M12.5 17 Q20 21 27.5 16 M11.8 23 Q20 27 28.2 22 M12.5 29 Q20 33 27.5 28"
      fill="none"
      stroke="#c9bfa4"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <ellipse cx="16.5" cy="17" rx="2" ry="3.5" fill="#ffffff" opacity="0.8" />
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
  maple,
  nettle,
  pearl,
  airbell,
  key,
  rubber,
  cherries,
  honeycomb,
  sting,
  cocoon,
};

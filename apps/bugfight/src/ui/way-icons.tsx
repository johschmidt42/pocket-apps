import type { ReactNode } from "react";
import type { ForkWay, SeedPart } from "../content/forks.ts";

// The icons of the parts of the "Kernspucker" on the parts screen of the free play, in a box of 40 by 40 units: the
// stones, the barrels, the drums and the attachments drawn flat, with the dark outline of the other icons.

const OUTLINE = "#1a0d10";
const BRASS = "#d39a2f";
const DARK_BRASS = "#8a5a1c";
const IRON = "#4a4f5c";
const STONE = "#f3d39a";
const GRAY = "#8f8778";

/** A stone of the "Kernspucker" at this place, with a glint. */
function stone(x: number, y: number, r: number, fill = STONE): ReactNode {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={r * 1.2} fill={fill} stroke={OUTLINE} strokeWidth="2" />
      <circle cx={x - r * 0.35} cy={y - r * 0.45} r={r * 0.3} fill="#ffffff" fillOpacity="0.8" />
    </g>
  );
}

/** A barrel seen from above: a brass tube with a ring at its mouth. */
function tube(x: number, top: number, bottom: number): ReactNode {
  return (
    <g>
      <rect
        x={x - 4}
        y={top}
        width="8"
        height={bottom - top}
        rx="2.5"
        fill={BRASS}
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <rect x={x - 5} y={top - 1} width="10" height="4" rx="1.5" fill={DARK_BRASS} />
      <path
        d={`M${String(x - 1.5)} ${String(top + 5)} V${String(bottom - 3)}`}
        stroke="#ffe3a0"
        strokeWidth="1.4"
      />
    </g>
  );
}

/** A drum seen from the front: a brass disk with six holes for the stones. */
function drum(stones: readonly string[]): ReactNode {
  return (
    <g>
      <circle cx="20" cy="21" r="14" fill={BRASS} stroke={OUTLINE} strokeWidth="2" />
      {stones.map((fill, index) => {
        const angle = (index / 6) * Math.PI * 2;
        return (
          <circle
            key={angle}
            cx={(20 + Math.sin(angle) * 8.5).toFixed(2)}
            cy={(21 - Math.cos(angle) * 8.5).toFixed(2)}
            r="3.3"
            fill={fill}
            stroke={OUTLINE}
            strokeWidth="1.2"
          />
        );
      })}
      <circle cx="20" cy="21" r="2.6" fill={DARK_BRASS} stroke={OUTLINE} strokeWidth="1.2" />
    </g>
  );
}

const SIX_STONES = [STONE, STONE, STONE, STONE, STONE, STONE];

/** The guard of the trigger: a ring of brass on a dark grip, with the iron hook in it. `lean` turns the hook. */
function triggerGuard(lean: number): ReactNode {
  return (
    <g>
      <circle cx="20" cy="25" r="10" fill="none" stroke={OUTLINE} strokeWidth="6.4" />
      <circle cx="20" cy="25" r="10" fill="none" stroke={BRASS} strokeWidth="3.4" />
      <rect
        x="5"
        y="11"
        width="30"
        height="7"
        rx="3.5"
        fill="#7a4a22"
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <path
        d="M20 17 Q22 23 18 28"
        transform={`rotate(${String(lean)} 20 17)`}
        fill="none"
        stroke={IRON}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Dauerfeuer: the trigger and a row of stones close behind each other, with an amber light on the grip. */
const RAPID_ICON = (
  <>
    {triggerGuard(-10)}
    <rect x="13" y="12.6" width="14" height="3.8" rx="1.9" fill="#ff8a2a" />
    {stone(8, 5.5, 3)}
    {stone(16, 5.5, 3)}
    {stone(24, 5.5, 3)}
    {stone(32, 5.5, 3)}
  </>
);

/** Spannschuss: the trigger pulled back, one big stone, and the star of light. */
const DRAWN_ICON = (
  <>
    {triggerGuard(38)}
    {stone(17, 8, 6)}
    <path
      d="M31 1 L32.4 5.6 L37 7 L32.4 8.4 L31 13 L29.6 8.4 L25 7 L29.6 5.6 Z"
      fill="#fff6dc"
      stroke={OUTLINE}
      strokeWidth="1"
    />
  </>
);

/** The icon of the way of each part before its fork. */
export const BASE_ICONS: Record<SeedPart, ReactNode> = {
  core: stone(20, 20, 9),
  coat: (
    <>
      {stone(20, 21, 9)}
      <circle
        cx="20"
        cy="21"
        r="15"
        fill="none"
        stroke={GRAY}
        strokeWidth="2"
        strokeDasharray="4 4"
      />
    </>
  ),
  barrel: tube(20, 6, 34),
  drum: drum(SIX_STONES),
  top: (
    <>
      {tube(20, 10, 36)}
      <path d="M11 6 L29 6" stroke={GRAY} strokeWidth="2" strokeDasharray="3 3" />
    </>
  ),
  trigger: triggerGuard(0),
};

/** The icon of each way of a fork. */
export const WAY_ICONS: Record<ForkWay, ReactNode> = {
  // The stone flies through a line of an enemy and on.
  pierce: (
    <>
      <path d="M20 37 V4" stroke="#fff2c4" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 18 H32" stroke="#7a2a20" strokeWidth="3.4" strokeLinecap="round" />
      {stone(20, 26, 6.5)}
      {stone(20, 8, 4.5)}
    </>
  ),
  // The stone bursts into splinters.
  split: (
    <>
      {stone(20, 28, 7)}
      <path d="M17 18 L10 7 M23 18 L30 7 M20 17 V5" stroke="#fff2c4" strokeWidth="2" />
      <path
        d="M8 8 l4 -3 l2 4 z M28 5 l4 3 l-3 3 z M18 5 l3 -3 l2 3 z"
        fill={STONE}
        stroke={OUTLINE}
        strokeWidth="1.4"
      />
    </>
  ),
  // A stone in flames.
  chili: (
    <>
      <path
        d="M20 4 Q28 12 30 20 Q33 32 20 37 Q7 32 10 20 Q12 12 20 4 Z"
        fill="#ff5a1f"
        stroke={OUTLINE}
        strokeWidth="2"
      />
      <path d="M20 12 Q25 18 26 24 Q27 32 20 34 Q13 32 14 24 Q15 18 20 12 Z" fill="#ffc24a" />
      {stone(20, 27, 5.5)}
    </>
  ),
  // A stone with drops of golden resin.
  resin: (
    <>
      {stone(20, 17, 9, "#f2a52a")}
      <path
        d="M13 24 Q12 30 14 33 Q16 30 15 25 Z M25 25 Q24 32 27 36 Q29 31 27 25 Z"
        fill="#e8921a"
        stroke={OUTLINE}
        strokeWidth="1.4"
      />
      <path
        d="M15 12 Q18 9 22 10"
        fill="none"
        stroke="#ffe8a0"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  double: (
    <>
      {tube(13, 6, 34)}
      {tube(27, 6, 34)}
      <rect
        x="9"
        y="27"
        width="22"
        height="4"
        rx="2"
        fill={IRON}
        stroke={OUTLINE}
        strokeWidth="1.4"
      />
    </>
  ),
  long: (
    <>
      {tube(20, 2, 38)}
      <rect x="15" y="17" width="10" height="3.5" rx="1.5" fill={IRON} />
    </>
  ),
  // The drum with an arrow round it: the stones come back.
  refill: (
    <>
      {drum(SIX_STONES)}
      <path
        d="M33 11 A15 15 0 0 1 35 25"
        fill="none"
        stroke="#6fd36a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M31 9 L37 9 L35 15 Z" fill="#6fd36a" stroke={OUTLINE} strokeWidth="1" />
    </>
  ),
  // The drum with red blast stones at its end.
  finale: drum([STONE, STONE, STONE, STONE, "#ff3a1f", "#ff3a1f"]),
  // The fan: two small nozzles that lean out on a blue fan.
  fan: (
    <>
      <path
        d="M20 30 L4 10 Q20 2 36 10 Z"
        fill="#4fb0cf"
        stroke={OUTLINE}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M20 30 L12 7 M20 30 L28 7 M20 30 V4" stroke="#2c6f86" strokeWidth="1.4" />
      {tube(20, 14, 38)}
      {stone(8, 6, 3)}
      {stone(32, 6, 3)}
    </>
  ),
  // The sight: a wide notch of brass across the barrel, and a small red bead between its posts.
  sight: (
    <>
      {tube(20, 4, 38)}
      <path
        d="M8 11 V28 H32 V11"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 11 V28 H32 V11"
        fill="none"
        stroke={BRASS}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M20 26 V14" stroke={DARK_BRASS} strokeWidth="2.4" />
      <circle cx="20" cy="12" r="3.2" fill="#d3261c" stroke={OUTLINE} strokeWidth="1.2" />
    </>
  ),
  rapid: RAPID_ICON,
  drawn: DRAWN_ICON,
};

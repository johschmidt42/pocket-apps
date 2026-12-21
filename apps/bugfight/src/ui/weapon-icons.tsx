import type { ReactNode } from "react";
import type { PrimaryWeapon, SpecialWeapon } from "../content/weapons.ts";

// The icons of the weapons on the setup screen, in a box of 40 by 40 units, with the colors of the weapons on Seven
// (`src/models/seven.ts`) and the dark outline of the cockpit icons.

const OUTLINE = "#1a0d10";
/** The teal of the mechanic, who made the silk bomb and the whirl spring. */
const TEAL = "#17a59c";
const BRASS = "#d39a2f";
const GLASS = "#9fe3ff";
const GUNMETAL = "#4a4f5c";
const STONE = "#f3d39a";

/** The outline of a used charge: pale, as a lost spot of the ladybug. */
const PALE = "#6f8075";

/** The points of the spiky chestnut shell: a star with 14 spines. */
const SHELL = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * 2 * Math.PI;
  const radius = index % 2 === 0 ? 18.5 : 13.5;
  return `${(20 + radius * Math.sin(angle)).toFixed(1)},${(20 - radius * Math.cos(angle)).toFixed(1)}`;
}).join(" ");

/** The places of the 6 chambers of the drum. */
const CHAMBERS = Array.from({ length: 6 }, (_, index) => {
  const angle = (index / 6) * 2 * Math.PI;
  return { x: 20 + 8.6 * Math.sin(angle), y: 20 - 8.6 * Math.cos(angle) };
});

/** The burning glass: the glass in its brass ring on a brass arm with a leather grip, and a hot spark of the sun. */
const lens = (
  <>
    <path d="M25.5 25.5 L35 35" stroke={OUTLINE} strokeWidth="7" strokeLinecap="round" />
    <path d="M25.5 25.5 L35 35" stroke={BRASS} strokeWidth="4.6" strokeLinecap="round" />
    <path d="M29.5 29.5 L35 35" stroke="#6b4226" strokeWidth="4.6" strokeLinecap="round" />
    <circle cx="17" cy="17" r="14.6" fill={OUTLINE} />
    <circle cx="17" cy="17" r="13.2" fill={BRASS} />
    <circle cx="17" cy="17" r="10.2" fill={GLASS} stroke={OUTLINE} strokeWidth="1.2" />
    <path
      d="M10.5 15 A7 7 0 0 1 15 10.5"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <circle cx="21" cy="21.5" r="1.4" fill="#ffffff" fillOpacity="0.8" />
  </>
);

/** The "Kernspucker": the revolver drum from the front, with its brass rim, six cherry stones and the brass pin. */
const seeds = (
  <>
    <circle cx="20" cy="20" r="17" fill={GUNMETAL} stroke={OUTLINE} strokeWidth="2" />
    <circle cx="20" cy="20" r="14.8" fill="none" stroke={BRASS} strokeWidth="2" />
    {CHAMBERS.map(({ x, y }) => (
      <g key={`${x.toFixed(1)} ${y.toFixed(1)}`}>
        <circle cx={x.toFixed(2)} cy={y.toFixed(2)} r="4.2" fill="#11141a" />
        <circle
          cx={x.toFixed(2)}
          cy={y.toFixed(2)}
          r="3.2"
          fill={STONE}
          stroke={OUTLINE}
          strokeWidth="0.9"
        />
        <circle cx={(x - 1).toFixed(2)} cy={(y - 1).toFixed(2)} r="0.9" fill="#ffffff" />
      </g>
    ))}
    <circle cx="20" cy="20" r="2.8" fill={BRASS} stroke={OUTLINE} strokeWidth="1.2" />
  </>
);

/** The hairs of the dandelion clock: a ray with a white tuft at its tip, all around the head. */
const TUFTS = Array.from({ length: 14 }, (_, index) => {
  const angle = (index / 14) * 2 * Math.PI;
  return {
    x: 20 + 12.5 * Math.sin(angle),
    y: 15 - 12.5 * Math.cos(angle),
    baseX: 20 + 3 * Math.sin(angle),
    baseY: 15 - 3 * Math.cos(angle),
  };
});

/** The "Pusteblume": a white dandelion clock on a green stalk, with one seed that flies off at the top right. */
const dandelion = (
  <>
    <path d="M20 18 Q18 28 20 38" fill="none" stroke={OUTLINE} strokeWidth="4.4" />
    <path d="M20 18 Q18 28 20 38" fill="none" stroke="#6ea83a" strokeWidth="2.4" />
    <circle
      cx="20"
      cy="15"
      r="14"
      fill="#f8f6ee"
      fillOpacity="0.35"
      stroke={OUTLINE}
      strokeWidth="1.2"
    />
    {TUFTS.map(({ x, y, baseX, baseY }) => (
      <g key={`${x.toFixed(1)} ${y.toFixed(1)}`}>
        <path
          d={`M${baseX.toFixed(2)} ${baseY.toFixed(2)} L${x.toFixed(2)} ${y.toFixed(2)}`}
          stroke="#e9e4d4"
          strokeWidth="1"
        />
        <circle cx={x.toFixed(2)} cy={y.toFixed(2)} r="2.3" fill="#ffffff" />
      </g>
    ))}
    <circle cx="20" cy="15" r="3.4" fill="#8bbf4a" stroke={OUTLINE} strokeWidth="1.2" />
  </>
);

/** The icon of each primary weapon, next to its name. */
export const WEAPON_ICONS: Record<PrimaryWeapon, ReactNode> = { lens, seeds, dandelion };

/** The three snowberries of the icon: the front one lies over the others. */
const BERRIES = [
  { x: 11.5, y: 20, r: 8 },
  { x: 28.5, y: 22, r: 8 },
  { x: 19, y: 30, r: 8.4 },
];

/** The outline of the pod of the touch-me-not: a fat spindle with a pointed tip. */
const POD = "M15 6 Q26 12 24.5 24 Q22 33 15 38.5 Q8 33 5.5 24 Q4 12 15 6 Z";

/** The outline of the champagne cork: a round head over a waist, and a foot that gets wider. */
const CORK =
  "M9 13 Q9 5 20 5 Q31 5 31 13 Q31 18 27 20 Q28.5 26 30.5 31 Q29 36 20 36 Q11 36 9.5 31 Q11.5 26 13 20 Q9 18 9 13 Z";

/** The outline of the bark doll: a round back, seen from above, with its head at the top. */
const DOLL = "M20 11 Q31 11 32 23 Q32 35 20 36 Q8 35 8 23 Q9 11 20 11 Z";

/** PROTOTYPE: the coil of the whirl spring: a spiral from the middle out, as half circles that grow. */
const COIL =
  "M20 20 A2 2 0 0 1 24 20 A4 4 0 0 1 16 20 A6 6 0 0 1 28 20 A8 8 0 0 1 12 20 A10 10 0 0 1 32 20 A12 12 0 0 1 8 20";

/** PROTOTYPE: the air vortex: a spiral that turns into its eye, seen from above. */
const SWIRL =
  "M20 20 A2.5 2.5 0 0 0 17.5 22.5 A5 5 0 0 0 25 25 A7.5 7.5 0 0 0 25 12.5 A10 10 0 0 0 10 15 A12.5 12.5 0 0 0 15 33";

/**
 * The icon of each special weapon, next to its name on the setup screen. The cockpit shows one for each charge. The
 * chestnut rocket is the spiky green shell, open at the top, with the brown nut and its light eye. The silk bomb is a
 * white ball of silk with threads, and the teal band of the mechanic. The snowberries are three white berries on a twig.
 * The touch-me-not is a fat green pod with light ribs, beside its yellow flower. The champagne cork has a golden cap and
 * bubbles of foam. The bark doll is a small brown ladybug of bark with carved spots.
 */
export const SPECIAL_ICONS: Record<SpecialWeapon, ReactNode> = {
  rocket: (
    <>
      <polygon points={SHELL} fill="#5d9a2c" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="20" cy="20" r="8" fill="#7a3a17" stroke={OUTLINE} strokeWidth="1.5" />
      <ellipse cx="22" cy="23" rx="3.4" ry="2.4" fill="#e6cf9c" />
      <ellipse cx="17" cy="16.5" rx="2.4" ry="1.4" fill="#b8642c" />
    </>
  ),
  silk: (
    <>
      <circle cx="20" cy="20" r="15" fill="#f7f4ec" stroke={OUTLINE} strokeWidth="2" />
      <path
        d="M7 15 Q20 22 33 13 M8 26 Q19 18 32 27 M14 7 Q22 20 15 33 M25 6 Q17 20 27 34"
        fill="none"
        stroke="#bdb8c8"
        strokeWidth="1.2"
      />
      <path d="M20 5 Q24 20 20 35" fill="none" stroke="#17a59c" strokeWidth="3.4" />
      <circle cx="21.5" cy="12" r="2.6" fill="#38d9c3" stroke="#0d5c56" strokeWidth="1" />
    </>
  ),
  berries: (
    <>
      <path
        d="M20 22 Q22 10 32 5 M24 13 Q16 12 13 8"
        fill="none"
        stroke="#6b8a3a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M32 5 Q39 8 36 15 Q29 14 32 5 Z" fill="#8fbf4e" stroke={OUTLINE} strokeWidth="1.5" />
      {BERRIES.map(({ x, y, r }) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#fbfdf8" stroke={OUTLINE} strokeWidth="2" />
          <path
            d={`M${String(x - r * 0.5)} ${String(y - r * 0.1)} q0.6 -3.4 4 -3.8`}
            fill="none"
            stroke="#c3d6cc"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx={x + 1.6} cy={y + r * 0.45} r="1.3" fill="#5a4632" />
        </g>
      ))}
    </>
  ),
  balsam: (
    <>
      <path
        d="M15 8 Q22 1 31 5"
        fill="none"
        stroke="#6b8a3a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M31 4 Q39 7 36 14 Q40 20 34 23 Q30 27 26.5 22 Q22 18 26 13 Q25 6 31 4 Z"
        fill="#ffd52e"
        stroke={OUTLINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <ellipse cx="31" cy="14" rx="2.3" ry="3" fill="#7a3a08" />
      <path d={POD} fill="#9ccb3a" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
      <path
        d="M15 11 Q16.5 22 15 33 M10.5 14 Q8 22 12 31 M19.5 14 Q23 22 18.5 31"
        fill="none"
        stroke="#e6f5a4"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </>
  ),
  cork: (
    <>
      <g transform="rotate(24 20 20)">
        <path d={CORK} fill="#dba866" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
        <path d="M11.5 11 Q12 6.6 20 6.6 Q28 6.6 28.5 11 Q20 14 11.5 11 Z" fill="#f2c53d" />
        <path d="M13 20 Q20 23 27 20" fill="none" stroke="#a8703a" strokeWidth="1.8" />
        <path
          d="M16 26 h1.6 M22.6 29.5 h1.6 M18.4 32 h1.4 M23.4 24.4 h1.2"
          stroke="#8a5a2a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
      {[
        [8.5, 33, 4.6],
        [15, 37, 3],
        [4.4, 26.6, 2.6],
      ].map(([cx, cy, r]) => (
        <circle key={cx} cx={cx} cy={cy} r={r} fill="#fff6dc" stroke={OUTLINE} strokeWidth="1.4" />
      ))}
    </>
  ),
  doll: (
    <>
      <ellipse cx="20" cy="9.5" rx="6" ry="4.4" fill="#4a2c18" stroke={OUTLINE} strokeWidth="1.8" />
      <circle cx="17.6" cy="8.6" r="1.3" fill="#f2e2c0" />
      <circle cx="22.4" cy="8.6" r="1.3" fill="#f2e2c0" />
      <path d={DOLL} fill="#8a5a36" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
      <path d="M20 12 L20 35.5" stroke="#4a2c18" strokeWidth="1.8" />
      <path
        d="M11 20 Q15 22 14 26 M29 20 Q25 22 26 26 M12 30 Q16 30 17 33"
        fill="none"
        stroke="#b4835a"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {[
        [14.4, 18.6],
        [25.6, 18.6],
        [13.4, 26],
        [26.6, 26],
        [16.6, 31.6],
        [23.4, 31.6],
      ].map(([cx, cy]) => (
        <circle key={`${String(cx)}-${String(cy)}`} cx={cx} cy={cy} r="2.1" fill="#4a2c18" />
      ))}
    </>
  ),
  spring: (
    <>
      <path d={COIL} fill="none" stroke={OUTLINE} strokeWidth="4.6" strokeLinecap="round" />
      <path d={COIL} fill="none" stroke="#d9a640" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 20 L26 20" stroke={OUTLINE} strokeWidth="4.4" strokeLinecap="round" />
      <ellipse cx="13" cy="20" rx="3" ry="4" fill={TEAL} stroke={OUTLINE} strokeWidth="1.4" />
      <ellipse cx="27" cy="20" rx="3" ry="4" fill={TEAL} stroke={OUTLINE} strokeWidth="1.4" />
      <path d="M15 20 L25 20" stroke={TEAL} strokeWidth="2.4" strokeLinecap="round" />
    </>
  ),
  vortex: (
    <>
      <path d={SWIRL} fill="none" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
      <path d={SWIRL} fill="none" stroke="#eef6ff" strokeWidth="3" strokeLinecap="round" />
      <ellipse
        cx="30"
        cy="12"
        rx="2.2"
        ry="4"
        transform="rotate(40 30 12)"
        fill="#7fa64a"
        stroke={OUTLINE}
        strokeWidth="1.2"
      />
    </>
  ),
};

/** A used charge of each special weapon in the cockpit: only a pale outline of its icon. */
export const USED_SPECIAL_ICONS: Record<SpecialWeapon, ReactNode> = {
  rocket: <polygon points={SHELL} fill="none" stroke={PALE} strokeWidth="2" />,
  silk: <circle cx="20" cy="20" r="15" fill="none" stroke={PALE} strokeWidth="2" />,
  berries: (
    <>
      {BERRIES.map(({ x, y, r }) => (
        <circle key={x} cx={x} cy={y} r={r} fill="none" stroke={PALE} strokeWidth="2" />
      ))}
    </>
  ),
  balsam: <path d={POD} fill="none" stroke={PALE} strokeWidth="2" strokeLinejoin="round" />,
  cork: (
    <path
      d={CORK}
      transform="rotate(24 20 20)"
      fill="none"
      stroke={PALE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
  ),
  doll: <path d={DOLL} fill="none" stroke={PALE} strokeWidth="2" strokeLinejoin="round" />,
  spring: <path d={COIL} fill="none" stroke={PALE} strokeWidth="2" />,
  vortex: <path d={SWIRL} fill="none" stroke={PALE} strokeWidth="2" />,
};

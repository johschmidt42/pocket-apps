import type { ReactNode } from "react";
import type { PrimaryWeapon, SpecialWeapon } from "../content/weapons.ts";
import { SpecialShape } from "./special-shape.tsx";

// The icons of the weapons on the setup screen, in a box of 40 by 40 units, with the colors of the weapons on Seven
// (`src/models/seven.ts`) and the dark outline of the cockpit icons.

const OUTLINE = "#1a0d10";
const BRASS = "#d39a2f";
const GLASS = "#9fe3ff";
const GUNMETAL = "#4a4f5c";
const STONE = "#f3d39a";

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

/** The icon of each special weapon, next to its name: the same picture as the charges in the cockpit. */
export const SPECIAL_ICONS: Record<SpecialWeapon, ReactNode> = {
  rocket: <SpecialShape special="rocket" full />,
  silk: <SpecialShape special="silk" full />,
};

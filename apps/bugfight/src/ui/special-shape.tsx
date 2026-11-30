import type { SpecialWeapon } from "../content/weapons.ts";

/** The outline of a used charge: pale, as a lost spot of the ladybug. */
const PALE = "#6f8075";

/** The points of the spiky chestnut shell: a star with 14 spines. */
const SHELL = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * 2 * Math.PI;
  const radius = index % 2 === 0 ? 18.5 : 13.5;
  return `${(20 + radius * Math.sin(angle)).toFixed(1)},${(20 - radius * Math.cos(angle)).toFixed(1)}`;
}).join(" ");

/**
 * The picture of a special weapon in a box of 40 by 40 units, for an `<svg viewBox="0 0 40 40">`. The chestnut
 * rocket is the spiky green shell, open at the top, with the brown nut and its light eye. The silk bomb is a white
 * ball of silk with threads, and the teal band of the mechanic. The cockpit shows one for each charge, and the setup
 * screen shows one next to the name. A used charge (`full` false) is only a pale outline.
 */
export function SpecialShape({ special, full }: { special: SpecialWeapon; full: boolean }) {
  if (special === "rocket") {
    if (!full) return <polygon points={SHELL} fill="none" stroke={PALE} strokeWidth="2" />;
    return (
      <>
        <polygon points={SHELL} fill="#5d9a2c" stroke="#1a0d10" strokeWidth="2" />
        <circle cx="20" cy="20" r="8" fill="#7a3a17" stroke="#1a0d10" strokeWidth="1.5" />
        <ellipse cx="22" cy="23" rx="3.4" ry="2.4" fill="#e6cf9c" />
        <ellipse cx="17" cy="16.5" rx="2.4" ry="1.4" fill="#b8642c" />
      </>
    );
  }
  if (!full) return <circle cx="20" cy="20" r="15" fill="none" stroke={PALE} strokeWidth="2" />;
  return (
    <>
      <circle cx="20" cy="20" r="15" fill="#f7f4ec" stroke="#1a0d10" strokeWidth="2" />
      <path
        d="M7 15 Q20 22 33 13 M8 26 Q19 18 32 27 M14 7 Q22 20 15 33 M25 6 Q17 20 27 34"
        fill="none"
        stroke="#bdb8c8"
        strokeWidth="1.2"
      />
      <path d="M20 5 Q24 20 20 35" fill="none" stroke="#17a59c" strokeWidth="3.4" />
      <circle cx="21.5" cy="12" r="2.6" fill="#38d9c3" stroke="#0d5c56" strokeWidth="1" />
    </>
  );
}

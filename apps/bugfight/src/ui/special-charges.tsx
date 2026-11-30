import { cn } from "@pocket-apps/ui/lib/utils";
import { SPECIAL, type SpecialWeapon } from "../content/weapons.ts";
import { MouseButton } from "./mouse-button.tsx";
import { useTexts } from "./texts.ts";

/** The places of the charges: one icon for each charge. */
const SLOTS = Array.from({ length: SPECIAL.charges }, (_, index) => index);

/** The outline of a used charge: pale, as a lost spot of the ladybug. */
const PALE = "#6f8075";

/** The points of the spiky chestnut shell: a star with 14 spines. */
const SHELL = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * 2 * Math.PI;
  const radius = index % 2 === 0 ? 18.5 : 13.5;
  return `${(20 + radius * Math.sin(angle)).toFixed(1)},${(20 - radius * Math.cos(angle)).toFixed(1)}`;
}).join(" ");

/** A chestnut rocket: the spiky green shell, open at the top, with the brown nut and its light eye. */
function Chestnut({ full }: { full: boolean }) {
  if (!full) {
    return <polygon points={SHELL} fill="none" stroke={PALE} strokeWidth="2" />;
  }
  return (
    <>
      <polygon points={SHELL} fill="#5d9a2c" stroke="#1a0d10" strokeWidth="2" />
      <circle cx="20" cy="20" r="8" fill="#7a3a17" stroke="#1a0d10" strokeWidth="1.5" />
      <ellipse cx="22" cy="23" rx="3.4" ry="2.4" fill="#e6cf9c" />
      <ellipse cx="17" cy="16.5" rx="2.4" ry="1.4" fill="#b8642c" />
    </>
  );
}

/** A silk bomb: a white ball of silk with threads, and the teal band of the mechanic. */
function SilkBall({ full }: { full: boolean }) {
  if (!full) {
    return <circle cx="20" cy="20" r="15" fill="none" stroke={PALE} strokeWidth="2" />;
  }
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

/**
 * The charges of the special weapon in the cockpit: one icon for each charge, a chestnut or a ball of silk. A used
 * charge is a pale outline. Under the icons is the key: a mouse icon for the right button, and F. A press with no charge left jolts
 * the icons: `emptyPresses` counts these presses.
 */
export function SpecialCharges({
  special,
  charges,
  emptyPresses,
}: {
  special: SpecialWeapon;
  charges: number;
  emptyPresses: number;
}) {
  const texts = useTexts();
  const Icon = special === "rocket" ? Chestnut : SilkBall;
  return (
    // The column is as tall as the gauge of the weapon beside it: the icons fill the room in the middle, and the key
    // sits at the bottom, on the same line as the key of the weapon.
    <div className="flex flex-col items-center gap-[0.3cqw] self-stretch">
      <div
        role="img"
        aria-label={texts.charges(texts.specialNames[special], charges, SPECIAL.charges)}
        // A new key starts the jolt again for each press with no charge.
        key={emptyPresses}
        className={cn(
          "flex flex-1 items-center gap-[0.25cqw]",
          emptyPresses > 0 && "animate-in duration-300 ease-out slide-in-from-left-[0.8cqw]",
        )}
      >
        {SLOTS.map((slot) => (
          <svg key={slot} viewBox="0 0 40 40" aria-hidden="true" className="size-[2.5cqw]">
            <Icon full={slot < charges} />
          </svg>
        ))}
      </div>
      {/* The key: a mouse with its right button marked, and the key F. A screen reader reads the full words. */}
      <p className="flex items-center gap-[0.35cqw] text-[1cqw] text-[#b9c4b0]">
        <MouseButton side="right" />
        <span aria-hidden="true">/ F</span>
        <span className="sr-only">{texts.specialKey}</span>
      </p>
    </div>
  );
}

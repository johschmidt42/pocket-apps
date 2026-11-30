import { cn } from "@pocket-apps/ui/lib/utils";
import { SPECIAL, type SpecialWeapon } from "../content/weapons.ts";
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

/**
 * A computer mouse from above, with its right button lit in the orange of the game: the key of the special weapon.
 * The left button and the body stay dark. A line divides the two buttons, and a small wheel sits between them.
 */
function RightButton() {
  return (
    <svg viewBox="0 0 24 34" aria-hidden="true" className="h-[2.4cqw]">
      <rect
        x="2"
        y="2"
        width="20"
        height="30"
        rx="10"
        fill="#10171a"
        stroke="#b9c4b0"
        strokeWidth="2"
      />
      <path d="M12 2 A10 10 0 0 1 22 12 L22 14 L12 14 Z" fill="#ff9a1f" />
      <path d="M2 14 L22 14 M12 2 L12 14" stroke="#b9c4b0" strokeWidth="1.6" />
      <rect x="10.5" y="5" width="3" height="6" rx="1.5" fill="#6f8075" />
    </svg>
  );
}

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
    <div className="flex flex-col items-center gap-[0.3cqw]">
      <div
        role="img"
        aria-label={texts.charges(texts.specialNames[special], charges, SPECIAL.charges)}
        // A new key starts the jolt again for each press with no charge.
        key={emptyPresses}
        className={cn(
          "flex gap-[0.25cqw]",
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
      <p className="flex items-center gap-[0.35cqw] text-[1.1cqw] text-[#b9c4b0]">
        <RightButton />
        <span aria-hidden="true">/ F</span>
        <span className="sr-only">{texts.specialKey}</span>
      </p>
    </div>
  );
}

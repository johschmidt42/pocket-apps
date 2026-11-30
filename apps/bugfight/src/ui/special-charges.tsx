import { cn } from "@pocket-apps/ui/lib/utils";
import { SPECIAL, type SpecialWeapon } from "../content/weapons.ts";
import { MouseButton } from "./mouse-button.tsx";
import { useTexts } from "./texts.ts";
import { SPECIAL_ICONS, USED_SPECIAL_ICONS } from "./weapon-icons.tsx";

/** The places of the charges: one icon for each charge. */
const SLOTS = Array.from({ length: SPECIAL.charges }, (_, index) => index);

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
            {slot < charges ? SPECIAL_ICONS[special] : USED_SPECIAL_ICONS[special]}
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

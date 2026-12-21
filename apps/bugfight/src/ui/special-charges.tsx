import { cn } from "@pocket-apps/ui/lib/utils";
import type { SpecialWeapon } from "../content/weapons.ts";
import type { SpareSpecial } from "../sim/state.ts";
import { useTexts } from "./texts.ts";
import { SPECIAL_ICONS, USED_SPECIAL_ICONS } from "./weapon-icons.tsx";

/**
 * The charges of the special weapon in the cockpit: one icon for each charge, a chestnut or a ball of silk. A used
 * charge is a pale outline. A press with no charge left jolts the icons: `emptyPresses` counts these presses.
 * The tutorial teaches the key. Thus the cockpit does not show it. The other special weapons that Seven carries
 * (`spare`) stand behind a thin line, small, each with the number of its charges.
 */
export function SpecialCharges({
  special,
  charges,
  full,
  spare,
  emptyPresses,
}: {
  special: SpecialWeapon;
  charges: number;
  /** The most charges: the cockpit shows this many icons. */
  full: number;
  spare: readonly SpareSpecial[];
  emptyPresses: number;
}) {
  const texts = useTexts();
  return (
    <div className="flex items-center gap-[0.9cqw]">
      <div
        role="img"
        aria-label={texts.charges(texts.specialNames[special], charges, full)}
        // A new key starts the jolt again for each press with no charge.
        key={emptyPresses}
        className={cn(
          "flex items-center gap-[0.25cqw]",
          emptyPresses > 0 && "animate-in duration-300 ease-out slide-in-from-left-[0.8cqw]",
        )}
      >
        {Array.from({ length: full }, (_, index) => index).map((slot) => {
          const filled = slot < charges;
          return (
            <svg
              // A new key for a slot that gets its charge: the icon pops when the charge from Seven arrives
              // (`CHARGE_FLIGHT` in `render/catch-signs.ts`).
              key={`${String(slot)}-${String(filled)}`}
              viewBox="0 0 40 40"
              aria-hidden="true"
              className={cn(
                "size-[2.5cqw]",
                filled &&
                  "animate-in delay-500 duration-500 ease-out fill-mode-backwards fade-in zoom-in-250",
              )}
            >
              {filled ? SPECIAL_ICONS[special] : USED_SPECIAL_ICONS[special]}
            </svg>
          );
        })}
      </div>
      {spare.map(({ kind, charges: left }) => (
        <div
          key={kind}
          role="img"
          aria-label={texts.charges(texts.specialNames[kind], left, full)}
          className="flex items-center gap-[0.35cqw] border-l-[0.15cqw] border-[#e6d2ad]/50 pl-[0.9cqw] text-[1.4cqw] font-bold text-[#e6d2ad]"
        >
          <svg viewBox="0 0 40 40" aria-hidden="true" className="size-[1.8cqw]">
            {left > 0 ? SPECIAL_ICONS[kind] : USED_SPECIAL_ICONS[kind]}
          </svg>
          {left}
        </div>
      ))}
    </div>
  );
}

import { Plus } from "lucide-react";
import type { Talisman } from "../content/talismans.ts";
import type { Slots } from "../content/slots.ts";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { useTexts } from "./texts.ts";

/**
 * The talismans that Seven wears: one round socket for each place, with the icon of the talisman in it, or a plus in an
 * empty one (the user, 2026-12-13: he did not find where he sees his gear). The map, the workshop and the pause show it.
 */
export function TalismanSockets({
  talismans: { worn, places },
  named = true,
}: {
  talismans: Slots<Talisman>;
  /** False where a heading next to it already says "Talismans". */
  named?: boolean;
}) {
  const texts = useTexts();
  return (
    <div
      role="img"
      aria-label={texts.wornTalismans(
        worn.map((talisman) => texts.itemNames[talisman]),
        places,
      )}
      className="flex items-center gap-[0.6cqw] rounded-[0.6cqw] bg-[#2a1405]/85 px-[0.8cqw] py-[0.25cqw] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]"
    >
      {named && (
        <span aria-hidden="true" className="text-[1.05cqw] font-bold text-[#f3e7c9]">
          {texts.benchZones.talisman}
        </span>
      )}
      {Array.from({ length: places }, (_, place) => place).map((place) => {
        const talisman = worn[place];
        return talisman === undefined ? (
          <span
            key={place}
            aria-hidden="true"
            className="grid size-[2.7cqw] place-items-center rounded-full border-[0.16cqw] border-dashed border-[#e6d2ad]/60 text-[#e6d2ad]/70"
          >
            <Plus className="size-[1.3cqw]" />
          </span>
        ) : (
          <span
            key={place}
            aria-hidden="true"
            className="grid size-[2.7cqw] place-items-center rounded-full border-[0.16cqw] border-[#ffc933] bg-[#f8ecd0]"
          >
            <svg viewBox="0 0 40 40" className="size-[2.2cqw]">
              {TALISMAN_ICONS[talisman]}
            </svg>
          </span>
        );
      })}
    </div>
  );
}

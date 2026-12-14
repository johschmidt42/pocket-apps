import { cn } from "@pocket-apps/ui/lib/utils";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import type { CampaignProgress } from "../schema.ts";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { useTexts } from "./texts.ts";
import { SPECIAL_ICONS } from "./weapon-icons.tsx";

/** One thing that Seven uses, in its round socket. */
function Socket({ look, children }: { look: string; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={cn("grid size-[2.7cqw] place-items-center rounded-full border-[0.16cqw]", look)}
    >
      {children}
    </span>
  );
}

/**
 * What Seven uses now: his special weapon, and one round socket for each place of a talisman, with the icon of the talisman
 * in it, or a plus in an empty one (the user, 2026-12-13: he did not find where he sees his gear; 2026-12-14: he wants to
 * see his special weapon near the talismans). The map, the workshop and the pause show it.
 */
export function WornGear({
  progress: { specials, talismans },
  named = true,
}: {
  progress: Pick<CampaignProgress, "specials" | "talismans">;
  /** False where a heading next to it already says "Talismans". */
  named?: boolean;
}) {
  const texts = useTexts();
  const { worn, places } = talismans;
  return (
    <div
      className={cn(
        "flex items-center rounded-[0.6cqw] bg-[#2a1405]/85 py-[0.25cqw] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]",
        // Next to Seven in a workshop, five sockets have little room.
        named ? "gap-[0.9cqw] px-[0.8cqw]" : "gap-[0.5cqw] px-[0.5cqw]",
      )}
    >
      <div
        role="img"
        aria-label={texts.wornSpecials(specials.worn.map((special) => texts.itemNames[special]))}
        className={cn(
          "flex items-center border-r-[0.15cqw] border-[#e6d2ad]/50",
          named ? "gap-[0.6cqw] pr-[0.9cqw]" : "gap-[0.3cqw] pr-[0.5cqw]",
        )}
      >
        {specials.worn.map((special) => (
          <Socket key={special} look="border-[#ff9a5a] bg-[#4a2a14]">
            <svg viewBox="0 0 40 40" className="size-[2.2cqw]">
              {SPECIAL_ICONS[special]}
            </svg>
          </Socket>
        ))}
      </div>
      <div
        role="img"
        aria-label={texts.wornTalismans(
          worn.map((talisman) => texts.itemNames[talisman]),
          places,
        )}
        className={cn("flex items-center", named ? "gap-[0.6cqw]" : "gap-[0.3cqw]")}
      >
        {named && (
          <span aria-hidden="true" className="text-[1.05cqw] font-bold text-[#f3e7c9]">
            {texts.benchZones.talisman}
          </span>
        )}
        {Array.from({ length: places }, (_, place) => place).map((place) => {
          const talisman = worn[place];
          return talisman === undefined ? (
            <Socket key={place} look="border-dashed border-[#e6d2ad]/60 text-[#e6d2ad]/70">
              <Plus className="size-[1.3cqw]" />
            </Socket>
          ) : (
            <Socket key={place} look="border-[#ffc933] bg-[#f8ecd0]">
              <svg viewBox="0 0 40 40" className="size-[2.2cqw]">
                {TALISMAN_ICONS[talisman]}
              </svg>
            </Socket>
          );
        })}
      </div>
    </div>
  );
}

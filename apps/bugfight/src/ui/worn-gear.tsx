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

const BOARD =
  "flex items-center gap-[0.5cqw] rounded-[0.6cqw] border-[0.12cqw] px-[0.6cqw] py-[0.25cqw] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]";
const NAME = "text-[1.05cqw] leading-none font-bold whitespace-nowrap text-[#f3e7c9]";

/**
 * What Seven uses now, on two small boards, one over the other: his special weapon with its name, and under it one round
 * socket for each place of a talisman, with the icon of the talisman in it, or a plus in an empty one. The boards have the
 * colors of their patches on the workbench (the user, 2026-12-14: on one board, the special weapon looked like one more
 * talisman). The map, the workshop, the gear and the pause show it.
 */
export function WornGear({
  progress: { specials, talismans },
  named = true,
  row = false,
}: {
  progress: Pick<CampaignProgress, "specials" | "talismans">;
  /** False in a narrow place: without the word "Talismans" in front of the sockets. */
  named?: boolean;
  /** True beside the bench of the gear: no names, and the boards of two special weapons lie side by side over the talismans. */
  row?: boolean;
}) {
  const texts = useTexts();
  const { worn, places } = talismans;
  return (
    <div
      className={cn(
        "flex w-max items-center",
        row ? "max-w-[10.8cqw] flex-wrap justify-center gap-[0.5cqw]" : "flex-col gap-[0.4cqw]",
      )}
    >
      {specials.worn.map((special) => (
        <div
          key={special}
          role="img"
          aria-label={texts.wornSpecials([texts.itemNames[special]])}
          className={cn(BOARD, "border-[#ff9a5a]/55 bg-[#56262f]/95")}
        >
          <Socket look="border-[#ff9a5a] bg-[#4a2a14]">
            <svg viewBox="0 0 40 40" className="size-[2.2cqw]">
              {SPECIAL_ICONS[special]}
            </svg>
          </Socket>
          {!row && (
            <span aria-hidden="true" className={NAME}>
              {texts.itemNames[special]}
            </span>
          )}
        </div>
      ))}
      <div
        role="img"
        aria-label={texts.wornTalismans(
          worn.map((talisman) => texts.itemNames[talisman]),
          places,
        )}
        className={cn(BOARD, "border-[#9db4ff]/45 bg-[#2f3a63]/95")}
      >
        {named && (
          <span aria-hidden="true" className={NAME}>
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

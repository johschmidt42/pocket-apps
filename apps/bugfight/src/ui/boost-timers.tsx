import { cn } from "@pocket-apps/ui/lib/utils";
import { Candy, Droplet } from "lucide-react";
import type { Hud } from "../game/game.ts";
import { useTexts } from "./texts.ts";
import { DARK_WOOD } from "./wood-style.ts";

/**
 * The shield of dew and the rush of sugar (drops) while they last: a small board over the cockpit for each, with its
 * sign and a bar that runs out. Nothing shows without them.
 */
export function BoostTimers({ boosts }: { boosts: Hud["boosts"] }) {
  const texts = useTexts();
  const shown = [
    {
      name: "shield",
      left: boosts.shield,
      icon: Droplet,
      color: "#a6e6ff",
      label: texts.dewShield,
    },
    { name: "rush", left: boosts.rush, icon: Candy, color: "#ffb8e6", label: texts.sugarRush },
  ].filter((boost) => boost.left > 0);
  if (shown.length === 0) return null;
  return (
    <div className="pointer-events-none absolute bottom-[11cqw] left-[1.2%] flex gap-[0.6cqw]">
      {shown.map(({ name, left, icon: Icon, color, label }) => (
        <div
          key={name}
          role="img"
          aria-label={label}
          className={cn(
            DARK_WOOD,
            "flex items-center gap-[0.5cqw] rounded-[0.6cqw] border-[0.15cqw] px-[0.7cqw] py-[0.35cqw]",
          )}
        >
          <Icon aria-hidden="true" className="size-[1.6cqw] text-[#f4f7ee]" />
          {/* The bar runs out: its width is the part that is left. */}
          <svg viewBox="0 0 100 12" aria-hidden="true" className="h-[0.6cqw] w-[5cqw]">
            <rect width="100" height="12" rx="6" fill="rgb(0 0 0 / 0.45)" />
            <rect width={100 * left} height="12" rx="6" fill={color} />
          </svg>
        </div>
      ))}
    </div>
  );
}

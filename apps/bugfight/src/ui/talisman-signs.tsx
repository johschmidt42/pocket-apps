import { cn } from "@pocket-apps/ui/lib/utils";
import type { Hud } from "../game/game.ts";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { useTexts } from "./texts.ts";
import { DARK_WOOD } from "./wood-style.ts";

/**
 * The talismans that Seven wears, at the left side over the boosts: a round sign for each. When a talisman worked, its
 * sign pops and shows the name for a moment. While a talisman works all the time (the horn with few spots), its sign
 * glows. The user, 2026-12-17: "Talismans need to show me somehow what they do."
 */
export function TalismanSigns({ signs }: { signs: Hud["talismans"] }) {
  const texts = useTexts();
  if (signs.length === 0) return null;
  return (
    <ul
      aria-label={texts.talismanSigns}
      className="pointer-events-none absolute bottom-[14.5cqw] left-[1.2%] flex flex-col-reverse gap-[0.5cqw]"
    >
      {signs.map(({ talisman, lit, fresh, on }) => (
        <li key={talisman} className="flex items-center gap-[0.5cqw]">
          {/* A new number pops the sign again. */}
          <span
            key={`icon-${String(lit)}`}
            aria-hidden="true"
            className={cn(
              "grid size-[3cqw] place-items-center rounded-full border-[0.18cqw] bg-[#f8ecd0] transition-[box-shadow,opacity] duration-300",
              fresh || on
                ? "border-[#ffc933] opacity-100 shadow-[0_0_1.2cqw_0.2cqw_#ffc933]"
                : "border-[#e6d2ad]/70 opacity-75",
              lit > 0 && "animate-in duration-300 zoom-in-150",
            )}
          >
            <svg viewBox="0 0 40 40" className="size-[2.3cqw]">
              {TALISMAN_ICONS[talisman]}
            </svg>
          </span>
          <span className="sr-only">{texts.itemNames[talisman]}</span>
          {/* The name shows for a moment after the talisman worked. */}
          {fresh && (
            <span
              key={`name-${String(lit)}`}
              aria-hidden="true"
              className={cn(
                DARK_WOOD,
                "animate-in rounded-[0.5cqw] border-[0.12cqw] px-[0.6cqw] py-[0.2cqw] text-[1.1cqw] leading-none font-bold whitespace-nowrap text-[#f4f7ee] duration-200 fade-in slide-in-from-left-2",
              )}
            >
              {texts.itemNames[talisman]}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

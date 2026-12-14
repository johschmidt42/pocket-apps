import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { SPECIAL_ICONS } from "./weapon-icons.tsx";

/** The drawings: how each one lies on the bench, and the thing on it. */
const DRAWINGS: readonly { id: string; look: string; icon: ReactNode }[] = [
  { id: "berries", look: "top-[36%] left-[8%] -rotate-6", icon: SPECIAL_ICONS.berries },
  { id: "maple", look: "top-[31%] left-[26%] rotate-3", icon: TALISMAN_ICONS.maple },
  { id: "cork", look: "top-[38%] left-[44%] -rotate-2", icon: SPECIAL_ICONS.cork },
  { id: "acorn", look: "top-[33%] left-[62%] rotate-6", icon: TALISMAN_ICONS.acorn },
];

/**
 * The drawings of the mechanic on the bench of the tutorial: dark shapes of things that she and her sisters sell later (the
 * user, 2026-12-14: "Meine Schwestern und ich arbeiten gerade an ein paar Dingen"). They are only a picture: her words say it.
 */
export function BenchDrawings() {
  return DRAWINGS.map(({ id, look, icon }) => (
    <div
      key={id}
      aria-hidden="true"
      className={cn(
        "absolute grid h-[16cqw] w-[13cqw] place-items-center rounded-[0.3cqw] border-[0.12cqw] border-[#b39a68] bg-[#ecdcb4] shadow-[0_0.5cqw_1.2cqw_rgb(0_0_0/0.5)]",
        look,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-[8.5cqw] opacity-75 brightness-0">
        {icon}
      </svg>
      <span className="absolute -top-[0.7cqw] left-1/2 size-[1.4cqw] -translate-x-1/2 rounded-full bg-[#c8323a] shadow-[0.15cqw_0.3cqw_0.3cqw_rgb(0_0_0/0.45)]" />
      <span className="absolute right-[0.9cqw] bottom-[0.5cqw] -rotate-12 text-[2.6cqw] leading-none font-black text-[#3a2410]/70">
        ?
      </span>
    </div>
  ));
}

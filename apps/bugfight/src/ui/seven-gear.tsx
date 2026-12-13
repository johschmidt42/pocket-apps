import type { Talisman } from "../content/talismans.ts";
import { ActionButton } from "./action-button.tsx";
import { useTexts } from "./texts.ts";

/**
 * The label over Seven in a workshop (the user, 2026-12-13: "Wo im Workshop sieht man welche Talismans ausgewählt worden
 * sind?"): the talisman that he wears now, and the button that opens his gear. There he changes between all that he owns.
 */
export function SevenGear({ worn, onGear }: { worn: readonly Talisman[]; onGear: () => void }) {
  const texts = useTexts();
  return (
    <div className="absolute top-[45.2%] left-[90%] flex w-max -translate-x-1/2 flex-col items-center gap-[0.2cqw]">
      <p className="rounded-[0.5cqw] bg-[#2a1405]/85 px-[0.9cqw] py-[0.35cqw] text-[1.15cqw] leading-tight font-bold text-[#f3e7c9] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]">
        {texts.wornTalisman(worn.map((talisman) => texts.itemNames[talisman]))}
      </p>
      <ActionButton onClick={onGear}>{texts.gear}</ActionButton>
    </div>
  );
}

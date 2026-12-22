import type { CampaignProgress } from "../schema.ts";
import { ActionButton } from "./action-button.tsx";
import { useTexts } from "./texts.ts";
import { WornGear } from "./worn-gear.tsx";

/**
 * The gear of Seven next to him, on the map and in a workshop (the user, 2026-12-13: "Wo im Workshop sieht man welche
 * Talismans ausgewählt worden sind?"), and in the pause: what he uses now, and the button that opens all that he owns. On a
 * gamepad, View presses the button (`data-gear`). The button does not show it: it is a choice as the others (the user,
 * 2026-12-22).
 */
export function SevenGear({
  progress,
  named = true,
  onGear,
}: {
  progress: CampaignProgress;
  /** False without the word "Talismans" in front of the sockets: three of them are wide. */
  named?: boolean;
  onGear: () => void;
}) {
  const texts = useTexts();
  return (
    <div className="flex w-max flex-col items-center gap-[0.3cqw]">
      <WornGear progress={progress} named={named} />
      <div data-gear="">
        <ActionButton onClick={onGear}>{texts.gear}</ActionButton>
      </div>
    </div>
  );
}

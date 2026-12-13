import type { Talisman } from "../content/talismans.ts";
import type { Slots } from "../content/slots.ts";
import { ActionButton } from "./action-button.tsx";
import { TalismanSockets } from "./talisman-sockets.tsx";
import { useTexts } from "./texts.ts";

/**
 * The gear of Seven next to him, on the map and in a workshop (the user, 2026-12-13: "Wo im Workshop sieht man welche
 * Talismans ausgewählt worden sind?"): the talismans that he wears now, and the button that opens all that he owns.
 */
export function SevenGear({
  talismans,
  onGear,
}: {
  talismans: Slots<Talisman>;
  onGear: () => void;
}) {
  const texts = useTexts();
  return (
    <div className="flex w-max flex-col items-center gap-[0.3cqw]">
      <TalismanSockets talismans={talismans} />
      <ActionButton onClick={onGear}>{texts.gear}</ActionButton>
    </div>
  );
}

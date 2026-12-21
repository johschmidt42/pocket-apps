import { FREE_TALISMANS, MOST_FREE_TALISMANS, type Talisman } from "../content/talismans.ts";
import { MenuScreen } from "./menu-screen.tsx";
import { PickBoard } from "./pick-board.tsx";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { useTexts } from "./texts.ts";

/**
 * The talismans of the free play, in their own screen from the setup: up to `MOST_FREE_TALISMANS` at a time, with what
 * each one does. A fourth one takes the place of the first (`toggleFreeTalisman()`).
 */
export function TalismansScreen({
  worn,
  onToggle,
  onBack,
}: {
  worn: readonly Talisman[];
  onToggle: (talisman: Talisman) => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.talismanTitle} onBack={onBack}>
      <PickBoard
        label={texts.talismanChoice(worn.length, MOST_FREE_TALISMANS)}
        items={FREE_TALISMANS}
        names={texts.itemNames}
        icons={TALISMAN_ICONS}
        texts={texts.itemTexts}
        chosen={worn}
        multiple
        columns={5}
        hint={texts.talismanHint(MOST_FREE_TALISMANS)}
        onPick={onToggle}
      />
    </MenuScreen>
  );
}

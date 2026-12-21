import { SPECIAL_WEAPONS, type SpecialWeapon } from "../content/weapons.ts";
import { MenuScreen } from "./menu-screen.tsx";
import { PickBoard } from "./pick-board.tsx";
import { useTexts } from "./texts.ts";
import { SPECIAL_ICONS } from "./weapon-icons.tsx";

/** The special weapon of the free play, in its own screen from the setup: one of six, with what each one does. */
export function SpecialsScreen({
  special,
  onSpecial,
  onBack,
}: {
  special: SpecialWeapon;
  onSpecial: (special: SpecialWeapon) => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.specialTitle} onBack={onBack}>
      <PickBoard
        label={texts.special}
        items={SPECIAL_WEAPONS}
        names={texts.specialNames}
        icons={SPECIAL_ICONS}
        texts={texts.itemTexts}
        chosen={[special]}
        columns={3}
        hint=""
        onPick={onSpecial}
      />
    </MenuScreen>
  );
}

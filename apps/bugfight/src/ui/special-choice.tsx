import { SPECIAL_WEAPONS, type SpecialWeapon } from "../content/weapons.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { MouseButton } from "./mouse-button.tsx";
import { useTexts } from "./texts.ts";
import { SPECIAL_ICONS } from "./weapon-icons.tsx";

/**
 * The choice of the special weapon on the setup screen: the chestnut rocket, the silk bomb, the snowberries or the
 * touch-me-not. The weapon turns under the panel, beside the primary weapon. In the game, the right mouse button fires it.
 */
export function SpecialChoice({
  special,
  onChange,
}: {
  special: SpecialWeapon;
  onChange: (special: SpecialWeapon) => void;
}) {
  const texts = useTexts();
  return (
    <MenuChoice
      label={texts.special}
      labelIcon={<MouseButton side="right" className="h-[1.3cqw]" />}
      choices={SPECIAL_WEAPONS}
      names={texts.specialNames}
      icons={SPECIAL_ICONS}
      iconsAbove
      smallNames
      columns={4}
      value={special}
      onChange={onChange}
    />
  );
}

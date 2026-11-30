import { SPECIAL_WEAPONS, type SpecialWeapon } from "../content/weapons.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { MouseButton } from "./mouse-button.tsx";
import { useTexts } from "./texts.ts";

/**
 * The choice of the special weapon on the setup screen: the chestnut rocket or the silk bomb. The weapon turns under
 * the panel, beside the primary weapon. In the game, the right mouse button fires it.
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
      labelIcon={<MouseButton side="right" className="h-[1.6cqw]" />}
      choices={SPECIAL_WEAPONS}
      names={texts.specialNames}
      compact
      columns={2}
      value={special}
      onChange={onChange}
    />
  );
}

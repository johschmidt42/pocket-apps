import { SPECIAL_WEAPONS, type SpecialWeapon } from "../content/weapons.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { MouseButton } from "./mouse-button.tsx";
import { useTexts } from "./texts.ts";
import { SPECIAL_ICONS } from "./weapon-icons.tsx";

/**
 * The choice of the special weapon on the setup screen: the chestnut rocket, the silk bomb, the snowberries, the
 * touch-me-not, the champagne cork or the bark doll. Six names do not fit beside the primary weapons: the line of the
 * label shows the name of the weapon that is on or under the mouse. The weapon turns under the panel, beside the primary weapon. In the game, the right mouse button fires it.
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
      iconsOnly
      // The choice is at the right side of the panel: the board ends at its right edge.
      tips={{ texts: texts.itemTexts, place: { side: "below", align: "right" } }}
      columns={6}
      value={special}
      onChange={onChange}
    />
  );
}

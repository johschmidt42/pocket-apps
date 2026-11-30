import { PRIMARY_WEAPONS, type PrimaryWeapon } from "../content/weapons.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { MouseButton } from "./mouse-button.tsx";
import { useTexts } from "./texts.ts";
import { WEAPON_ICONS } from "./weapon-icons.tsx";

/**
 * The choice of the primary weapon on the setup screen: the burning glass or the "Kernspucker". The weapon turns
 * under the panel. In the game, it is on the key 1, and the gas on the key 2.
 */
export function WeaponChoice({
  weapon,
  onChange,
}: {
  weapon: PrimaryWeapon;
  onChange: (weapon: PrimaryWeapon) => void;
}) {
  const texts = useTexts();
  return (
    <MenuChoice
      label={texts.weapon}
      labelIcon={<MouseButton side="left" className="h-[1.3cqw]" />}
      choices={PRIMARY_WEAPONS}
      names={texts.weaponNames}
      icons={WEAPON_ICONS}
      iconsAbove
      smallNames
      columns={3}
      value={weapon}
      onChange={onChange}
    />
  );
}

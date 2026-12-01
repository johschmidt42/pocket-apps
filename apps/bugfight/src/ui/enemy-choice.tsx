import { ENEMY_CHOICES, type EnemyChoice } from "../content/waves.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { useTexts } from "./texts.ts";
import { ENEMY_ICONS } from "./enemy-icons.tsx";

/**
 * The choice of the enemies on the setup screen of the demo: one kind, or all. A new kind adds an item. The items are
 * only icons, 8 in a row: up to 24 items fit in 3 rows. The name of the choice shows next to the label.
 */
export function EnemyChoiceSwitch({
  enemies,
  onChange,
}: {
  enemies: EnemyChoice;
  onChange: (enemies: EnemyChoice) => void;
}) {
  const texts = useTexts();
  return (
    <MenuChoice
      label={texts.enemies}
      choices={ENEMY_CHOICES}
      names={texts.enemyChoiceNames}
      icons={ENEMY_ICONS}
      iconsOnly
      columns={8}
      value={enemies}
      onChange={onChange}
    />
  );
}

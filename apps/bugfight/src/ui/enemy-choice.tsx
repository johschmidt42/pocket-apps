import { ENEMY_CHOICES, type EnemyChoice } from "../content/waves.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { useTexts } from "./texts.ts";

/** The choice of the enemies on the setup screen of the demo: one kind, or all. A new kind adds an item. */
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
      names={{
        ants: texts.enemyAnts,
        mosquitoes: texts.enemyMosquitoes,
        caterpillars: texts.enemyCaterpillars,
        earwigs: texts.enemyEarwigs,
        beetles: texts.enemyBeetles,
        bombardiers: texts.enemyBombardiers,
        stinkbugs: texts.enemyStinkbugs,
        wasps: texts.enemyWasps,
        weavers: texts.enemyWeavers,
        all: texts.enemyAll,
      }}
      columns={4}
      wide="all"
      value={enemies}
      onChange={onChange}
    />
  );
}

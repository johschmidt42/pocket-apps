import { ENEMY_CHOICES, type EnemyChoice } from "../content/waves.ts";
import { TitleChoice } from "./title-choice.tsx";
import { useTexts } from "./texts.ts";

/** The choice of the enemies on the title screen of the demo: one kind, or all. */
export function EnemyChoiceSwitch({
  enemies,
  onChange,
}: {
  enemies: EnemyChoice;
  onChange: (enemies: EnemyChoice) => void;
}) {
  const texts = useTexts();
  return (
    <TitleChoice
      label={texts.enemies}
      choices={ENEMY_CHOICES}
      names={{
        ants: texts.enemyAnts,
        mosquitoes: texts.enemyMosquitoes,
        caterpillars: texts.enemyCaterpillars,
        earwigs: texts.enemyEarwigs,
        beetles: texts.enemyBeetles,
        bombardiers: texts.enemyBombardiers,
        all: texts.enemyAll,
      }}
      value={enemies}
      onChange={onChange}
    />
  );
}

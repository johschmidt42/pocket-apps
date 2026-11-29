import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId } from "react";
import { ENEMY_CHOICES, type EnemyChoice } from "../content/waves.ts";
import { ACTION_FONT } from "./action-font.ts";
import { CHOICE_ITEM } from "./choice-style.ts";
import { useTexts, type Texts } from "./texts.ts";

/** The name of each choice on the screen. */
const NAME: Record<EnemyChoice, (texts: Texts) => string> = {
  ants: (texts) => texts.enemyAnts,
  mosquitoes: (texts) => texts.enemyMosquitoes,
  caterpillars: (texts) => texts.enemyCaterpillars,
  earwigs: (texts) => texts.enemyEarwigs,
  beetles: (texts) => texts.enemyBeetles,
  bombardiers: (texts) => texts.enemyBombardiers,
  all: (texts) => texts.enemyAll,
};

/** The choice of the enemies on the title screen of the demo: one kind, or all. */
export function EnemyChoiceSwitch({
  enemies,
  onChange,
}: {
  enemies: EnemyChoice;
  onChange: (enemies: EnemyChoice) => void;
}) {
  const texts = useTexts();
  const label = useId();
  return (
    <div className={cn(ACTION_FONT, "flex flex-col items-center gap-[0.6cqw] tracking-wider")}>
      <p id={label} className="text-[1.1cqw] tracking-[0.3em] text-[#b9c4b0]">
        {texts.enemies}
      </p>
      <ToggleGroup
        type="single"
        spacing={0}
        aria-labelledby={label}
        value={enemies}
        onValueChange={(value) => {
          // A click on the choice that is already on gives no value. The choice stays.
          if (isOneOf(ENEMY_CHOICES, value)) onChange(value);
        }}
      >
        {ENEMY_CHOICES.map((choice) => (
          <ToggleGroupItem
            key={choice}
            value={choice}
            className={cn(
              CHOICE_ITEM,
              "border-[0.15cqw] px-[1.6cqw] py-[0.5cqw] text-[1.5cqw] first:rounded-l-[0.8cqw] last:rounded-r-[0.8cqw]",
            )}
          >
            {NAME[choice](texts)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

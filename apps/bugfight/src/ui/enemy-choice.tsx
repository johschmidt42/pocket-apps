import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ENEMY_CHOICES, type EnemyChoice } from "../content/waves.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts, type Texts } from "./texts.ts";

/** The name of each choice on the screen. */
const NAME: Record<EnemyChoice, (texts: Texts) => string> = {
  ants: (texts) => texts.enemyAnts,
  mosquitoes: (texts) => texts.enemyMosquitoes,
  both: (texts) => texts.enemyBoth,
};

/** The choice of the enemies on the title screen of the demo: ants, mosquitoes, or both. */
export function EnemyChoiceSwitch({
  enemies,
  onChange,
}: {
  enemies: EnemyChoice;
  onChange: (enemies: EnemyChoice) => void;
}) {
  const texts = useTexts();
  return (
    <div className={cn(ACTION_FONT, "flex flex-col items-center gap-[0.6cqw] tracking-wider")}>
      <p id="enemy-choice" className="text-[1.1cqw] tracking-[0.3em] text-[#b9c4b0]">
        {texts.enemies}
      </p>
      <ToggleGroup
        type="single"
        spacing={0}
        aria-labelledby="enemy-choice"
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
            // The choice that is on has the colors of the main button of the game.
            className="h-auto -skew-x-6 border-[0.15cqw] border-[#ff9a1f] bg-[rgb(8_14_10/0.62)] px-[1.6cqw] py-[0.5cqw] text-[1.5cqw] text-[#f4f7ee] italic first:rounded-l-[0.8cqw] last:rounded-r-[0.8cqw] hover:bg-[rgb(8_14_10/0.8)] hover:text-[#ffd83a] data-[state=on]:bg-[linear-gradient(180deg,#ffe45c,#ff9a1f)] data-[state=on]:text-[#1a0508]"
          >
            {NAME[choice](texts)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

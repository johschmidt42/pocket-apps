import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useState } from "react";
import { MAX_KINDS, toggleChoice, WAVE_CHOICES, type Round } from "../content/rounds.ts";
import type { EnemyChoice } from "../content/waves.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { ENEMY_ICONS } from "./enemy-icons.tsx";
import { useTexts } from "./texts.ts";

/** The numbers of the waves as the values of their buttons. */
const WAVE_VALUES = ["0", "1", "2", "3", "4"] as const;

/**
 * The waves of the round on the setup screen: a row of the waves, each with the small icons of its enemies, and under
 * it the grid of the enemies of the wave that is on, in two rows of 11. A click on an enemy puts it into the wave or
 * takes it out. A wave has at most `MAX_KINDS` enemies: then the other enemies are off. An empty wave is not played.
 * The name of the enemy under the mouse or under the keyboard shows at the end of the row of the waves. The grid has
 * no line of its own for its label: the panel must fit without a scrollbar.
 */
export function RoundChoice({
  round,
  shown,
  onChange,
}: {
  round: Round;
  /** The wave that is on, from 0. */
  shown: number;
  onChange: (round: Round, shown: number) => void;
}) {
  const texts = useTexts();
  const wavesId = useId();
  const enemiesId = useId();
  const [pointed, setPointed] = useState<EnemyChoice | null>(null);
  const [focused, setFocused] = useState<EnemyChoice | null>(null);
  const choices = round.waves[shown] ?? [];
  const full = choices.length >= MAX_KINDS;
  const named = pointed ?? focused;
  return (
    <div className="flex flex-col gap-[0.35cqw]">
      <div className="flex items-center gap-[0.8cqw]">
        <p id={wavesId} className={MENU_LABEL}>
          {texts.waves}
        </p>
        <ToggleGroup
          type="single"
          aria-labelledby={wavesId}
          className="grid w-[60%] grid-cols-5 gap-[0.4cqw]"
          value={WAVE_VALUES[shown]}
          onValueChange={(next) => {
            // A click on the wave that is on gives no value. The choice stays.
            if (isOneOf(WAVE_VALUES, next)) onChange(round, Number(next));
          }}
        >
          {round.waves.map((wave, index) => (
            <ToggleGroupItem
              // The waves are fixed places of the round: their number is their key.
              key={WAVE_VALUES[index]}
              value={WAVE_VALUES[index] ?? "0"}
              className={cn(
                MENU_ITEM,
                "min-w-0 gap-[0.3cqw] px-[0.4cqw] py-[0.15cqw] text-[1.1cqw]",
              )}
            >
              <span aria-hidden="true">{index + 1}</span>
              {wave.map((choice) => (
                <svg
                  key={choice}
                  viewBox="0 0 40 40"
                  role="presentation"
                  aria-hidden="true"
                  className="size-[1.7cqw]"
                >
                  {ENEMY_ICONS[choice]}
                </svg>
              ))}
              <span className="sr-only">
                {`${texts.wave} ${String(index + 1)}: ${
                  wave.length === 0
                    ? texts.emptyWave
                    : wave.map((choice) => texts.enemyChoiceNames[choice]).join(", ")
                }`}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {/* Only for the eyes: a screen reader reads the name of each item. */}
        <span
          aria-hidden="true"
          className="min-w-0 truncate text-[1.15cqw] leading-none text-[#ffd83a] italic"
        >
          {named === null ? "" : texts.enemyChoiceNames[named]}
        </span>
      </div>
      {/* The label of the grid, for a screen reader. The eyes see the wave that is on. */}
      <p id={enemiesId} className="sr-only">
        {`${texts.enemiesOfWave} ${String(shown + 1)} (${String(choices.length)}/${String(MAX_KINDS)})`}
      </p>
      <ToggleGroup
        type="multiple"
        aria-labelledby={enemiesId}
        className="grid w-full grid-cols-11 gap-[0.35cqw]"
        value={choices}
        onValueChange={(next) => {
          // One click puts one enemy in or takes one out: the one that differs.
          const changed =
            next.find((choice) => !choices.some((other) => other === choice)) ??
            choices.find((choice) => !next.includes(choice));
          if (changed !== undefined && isOneOf(WAVE_CHOICES, changed)) {
            onChange(toggleChoice(round, shown, changed), shown);
          }
        }}
      >
        {WAVE_CHOICES.map((choice) => (
          <ToggleGroupItem
            key={choice}
            value={choice}
            // A full wave takes no more enemies (`toggleChoice()` keeps the round). Its own enemies can still go out. The
            // other items look off, but they are not disabled: they still show their names under the mouse.
            aria-disabled={full && !choices.includes(choice)}
            onPointerEnter={() => {
              setPointed(choice);
            }}
            onPointerLeave={() => {
              setPointed(null);
            }}
            onFocus={() => {
              setFocused(choice);
            }}
            onBlur={() => {
              setFocused(null);
            }}
            className={cn(
              MENU_ITEM,
              "min-w-0 px-[0.2cqw] py-[0.15cqw] aria-disabled:cursor-not-allowed aria-disabled:opacity-35",
            )}
          >
            <svg
              viewBox="0 0 40 40"
              role="presentation"
              aria-hidden="true"
              className="size-[2.5cqw]"
            >
              {ENEMY_ICONS[choice]}
            </svg>
            <span className="sr-only">{texts.enemyChoiceNames[choice]}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

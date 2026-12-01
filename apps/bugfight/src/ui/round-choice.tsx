import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useState } from "react";
import type { ReactNode } from "react";
import {
  MAX_KINDS,
  RANDOM,
  toggleChoice,
  WAVE_ITEMS,
  type Round,
  type WaveItem,
} from "../content/rounds.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { ENEMY_ICONS } from "./enemy-icons.tsx";
import { useTexts, type Texts } from "./texts.ts";

/** The dice of a random wave: a white die with five pips, a little turned. */
const DICE_ICON = (
  <g transform="rotate(-12 20 20)">
    <rect
      x="7"
      y="7"
      width="26"
      height="26"
      rx="6"
      fill="#f4f7ee"
      stroke="#1a0508"
      strokeWidth="2"
    />
    <circle cx="14" cy="14" r="2.6" fill="#1a0508" />
    <circle cx="26" cy="14" r="2.6" fill="#1a0508" />
    <circle cx="20" cy="20" r="2.6" fill="#c2452a" />
    <circle cx="14" cy="26" r="2.6" fill="#1a0508" />
    <circle cx="26" cy="26" r="2.6" fill="#1a0508" />
  </g>
);

/** The icon of an item of a wave: an enemy, or the dice. */
const iconOf = (item: WaveItem): ReactNode => (item === RANDOM ? DICE_ICON : ENEMY_ICONS[item]);

/** The name of an item of a wave. */
const nameOf = (item: WaveItem, texts: Texts): string =>
  item === RANDOM ? texts.randomWave : texts.enemyChoiceNames[item];

/** The numbers of the waves as the values of their buttons. */
const WAVE_VALUES = ["0", "1", "2", "3", "4"] as const;

/**
 * The waves of the round on the setup screen: a row of the waves, each with the small icons of its enemies, and under
 * it the grid of the enemies of the wave that is on, in two rows of 12, with the dice at the end. A click on an enemy
 * puts it into the wave or takes it out. A wave has at most `MAX_KINDS` enemies: then the other enemies are off. The
 * dice makes the wave a random wave (see `rollRound()`). An empty wave is not played.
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
  const [pointed, setPointed] = useState<WaveItem | null>(null);
  const [focused, setFocused] = useState<WaveItem | null>(null);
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
                  {iconOf(choice)}
                </svg>
              ))}
              <span className="sr-only">
                {`${texts.wave} ${String(index + 1)}: ${
                  wave.length === 0
                    ? texts.emptyWave
                    : wave.map((choice) => nameOf(choice, texts)).join(", ")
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
          {named === null ? "" : nameOf(named, texts)}
        </span>
      </div>
      {/* The label of the grid, for a screen reader. The eyes see the wave that is on. */}
      <p id={enemiesId} className="sr-only">
        {`${texts.enemiesOfWave} ${String(shown + 1)} (${String(choices.length)}/${String(MAX_KINDS)})`}
      </p>
      <ToggleGroup
        type="multiple"
        aria-labelledby={enemiesId}
        className="grid w-full grid-cols-12 gap-[0.3cqw]"
        value={choices}
        onValueChange={(next) => {
          // One click puts one enemy in or takes one out: the one that differs.
          const changed =
            next.find((choice) => !choices.some((other) => other === choice)) ??
            choices.find((choice) => !next.includes(choice));
          if (changed !== undefined && isOneOf(WAVE_ITEMS, changed)) {
            onChange(toggleChoice(round, shown, changed), shown);
          }
        }}
      >
        {WAVE_ITEMS.map((choice) => (
          <ToggleGroupItem
            key={choice}
            value={choice}
            // A full wave takes no more enemies (`toggleChoice()` keeps the round). Its own enemies can still go out. The
            // other items look off, but they are not disabled: they still show their names under the mouse.
            aria-disabled={full && choice !== RANDOM && !choices.includes(choice)}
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
              {iconOf(choice)}
            </svg>
            <span className="sr-only">{nameOf(choice, texts)}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useState } from "react";
import type { ReactNode } from "react";
import {
  FAMILIES,
  FAMILY_CHOICES,
  familyOf,
  FIGHTS,
  MAX_KINDS,
  RANDOM,
  toggleChoice,
  WAVE_ITEMS,
  type Family,
  type Round,
  type WaveItem,
} from "../content/rounds.ts";
import { BOSS_CHOICES, type BossChoice } from "../content/waves.ts";
import { ACTION_FONT } from "./action-font.ts";
import { MENU_ITEM } from "./choice-style.ts";
import { BOSS_ICONS, ENEMY_ICONS } from "./enemy-icons.tsx";
import { useTexts, type Texts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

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

/** An item of a grid: an item of a wave, or a boss. */
type GridItem = WaveItem | BossChoice;

/** The icon of an item of a grid: an enemy, the dice or a boss. */
function iconOf(item: GridItem): ReactNode {
  if (isOneOf(BOSS_CHOICES, item)) return BOSS_ICONS[item];
  return item === RANDOM ? DICE_ICON : ENEMY_ICONS[item];
}

/** The name of an item of a grid. */
function nameOf(item: GridItem, texts: Texts): string {
  if (isOneOf(BOSS_CHOICES, item)) return texts.bossNames[item];
  return item === RANDOM ? texts.randomWave : texts.enemyChoiceNames[item];
}

/** The content of an item of a grid: its icon, and its name only for a screen reader. */
function gridIcon(item: GridItem, texts: Texts): ReactNode {
  return (
    <>
      <svg viewBox="0 0 40 40" role="presentation" aria-hidden="true" className="size-[2.6cqw]">
        {iconOf(item)}
      </svg>
      <span className="sr-only">{nameOf(item, texts)}</span>
    </>
  );
}

/** The look of an item in a grid: an icon, and its name only for a screen reader. */
const GRID_ITEM = cn(
  MENU_ITEM,
  "min-w-0 px-[0.2cqw] py-[0.15cqw] aria-disabled:cursor-not-allowed aria-disabled:opacity-35",
);

/**
 * The part under the first row: the families and the enemies, or the bosses. The bosses are one row: they get the
 * height of the two rows (measured in Chrome at 1280 × 720: 5.46 cqw), so that nothing moves when the player switches
 * the tabs.
 */
const LOWER_PART = "flex min-h-[5.5cqw] flex-col gap-[0.35cqw]";

/** The numbers of the waves as the values of their buttons. */
const WAVE_VALUES = ["0", "1", "2", "3", "4"] as const;

/**
 * The round on the setup screen. Two tabs at the start of the first row choose what the round fights: its waves or a
 * boss.
 * - Waves: a row of the waves, each with the small icons of its enemies. Under it, the families of the enemies (a
 *   yellow dot marks a family that has an enemy in the wave), and under them the enemies of the family that is on, in
 *   one row of 15 with the dice at the end. Until chapter 5, all enemies were in one grid of two rows: with 45 enemies,
 *   the icons got too small. A click on an enemy puts it into the wave or takes it out. A wave has at most `MAX_KINDS`
 *   enemies: then the other enemies are off. The dice makes the wave a random wave (see `rollRound()`). An empty wave is
 *   not played.
 * - Bosses: the grid of the bosses. A click chooses the boss. The round keeps its waves for the next fight with waves.
 * The name of the item under the mouse or under the keyboard shows at the end of the row of the families. With the
 * bosses, it shows at the end of the first row (else the name of the boss that is on). The grids have no line of their
 * own for their label: the panel must fit without a scrollbar. Nothing moves when the player chooses: the families keep
 * the room of their dots, and the bosses take the room of the families and the enemies (the user, 2026-12-21).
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
  const play = useUiSound();
  /** Each choice clicks. */
  function choose(next: Round, wave: number): void {
    play("uiChoice");
    onChange(next, wave);
  }
  const wavesId = useId();
  const enemiesId = useId();
  const bossesId = useId();
  const [pointed, setPointed] = useState<GridItem | null>(null);
  const [focused, setFocused] = useState<GridItem | null>(null);
  const choices = round.waves[shown] ?? [];
  const full = choices.length >= MAX_KINDS;
  const [family, setFamily] = useState<Family>(() => familyOf(choices[0] ?? RANDOM) ?? "ants");
  /** The items of the grid of the enemies: the family that is on, and the dice. */
  const items: readonly WaveItem[] = [...FAMILY_CHOICES[family], RANDOM];
  const named = pointed ?? focused ?? (round.fight === "boss" ? round.boss : null);
  /** The events of an item of a grid that show its name. */
  const naming = (item: GridItem) => ({
    onPointerEnter: () => {
      setPointed(item);
    },
    onPointerLeave: () => {
      setPointed(null);
    },
    onFocus: () => {
      setFocused(item);
    },
    onBlur: () => {
      setFocused(null);
    },
  });
  /** The name of the item under the mouse or the keyboard. Only for the eyes: a screen reader reads the name of each item. */
  const nameTag = (
    <span
      aria-hidden="true"
      className="min-w-0 truncate pr-[0.2em] text-[1.15cqw] leading-[1.35] text-[#ffd83a] italic"
    >
      {named === null ? "" : nameOf(named, texts)}
    </span>
  );
  return (
    <div className="flex flex-col gap-[0.35cqw]">
      {/* As high as the buttons of the waves, also with the bosses (measured in Chrome at 1280 × 720: 2.17 cqw with an icon). */}
      <div className="flex min-h-[2.2cqw] items-center gap-[0.8cqw]">
        <ToggleGroup
          type="single"
          aria-label={texts.fightKind}
          className="flex shrink-0 gap-[0.3cqw]"
          value={round.fight}
          onValueChange={(next) => {
            // A click on the tab that is on gives no value. The choice stays.
            if (isOneOf(FIGHTS, next)) choose({ ...round, fight: next }, shown);
          }}
        >
          {FIGHTS.map((fight) => (
            <ToggleGroupItem
              key={fight}
              value={fight}
              className={cn(
                MENU_ITEM,
                ACTION_FONT,
                "px-[0.6cqw] py-[0.2cqw] text-[1cqw] leading-none tracking-[0.15em] not-italic",
              )}
            >
              {texts.fightNames[fight]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {/* The label of the row of the waves, for a screen reader. The eyes see the tab "Waves". */}
        <p id={wavesId} className="sr-only">
          {texts.waves}
        </p>
        {round.fight === "waves" ? (
          <ToggleGroup
            type="single"
            aria-labelledby={wavesId}
            className="grid min-w-0 flex-1 grid-cols-5 gap-[0.4cqw]"
            value={WAVE_VALUES[shown]}
            onValueChange={(next) => {
              // A click on the wave that is on gives no value. The choice stays.
              if (isOneOf(WAVE_VALUES, next)) choose(round, Number(next));
            }}
          >
            {round.waves.map((wave, index) => (
              <ToggleGroupItem
                // The waves are fixed places of the round: their number is their key.
                key={WAVE_VALUES[index]}
                value={WAVE_VALUES[index] ?? "0"}
                className={cn(MENU_ITEM, "min-w-0 gap-0 px-[0.4cqw] py-[0.15cqw] text-[1.1cqw]")}
              >
                <span aria-hidden="true" className="mr-[0.3cqw]">
                  {index + 1}
                </span>
                {/* The icons overlap a little: three enemies fit into the button. */}
                {wave.map((choice) => (
                  <svg
                    key={choice}
                    viewBox="0 0 40 40"
                    role="presentation"
                    aria-hidden="true"
                    className="-mx-[0.15cqw] size-[1.7cqw] shrink-0"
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
        ) : null}
        {round.fight === "boss" ? nameTag : null}
      </div>
      {/* The bosses take the room of the families and the enemies (`LOWER_PART`): the panel keeps its height. */}
      <div className={LOWER_PART}>
        {round.fight === "boss" ? (
          <>
            <p id={bossesId} className="sr-only">
              {texts.bossOfFight}
            </p>
            <ToggleGroup
              type="single"
              aria-labelledby={bossesId}
              // All bosses in one row, also when a new boss comes: then each item gets a little narrower.
              className="grid w-full auto-cols-fr grid-flow-col gap-[0.3cqw]"
              value={round.boss}
              onValueChange={(next) => {
                // A click on the boss that is on gives no value. The choice stays.
                if (isOneOf(BOSS_CHOICES, next)) choose({ ...round, boss: next }, shown);
              }}
            >
              {BOSS_CHOICES.map((boss) => (
                <ToggleGroupItem key={boss} value={boss} {...naming(boss)} className={GRID_ITEM}>
                  {gridIcon(boss, texts)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </>
        ) : (
          <>
            {/* The families, and at their right the name of the enemy under the mouse: the row of the waves has no room
              for it. */}
            <div className="flex items-center gap-[0.8cqw]">
              <ToggleGroup
                type="single"
                aria-label={texts.families}
                className="flex shrink-0 gap-[0.3cqw]"
                value={family}
                onValueChange={(next) => {
                  // A click on the family that is on gives no value. The choice stays.
                  if (!isOneOf(FAMILIES, next)) return;
                  play("uiChoice");
                  setFamily(next);
                }}
              >
                {FAMILIES.map((one) => (
                  <ToggleGroupItem
                    key={one}
                    value={one}
                    className={cn(
                      MENU_ITEM,
                      "gap-[0.4cqw] px-[0.8cqw] py-[0.15cqw] text-[1.05cqw]",
                    )}
                  >
                    {texts.familyNames[one]}
                    {/* The dot keeps its room when it is off: the families do not move when the wave changes. */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-[0.5cqw] rounded-full border border-black/60 bg-[#ffd83a]",
                        !choices.some((choice) => familyOf(choice) === one) && "invisible",
                      )}
                    />
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {nameTag}
            </div>
            {/* The label of the grid, for a screen reader. The eyes see the wave that is on. */}
            <p id={enemiesId} className="sr-only">
              {`${texts.enemiesOfWave} ${String(shown + 1)} (${String(choices.length)}/${String(MAX_KINDS)})`}
            </p>
            <ToggleGroup
              type="multiple"
              aria-labelledby={enemiesId}
              className="grid w-full grid-cols-15 gap-[0.3cqw]"
              value={choices}
              onValueChange={(next) => {
                // One click puts one enemy in or takes one out: the one that differs.
                const changed =
                  next.find((choice) => !choices.some((other) => other === choice)) ??
                  choices.find((choice) => !next.includes(choice));
                if (changed !== undefined && isOneOf(WAVE_ITEMS, changed)) {
                  choose(toggleChoice(round, shown, changed), shown);
                }
              }}
            >
              {items.map((choice) => (
                <ToggleGroupItem
                  key={choice}
                  value={choice}
                  // A full wave takes no more enemies (`toggleChoice()` keeps the round). Its own enemies can still go out. The
                  // other items look off, but they are not disabled: they still show their names under the mouse.
                  aria-disabled={full && choice !== RANDOM && !choices.includes(choice)}
                  {...naming(choice)}
                  className={GRID_ITEM}
                >
                  {gridIcon(choice, texts)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </>
        )}
      </div>
    </div>
  );
}

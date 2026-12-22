import { isOneOf } from "@pocket-apps/core/one-of";
import { useState } from "react";
import { FORK_WAYS } from "../content/forks.ts";
import { canTakeOff, gearOf, type GearItem } from "../content/gear.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import { placed } from "../render/bench-places.ts";
import type { CampaignProgress } from "../schema.ts";
import { BackButton } from "./back-button.tsx";
import { BasicsBoard } from "./basics-board.tsx";
import { BenchBubble } from "./bench-bubble.tsx";
import { BenchHead } from "./bench-head.tsx";
import { BenchThing } from "./bench-thing.tsx";
import { BenchZones } from "./bench-zones.tsx";
import { useTexts } from "./texts.ts";
import { TakeOffMark } from "./take-off-mark.tsx";
import { useUiSound } from "./ui-sound.ts";
import { wayText } from "./way-text.ts";
import { stepsHad, stepValues } from "./step-values.ts";
import { WayCoins, WayTrays } from "./way-pairs.tsx";
import { WornGear } from "./worn-gear.tsx";
import { UseTag } from "./use-tag.tsx";

/**
 * The gear of Seven, from the map or a workshop (the user's wish, 2026-12-13): all ways, special weapons and talismans that he owns lie
 * on the workbench. A click uses one from now on, for free. The other way of the same fork, or the special weapon or the
 * talisman without a place, goes back to the bench. A click on a talisman that he wears takes it off.
 *
 * In a game, the player only looks at the gear (the user, 2026-12-22): the bubble says what each thing does, and no click
 * changes anything.
 */
export function GearScreen({
  progress,
  highest,
  onWear,
  onHover,
  onBack,
}: {
  progress: CampaignProgress;
  /** The highest fire power of this chapter: the board of the basics shows it. */
  highest: number;
  /** Uses a thing, or takes it off. Null in a game: the player only looks. */
  onWear: ((item: GearItem) => void) | null;
  /** The thing under the pointer or with the focus, or null: it grows and glows in the picture. */
  onHover: (item: WorkbenchItem | null) => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const [shown, setShown] = useState<GearItem | null>(null);
  const gear = gearOf(progress);
  const worn = new Set(gear.filter((one) => one.worn).map(({ item }) => item));
  const items = gear.map(({ item }) => item);
  const things = placed(items, "gear");
  /** What a thing does: a way does it at the step that Seven has. */
  const textOf = (item: GearItem) =>
    isOneOf(FORK_WAYS, item)
      ? wayText(texts, item, progress.ways[item] ?? 1)
      : texts.itemTexts[item];
  /** A thing with all its steps, for the bubble. Where the later ones are for sale does not matter here. */
  const ladderOf = (item: GearItem) => {
    const values = stepValues(texts, item);
    if (values === null) return null;
    const has = stepsHad(progress, item);
    return { values, steps: { has, here: values.length, all: values.length } };
  };
  return (
    <section className="absolute inset-0">
      <BenchHead
        title={texts.gear}
        hint={null}
        line={onWear === null ? texts.gearLook : texts.gearHint}
        back
      />
      <BenchZones items={items} layout="gear" />
      <WayTrays items={items} layout="gear" progress={progress} />
      <BasicsBoard progress={progress} most={highest} layout="gear" />
      <BenchBubble
        tail={false}
        name={shown === null ? null : texts.itemNames[shown]}
        text={
          shown !== null
            ? texts.itemTexts[shown]
            : onWear === null
              ? texts.gearLookBubble
              : texts.talismanPlaces(progress.talismans.places)
        }
        ladder={shown === null ? null : ladderOf(shown)}
      />
      <ul>
        {things.map(({ item, place }) => {
          const name = texts.itemNames[item];
          const used = worn.has(item);
          /** A talisman that he wears comes off with a click. The other things are always in use. */
          const loose = onWear !== null && used && canTakeOff(item);
          const label = loose
            ? texts.takeItemOff(name)
            : used
              ? `${name}: ${texts.worn}`
              : onWear === null
                ? `${name}: ${textOf(item)}`
                : texts.wearItem(name, textOf(item));
          const bright = onWear !== null && !isOneOf(FORK_WAYS, item);
          return (
            <BenchThing
              key={item}
              place={place}
              name={isOneOf(FORK_WAYS, item) ? texts.wayShortNames[item] : name}
              label={label}
              small
              look={used ? "worn" : bright ? "open" : "aside"}
              used={used}
              onPick={
                onWear === null || (used && !loose)
                  ? null
                  : () => {
                      play("talismanWorn");
                      onWear(item);
                    }
              }
              onPoint={(on) => {
                setShown(on ? item : null);
                onHover(on ? item : null);
              }}
            >
              {!used && onWear !== null && <UseTag />}
              {loose && <TakeOffMark />}
            </BenchThing>
          );
        })}
      </ul>
      <WayCoins items={items} layout="gear" progress={progress} onWear={onWear} />
      <div className="absolute top-[7.4%] right-[8.6%]">
        <WornGear progress={progress} named={false} row />
      </div>
      <BackButton onBack={onBack} />
    </section>
  );
}

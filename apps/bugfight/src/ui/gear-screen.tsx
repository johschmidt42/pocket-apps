import { isOneOf } from "@pocket-apps/core/one-of";
import { useState } from "react";
import { FORK_WAYS, WAY_STEPS } from "../content/forks.ts";
import { canTakeOff, gearOf, type GearItem } from "../content/gear.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import { placed } from "../render/bench-places.ts";
import type { CampaignProgress } from "../schema.ts";
import { ActionButton } from "./action-button.tsx";
import { BenchBubble } from "./bench-bubble.tsx";
import { BenchHead } from "./bench-head.tsx";
import { BenchThing } from "./bench-thing.tsx";
import { BenchZones } from "./bench-zones.tsx";
import { useTexts } from "./texts.ts";
import { TakeOffMark } from "./take-off-mark.tsx";
import { useUiSound } from "./ui-sound.ts";
import { wayText } from "./way-text.ts";
import { WayCoins, WayTrays } from "./way-pairs.tsx";
import { WeaponGauges } from "./weapon-gauges.tsx";
import { WornGear } from "./worn-gear.tsx";
import { UseTag } from "./use-tag.tsx";

/**
 * The gear of Seven, from the map or a workshop (the user's wish, 2026-12-13): all ways, special weapons and talismans that he owns lie
 * on the workbench. A click uses one from now on, for free. The other way of the same fork, or the special weapon or the
 * talisman without a place, goes back to the bench. A click on a talisman that he wears takes it off.
 */
export function GearScreen({
  progress,
  highest,
  onWear,
  onHover,
  onBack,
}: {
  progress: CampaignProgress;
  /** The highest fire power of this chapter: the label at the weapon shows it. */
  highest: number;
  onWear: (item: GearItem) => void;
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
  /** A way of a fork with all its steps, for the bubble. Where the later ones are for sale does not matter here. */
  const ladder =
    shown !== null && isOneOf(FORK_WAYS, shown)
      ? { way: shown, steps: { has: progress.ways[shown] ?? 1, here: WAY_STEPS, all: WAY_STEPS } }
      : null;
  return (
    <section className="absolute inset-0">
      <BenchHead title={texts.gear} hint={null} line={texts.gearHint} />
      <BenchZones items={items} layout="gear" />
      <WayTrays items={items} layout="gear" progress={progress} />
      <WeaponGauges progress={progress} most={highest} layout="gear" />
      <BenchBubble
        name={shown === null ? null : texts.itemNames[shown]}
        text={
          shown === null ? texts.talismanPlaces(progress.talismans.places) : texts.itemTexts[shown]
        }
        ladder={ladder}
      />
      <ul>
        {things.map(({ item, place }) => {
          const name = texts.itemNames[item];
          const used = worn.has(item);
          /** A talisman that he wears comes off with a click. The other things are always in use. */
          const loose = used && canTakeOff(item);
          const label = loose ? texts.takeItemOff(name) : `${name}: ${texts.worn}`;
          return (
            <BenchThing
              key={item}
              place={place}
              name={isOneOf(FORK_WAYS, item) ? texts.wayShortNames[item] : name}
              label={used ? label : texts.wearItem(name, textOf(item))}
              small
              look={used ? "worn" : isOneOf(FORK_WAYS, item) ? "aside" : "open"}
              used={used}
              onPick={
                used && !loose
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
              {!used && <UseTag />}
              {loose && <TakeOffMark />}
            </BenchThing>
          );
        })}
      </ul>
      <WayCoins items={items} layout="gear" progress={progress} onWear={onWear} />
      <div className="absolute top-[34.4%] right-[1.6%]">
        <WornGear progress={progress} named={false} row />
      </div>
      <div className="absolute bottom-[0.7cqw] left-[28.7%] -translate-x-1/2">
        <ActionButton main sound="uiBack" onClick={onBack}>
          {texts.back}
        </ActionButton>
      </div>
    </section>
  );
}

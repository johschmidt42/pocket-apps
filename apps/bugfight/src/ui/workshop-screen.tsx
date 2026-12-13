import { isOneOf } from "@pocket-apps/core/one-of";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Lock } from "lucide-react";
import { useState } from "react";
import type { WorkshopGreeting } from "../content/campaign.ts";
import { FORK_WAYS, FORKS, wayAt } from "../content/forks.ts";
import { PLAYER } from "../content/tuning.ts";
import {
  canTake,
  offersIn,
  type Offer,
  type Shop,
  type WorkbenchItem,
} from "../content/workshop.ts";
import { placed } from "../render/bench-places.ts";
import type { CampaignProgress } from "../schema.ts";
import { ACTION_FONT } from "./action-font.ts";
import { ActionButton } from "./action-button.tsx";
import { BenchBubble } from "./bench-bubble.tsx";
import { BenchHead } from "./bench-head.tsx";
import { BenchThing, type ThingLook } from "./bench-thing.tsx";
import { BenchZones } from "./bench-zones.tsx";
import { DoneMark } from "./done-mark.tsx";
import { JarPicture } from "./jar-picture.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import { wayText } from "./way-text.ts";
import { WeaponGauges } from "./weapon-gauges.tsx";

/** The look of an offer on the bench. */
function lookOf({ state }: Offer): ThingLook {
  switch (state.kind) {
    case "free":
      return "gift";
    case "price":
      return state.missing === 0 ? "open" : "poor";
    case "taken":
    case "most":
    case "all":
      return "done";
  }
}

/** The words for a thing of which there is nothing more to buy. */
function allText({ item, steps }: Offer, texts: ReturnType<typeof useTexts>): string {
  if (item === "spot") return texts.spotsFull;
  return steps === null ? texts.owned : texts.fullyUpgraded;
}

/** The line about the state of an offer on its tag: its price, what Seven lacks, or why there is nothing to buy. */
function StateLine({ offer }: { offer: Offer }) {
  const { state } = offer;
  const texts = useTexts();
  switch (state.kind) {
    case "free":
      return <span>{texts.wayFree}</span>;
    case "price":
      return state.missing === 0 ? (
        <span className="rounded-full bg-[#2f7d23] px-[0.8cqw] py-[0.1cqw] text-white">
          {texts.pollenPrice(state.price)}
        </span>
      ) : (
        <>
          <span>{texts.pollenPrice(state.price)}</span>
          <span className="rounded-full bg-[#8f1d14] px-[0.7cqw] py-[0.1cqw] text-[1cqw] text-white">
            {texts.pollenMissing(state.missing)}
          </span>
        </>
      );
    case "taken":
      return <DoneMark>{texts.wayTaken}</DoneMark>;
    case "most":
      return (
        <span className="flex items-center justify-center gap-[0.3cqw] text-[1cqw] text-[#ffcf7a]">
          <Lock className="size-[1cqw] shrink-0" />
          {texts.moreLater}
        </span>
      );
    case "all":
      return <DoneMark>{allText(offer, texts)}</DoneMark>;
  }
}

/**
 * The workshop of the mechanic (see CAMPAIGN.md): the workbench (`render/workbench-view.ts`) fills the picture, and
 * the offers lie on it as things, each in its zone: the "Kernspucker", the special weapon and the talismans. Over each
 * thing lies a button with a tag (`BenchThing`): the player sees at a look what he can buy, what is too dear for him, and
 * what this chapter does not sell. The thing under the pointer grows and glows in the picture, and the mechanic says what
 * it does. The jar at the top left shows the pollen of Seven. At a fork, one of its two ways is free: the player can
 * change it until "Continue", which shows only after the choice.
 */
export function WorkshopScreen({
  greeting,
  shop,
  highest,
  wayFree,
  canGo,
  progress,
  onBuy,
  onHover,
  onDone,
}: {
  /** What the mechanic says. */
  greeting: WorkshopGreeting;
  /** What the workshop sells, and its fork. */
  shop: Shop;
  /** The highest fire power of this chapter: the label at the weapon shows it. */
  highest: number;
  /** True while the choice at the fork is free. */
  wayFree: boolean;
  /** True if the player can go on: at a fork only after the choice. */
  canGo: boolean;
  progress: CampaignProgress;
  /** Seven gets this thing, for its price or for free. */
  onBuy: (item: WorkbenchItem) => void;
  /** The thing under the pointer or with the focus, or null: it grows and glows in the picture. */
  onHover: (item: WorkbenchItem | null) => void;
  onDone: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const [shown, setShown] = useState<WorkbenchItem | null>(null);
  const [bought, setBought] = useState(false);
  const offers = offersIn(shop, progress, wayFree);
  const items = offers.map(({ item }) => item);
  const places = new Map(placed(items, "shop").map(({ item, place }) => [item, place]));

  /** What a thing does: for a way that Seven has, what its next step does, or what his step does if none is for sale. */
  const textOf = ({ item, steps, state }: Offer): string => {
    if (item === "spot") {
      return `${texts.itemTexts.spot} ${texts.spotsOwned(progress.spots, PLAYER.spots)}.`;
    }
    if (isOneOf(FORK_WAYS, item) && steps !== null && steps.has > 0) {
      return state.kind === "price"
        ? texts.nextStep(wayText(texts, item, steps.has + 1))
        : wayText(texts, item, steps.has);
    }
    return texts.itemTexts[item];
  };
  const labelOf = (offer: Offer): string => {
    const { item, steps, state } = offer;
    const name = `${texts.itemNames[item]}${used(offer) ? ` (${texts.worn})` : ""}`;
    const text = `${steps === null ? "" : `${texts.stepsOf(steps.has, steps.all)} `}${textOf(offer)}`;
    switch (state.kind) {
      case "free":
        return texts.takeWay(name, text);
      case "price":
        return state.missing === 0
          ? texts.buyOffer(name, text, state.price)
          : `${name}: ${text} ${texts.pollenPrice(state.price)}. ${texts.pollenMissing(state.missing)}`;
      case "taken":
        return `${name}: ${texts.wayTaken}`;
      case "most":
        return `${name}: ${texts.moreLater}`;
      case "all":
        return `${name}: ${allText(offer, texts)}`;
    }
  };

  /** True for the way of a fork that Seven uses now, when its tag does not say so: he can own both ways. */
  const used = ({ item, state }: Offer) =>
    state.kind !== "taken" && FORKS.some((fork) => wayAt(progress.forks, fork) === item);

  /** The prices of all things that are still for sale. The jar is full when Seven can buy the dearest one. */
  const prices = offers.flatMap(({ state }) => (state.kind === "price" ? [state.price] : []));
  const dearest = Math.max(1, ...prices);
  /** The hint: what the player can do here. */
  const hint = (): string | null => {
    if (!canGo) return shop.fork === undefined ? null : texts.forkHints[shop.fork.part];
    if (bought) return null;
    if (prices.length === 0) return texts.workshopFull;
    if (!offers.some((offer) => offer.state.kind === "price" && canTake(offer))) {
      return texts.workshopPoor;
    }
    return offers.length === 1 ? texts.workshopSpotHint : texts.workshopHint;
  };
  const pointed = offers.find(({ item }) => item === shown);
  return (
    <section className="absolute inset-0">
      {/* The map does not open a visited workshop again: the player knows it before he goes on. */}
      <BenchHead title={texts.workshopTitle} hint={hint()} line={texts.workshopOnce}>
        <JarPicture
          share={Math.min(progress.pollen / dearest, 1)}
          label={texts.pollenOwned(progress.pollen)}
          className="h-[4.6cqw]"
        />
        <p
          aria-hidden="true"
          className={cn(
            ACTION_FONT,
            "-skew-x-6 text-[3.2cqw] leading-none text-[#ffd83a] italic [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]",
          )}
        >
          {progress.pollen}
        </p>
      </BenchHead>
      <BenchZones items={items} layout="shop" />
      <WeaponGauges progress={progress} most={highest} />
      <BenchBubble
        name={pointed === undefined ? null : texts.itemNames[pointed.item]}
        text={pointed === undefined ? texts.workshopGreetings[greeting] : textOf(pointed)}
      />
      <ul>
        {offers.map((offer) => {
          const { item } = offer;
          const place = places.get(item);
          if (place === undefined) return null;
          return (
            <BenchThing
              key={item}
              place={place}
              name={texts.itemNames[item]}
              label={labelOf(offer)}
              look={lookOf(offer)}
              steps={offer.steps}
              used={used(offer)}
              onPick={
                canTake(offer)
                  ? () => {
                      play("upgradeBought");
                      setBought(true);
                      onBuy(item);
                    }
                  : null
              }
              onPoint={(on) => {
                setShown(on ? item : null);
                onHover(on ? item : null);
              }}
            >
              <StateLine offer={offer} />
            </BenchThing>
          );
        })}
      </ul>
      {canGo && (
        <div className="absolute bottom-[2cqw] left-[38%] -translate-x-1/2">
          <ActionButton main onClick={onDone}>
            {texts.workshopDone}
          </ActionButton>
        </div>
      )}
    </section>
  );
}

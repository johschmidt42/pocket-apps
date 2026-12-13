import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check } from "lucide-react";
import { useState } from "react";
import {
  canBuySpot,
  priceOfAllSpots,
  priceOfWay,
  type WorkshopGreeting,
} from "../content/campaign.ts";
import { forkOf, isWayOf, wayAt, type Fork, type ForkWay } from "../content/forks.ts";
import { PLAYER } from "../content/tuning.ts";
import {
  canBuy,
  priceOf,
  spotPrice,
  type UpgradeName,
  type Upgrades,
} from "../content/upgrades.ts";
import { placeOnBench, type WorkbenchItem } from "../render/workbench-view.ts";
import type { CampaignProgress } from "../schema.ts";
import { ActionButton } from "./action-button.tsx";
import { OFFER_PLACES } from "./offer-places.ts";
import { ACTION_FONT, FIRE_LETTERS } from "./action-font.ts";
import { JarPicture } from "./jar-picture.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import { WeaponGauges } from "./weapon-gauges.tsx";

/** The look of a line of text on the bench. */
const LINE = "font-bold [text-shadow:0_2px_6px_rgb(0_0_0/0.8)]";

/** One offer on the workbench: its name, its text, its price, and if the player can buy it now. */
type Offer = {
  item: WorkbenchItem;
  name: string;
  text: string;
  /** The price in pollen (0: free), or null when there is nothing more to buy: then `done` is in its place. */
  price: number | null;
  done: string;
  affordable: boolean;
  buy: () => void;
};

/**
 * The workshop of the mechanic (see CAMPAIGN.md): the workbench (`render/workbench-view.ts`) fills the picture, and
 * the offers lie on it as things. Over each thing lies a button, with a tag of paper on a thread under it: its name,
 * its price, and its text while the pointer is on it. The thing under the pointer grows and glows in the picture. The
 * mechanic greets Seven in a bubble, the jar at the top left shows his pollen (full when they buy all that is left).
 * Until the player bought one here, a hint asks for it; with too few pollen for each, the hint says so. "Continue"
 * goes back to the map. At a fork, the two ways lie at the left: the player takes one for free and can change it until
 * "Continue", which shows only after the choice. Another workshop offers the swap of a way for pollen.
 */
export function WorkshopScreen({
  greeting,
  offers,
  upTo,
  highest,
  ways,
  fork,
  wayFree,
  canGo,
  progress,
  onBuy,
  onTakeWay,
  onBuySpot,
  onHover,
  onDone,
}: {
  /** What the mechanic says. */
  greeting: WorkshopGreeting;
  offers: UpgradeName[];
  /** The most steps of each upgrade that this workshop sells. */
  upTo: Upgrades;
  /** The highest fire power of this chapter: the label at the weapon shows it. */
  highest: number;
  /** The ways that the workshop offers: the two ways of its fork, or the swaps of the ways that the player took. */
  ways: ForkWay[];
  /** The fork of the workshop, or null. */
  fork: Fork | null;
  /** True while the choice at the fork is free. */
  wayFree: boolean;
  /** True if the player can go on: at a fork only after the choice. */
  canGo: boolean;
  progress: CampaignProgress;
  onBuy: (name: UpgradeName) => void;
  onTakeWay: (way: ForkWay) => void;
  /** Buys one spot of Seven (the spots stay from level to level in the campaign). */
  onBuySpot: () => void;
  /** The thing under the pointer or with the focus, or null: it grows and glows in the picture. */
  onHover: (item: WorkbenchItem | null) => void;
  onDone: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const [shown, setShown] = useState<WorkbenchItem | null>(null);
  // The steps that Seven had when he came: a step of a workshop before does not count as bought here.
  const [before] = useState(progress);
  const bought =
    offers.some((name) => progress.upgrades[name] > before.upgrades[name]) ||
    progress.spots > before.spots ||
    progress.forks !== before.forks;
  const affordable =
    offers.some((name) => canBuy(name, progress.upgrades, progress.pollen, upTo)) ||
    canBuySpot(progress);
  // The jar is full when the pollen of Seven buy all upgrades that are left, and all spots that he lacks.
  const cost =
    offers.reduce((sum, name) => sum + (priceOf(name, progress.upgrades, upTo) ?? 0), 0) +
    priceOfAllSpots(progress.spots);
  const spotFull = progress.spots >= PLAYER.spots;
  /** The hint: what the player can do here. */
  const hint = (): string => {
    if (!canGo) return fork === null ? texts.workshopHint : texts.forkHints[fork.part];
    if (cost === 0) return texts.workshopFull;
    if (!affordable) return texts.workshopPoor;
    return offers.length === 0 ? texts.workshopSpotHint : texts.workshopHint;
  };
  const all: Offer[] = [
    ...offers.map((name): Offer => {
      const price = priceOf(name, progress.upgrades, upTo);
      return {
        item: name,
        name: texts.upgradeNames[name],
        text: texts.upgradeTexts[name],
        price,
        done: texts.upgradeBought,
        affordable: price !== null && price <= progress.pollen,
        buy: () => {
          onBuy(name);
        },
      };
    }),
    ...ways.map((way): Offer => {
      // At a fork, only its own ways are free: a swap of another part costs its pollen.
      const free = wayFree && isWayOf(way, fork);
      const price = priceOfWay(way, progress, free);
      // A swap names the way that it replaces.
      const taken = wayAt(progress.forks, forkOf(way));
      const swap = free || taken === null || taken === way ? "" : ` ${texts.swapText(taken)}`;
      return {
        item: way,
        name: texts.wayNames[way],
        text: `${texts.wayTexts[way]}${swap}`,
        price,
        done: texts.wayTaken,
        affordable: price !== null && price <= progress.pollen,
        buy: () => {
          onTakeWay(way);
        },
      };
    }),
    {
      item: "spot",
      name: texts.spotOffer,
      text: `${texts.spotOfferText} ${texts.spotsOwned(progress.spots, PLAYER.spots)}.`,
      price: spotFull ? null : spotPrice(progress.spots),
      done: texts.spotsFull,
      affordable: canBuySpot(progress),
      buy: onBuySpot,
    },
  ];
  const point = (item: WorkbenchItem | null) => {
    setShown(item);
    onHover(item);
  };
  return (
    <section className="absolute inset-0">
      {/* The title and the jar of pollen, at the top left, and the hint under them. */}
      {(!bought || !canGo) && (
        <p
          role="status"
          className={cn(LINE, "absolute top-[8cqw] left-[2.5cqw] text-[1.4cqw] text-[#ffd83a]")}
        >
          {hint()}
        </p>
      )}
      {/* The map does not open a visited workshop again: the player knows it before he goes on. */}
      <p className={cn(LINE, "absolute top-[10.2cqw] left-[2.5cqw] text-[1.2cqw] text-[#e6d2ad]")}>
        {texts.workshopOnce}
      </p>
      <div className="absolute top-[2cqw] left-[2.5cqw] flex items-center gap-[1.2cqw]">
        <h2 className={cn(ACTION_FONT, FIRE_LETTERS, "text-[4cqw]")}>{texts.workshopTitle}</h2>
        <JarPicture
          share={cost === 0 ? 1 : progress.pollen / cost}
          label={texts.pollenOwned(progress.pollen)}
          className="h-[5cqw]"
        />
        <p
          aria-hidden="true"
          className={cn(
            ACTION_FONT,
            "-skew-x-6 text-[3.4cqw] leading-none text-[#ffd83a] italic [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]",
          )}
        >
          {progress.pollen}
        </p>
      </div>
      <WeaponGauges progress={progress} most={highest} />
      {/* The mechanic greets Seven: a bubble at her left, its tail points to her. */}
      <p className="absolute top-[3cqw] right-[22cqw] w-[26cqw] rounded-[1.2cqw] bg-[#fdf6e3] px-[1.4cqw] py-[0.9cqw] text-[1.3cqw] font-bold text-[#2a1405] shadow-[0_0.3cqw_0.8cqw_rgb(0_0_0/0.5)] after:absolute after:top-[2cqw] after:-right-[1.2cqw] after:border-y-[0.8cqw] after:border-l-[1.4cqw] after:border-y-transparent after:border-l-[#fdf6e3] after:content-['']">
        {texts.workshopGreetings[greeting]}
      </p>
      <ul>
        {all.map((offer) => {
          const { place, size, tagAbove } = OFFER_PLACES[placeOnBench(offer.item, fork)];
          const open = offer.price !== null;
          const free = offer.price === 0;
          return (
            // The open tag of the thing under the pointer is large: it lies over the tags next to it.
            <li
              key={offer.item}
              className={cn("absolute -translate-1/2", shown === offer.item && "z-10", place)}
            >
              <Button
                variant="ghost"
                aria-label={
                  free
                    ? texts.takeWay(offer.name, offer.text)
                    : open
                      ? texts.buyOffer(offer.name, offer.text, offer.price ?? 0)
                      : `${offer.name}: ${offer.done}`
                }
                aria-disabled={!open || !offer.affordable}
                onClick={() => {
                  if (!open || !offer.affordable) return;
                  play("upgradeBought");
                  offer.buy();
                }}
                onPointerEnter={() => {
                  point(offer.item);
                }}
                onPointerLeave={() => {
                  point(null);
                }}
                onFocus={() => {
                  point(offer.item);
                }}
                onBlur={() => {
                  point(null);
                }}
                className={cn(
                  "block rounded-full bg-transparent p-0 hover:bg-transparent aria-disabled:cursor-default",
                  size,
                )}
              />
              {/* The tag of paper on its thread, under the thing. */}
              <div
                aria-hidden="true"
                className={cn(
                  "absolute left-1/2 w-max max-w-[18cqw] -translate-x-1/2 rotate-[-2deg] rounded-[0.4cqw] bg-[#f3e7c9] px-[0.9cqw] py-[0.5cqw] text-center text-[#2a1405] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)] before:absolute before:left-1/2 before:h-[0.8cqw] before:w-[0.12cqw] before:bg-[#e8e2d0] before:content-['']",
                  // The thread of the tag goes to the thing: up from a tag under it, down from a tag over it.
                  tagAbove
                    ? "bottom-full mb-[0.6cqw] before:top-full"
                    : "top-full mt-[0.6cqw] before:bottom-full",
                  open && !offer.affordable && "opacity-70",
                )}
              >
                <p className={cn(ACTION_FONT, "-skew-x-6 text-[1.5cqw] leading-tight italic")}>
                  {offer.name}
                </p>
                {open ? (
                  <p className="text-[1.15cqw] font-bold">
                    {free ? texts.wayFree : texts.upgradePrice(offer.price ?? 0)}
                  </p>
                ) : (
                  <p className="flex items-center justify-center gap-[0.3cqw] text-[1.15cqw] font-bold text-[#2f7d23]">
                    <Check className="size-[1.2cqw]" />
                    {offer.done}
                  </p>
                )}
                {shown === offer.item && <p className="mt-[0.3cqw] text-[1.05cqw]">{offer.text}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      {canGo && (
        <div className="absolute bottom-[2cqw] left-[45%] -translate-x-1/2">
          <ActionButton main onClick={onDone}>
            {texts.workshopDone}
          </ActionButton>
        </div>
      )}
    </section>
  );
}

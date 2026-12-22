import { isOneOf } from "@pocket-apps/core/one-of";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Lock } from "lucide-react";
import { useState } from "react";
import type { WorkshopGreeting } from "../content/campaign.ts";
import { FORK_WAYS, FORKS, forkOf, wayAt } from "../content/forks.ts";
import { PLAYER } from "../content/tuning.ts";
import {
  canBuy,
  newsOf,
  offersIn,
  priceFor,
  type Offer,
  type Shop,
  type Sold,
  type WorkbenchItem,
} from "../content/workshop.ts";
import {
  pageOf,
  placed,
  SHOP_PAGES,
  shopLayoutOf,
  zoneOf,
  type ShopPage,
} from "../render/bench-places.ts";
import { SPECIAL_WEAPONS } from "../content/weapons.ts";
import type { CampaignProgress } from "../schema.ts";
import { PaintPots } from "./paint-pots.tsx";
import { SevenGear } from "./seven-gear.tsx";
import { canTakeOff, isGearItem, type GearItem } from "../content/gear.ts";
import { PAINT_PRICE, type SevenColor } from "../content/seven-colors.ts";
import { ACTION_FONT } from "./action-font.ts";
import { ActionButton } from "./action-button.tsx";
import { BasicsBoard } from "./basics-board.tsx";
import { BenchBubble } from "./bench-bubble.tsx";
import { BenchDrawings } from "./bench-drawings.tsx";
import { BenchHead } from "./bench-head.tsx";
import { BenchPages, type PageSigns } from "./bench-pages.tsx";
import { BenchThing, type NewsSide, type ThingLook } from "./bench-thing.tsx";
import { BenchZones } from "./bench-zones.tsx";
import { DoneMark } from "./done-mark.tsx";
import { JarPicture } from "./jar-picture.tsx";
import { LadderLine } from "./ladder-line.tsx";
import { useTexts } from "./texts.ts";
import { stepChange, stepValues } from "./step-values.ts";
import { TakeOffMark } from "./take-off-mark.tsx";
import { useUiSound } from "./ui-sound.ts";
import { WayCoins, WayTrays } from "./way-pairs.tsx";
import { wayText } from "./way-text.ts";
import { UseTag } from "./use-tag.tsx";

/**
 * "Continue" works only after this time: it comes nearly at the place of the button that takes the way
 * of a fork. With a double click there, the player left the workshop at once, and it opens only once.
 */
const CONTINUE_AFTER_MS = 700;

/**
 * The look of an offer on the bench. A way of a fork or a special weapon is in the light while Seven uses it, also when its next
 * step is too dear: the pill with the price says that. The other way stands aside, and a special weapon that he owns and does
 * not use does, too.
 */
function lookOf({ item, steps, state }: Offer, used: boolean): ThingLook {
  if (used) return state.kind === "price" ? "open" : "worn";
  if (isOneOf(FORK_WAYS, item)) return "aside";
  if (isOneOf(SPECIAL_WEAPONS, item) && steps !== null && steps.has > 0) return "aside";
  switch (state.kind) {
    case "price":
      return state.missing === 0 ? "open" : "poor";
    case "owned":
      return state.worn ? "worn" : "done";
    case "most":
    case "all":
      return "done";
  }
}

/** Where the mark of news stands: the label of a tray stands in the middle between the two ways of its fork. */
function newsSideOf(item: WorkbenchItem): NewsSide {
  if (!isOneOf(FORK_WAYS, item)) return "middle";
  return forkOf(item).ways[0] === item ? "left" : "right";
}

/** The words for a thing of which there is nothing more to buy. */
function allText({ item, steps }: Offer, texts: ReturnType<typeof useTexts>): string {
  if (item === "spot") return texts.spotsFull;
  return steps === null ? texts.owned : texts.fullyUpgraded;
}

/** A thing that Seven owns and does not use: a click uses it. */
function UseMark() {
  const texts = useTexts();
  return (
    <>
      <DoneMark>{texts.owned}</DoneMark>
      <UseTag />
    </>
  );
}

/** The line about the state of an offer on its tag: its price, what Seven lacks, or why there is nothing to buy. */
function StateLine({ offer }: { offer: Offer }) {
  const { item, state } = offer;
  const texts = useTexts();
  switch (state.kind) {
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
    case "most":
      return (
        <span className="flex items-center justify-center gap-[0.3cqw] text-[1cqw] text-[#ffcf7a]">
          <Lock className="size-[1cqw] shrink-0" />
          {texts.moreLater}
        </span>
      );
    case "owned":
      // The ribbon over the tag says that he uses it. A click takes a talisman off.
      if (!state.worn) return <UseMark />;
      return isGearItem(item) && canTakeOff(item) ? <TakeOffMark /> : null;
    case "all":
      return <DoneMark>{allText(offer, texts)}</DoneMark>;
  }
}

/**
 * The workshop of the mechanic (see CAMPAIGN.md): the workbench (`render/workbench-view.ts`) fills the picture, and
 * the offers lie on it as things, each in its zone: the ways of the "Kernspucker", the basics, the special weapons and the talismans. Over each
 * thing lies a button with a tag (`BenchThing`): the player sees at a look what he can buy, what is too dear for him, and
 * what this chapter does not sell. A thing that the workshops before did not sell, or a new step of a thing, has a mark and
 * a ring of light (`newsOf()`). The thing under the pointer grows and glows in the picture, and the mechanic says what
 * it does. The jar at the top left shows the pollen of Seven. A choice comes before it (`choice-screen.tsx`).
 */
export function WorkshopScreen({
  greeting,
  shop,
  before,
  highest,
  progress,
  page,
  gamepad,
  sevenColor,
  onPage,
  onBuy,
  onWear,
  onPaint,
  onGear,
  onHover,
  onDone,
}: {
  /** What the mechanic says. */
  greeting: WorkshopGreeting;
  /** What the workshop sells. After the choice at its fork, the mechanic has other words. */
  shop: Shop;
  /** What the workshops before this one sold (`soldBefore()`): the other things are news. Null: all are new, none is marked. */
  before: Sold | null;
  /** The highest fire power of this chapter: the board of the basics shows it. */
  highest: number;
  progress: CampaignProgress;
  /** The open page of a large workshop. */
  page: ShopPage;
  /** True while the player uses a gamepad: the tabs show LB and RB. */
  gamepad: boolean;
  sevenColor: SevenColor;
  /** Opens another page. */
  onPage: (page: ShopPage) => void;
  /** Seven buys this thing. */
  onBuy: (item: WorkbenchItem) => void;
  /** Seven uses a thing that he owns. */
  onWear: (item: GearItem) => void;
  /** The mechanic paints Seven in another color. */
  onPaint: (color: SevenColor) => void;
  /** Opens the gear of Seven: all that he owns. */
  onGear: () => void;
  /** The thing under the pointer or with the focus, or null: it grows and glows in the picture. */
  onHover: (item: WorkbenchItem | null) => void;
  onDone: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const [shown, setShown] = useState<WorkbenchItem | null>(null);
  /** The color of the paint pot under the pointer. */
  const [shownColor, setShownColor] = useState<SevenColor | null>(null);
  /** The things that Seven bought here: they are not news any more. */
  const [bought, setBought] = useState<ReadonlySet<WorkbenchItem>>(new Set());
  /** The news on which the pointer or the focus was: their ring of light goes out. */
  const [seen, setSeen] = useState<ReadonlySet<WorkbenchItem>>(new Set());
  const [openedAt] = useState(() => performance.now());
  const offers = offersIn(shop, progress);
  const items = offers.map(({ item }) => item);
  const paint = priceFor(progress, PAINT_PRICE);
  const layout = shopLayoutOf(items, page);
  const news = new Map(
    offers.map((offer) => [
      offer.item,
      bought.has(offer.item) ? null : newsOf(offer, before, progress),
    ]),
  );
  /** What each tab says about its page. */
  const signs = new Map<ShopPage, PageSigns>(
    SHOP_PAGES.flatMap((one): [ShopPage, PageSigns][] => {
      // The colors are no news, and no upgrade that the player could miss.
      if (one === "colors") return [[one, { affordable: 0, news: null }]];
      const own = offers.filter(({ item }) => pageOf(item) === one);
      if (own.length === 0) return [];
      const marks = own.map(({ item }) => news.get(item));
      const mark = marks.includes("new") ? "new" : marks.includes("step") ? "step" : null;
      return [[one, { affordable: own.filter(canBuy).length, news: mark }]];
    }),
  );
  const places = new Map(placed(items, layout).map(({ item, place }) => [item, place]));

  /** What the next step of a thing changes, if one is for sale: the value now, and the value after it. */
  const changeOf = ({ item, state }: Offer) =>
    state.kind === "price" ? stepChange(texts, progress, item) : null;
  /** What a thing does: for a thing with steps, what its next step changes. Else a way says what the step of Seven does. */
  const textOf = (offer: Offer): string => {
    const { item, steps } = offer;
    if (item === "spot") {
      return `${texts.itemTexts.spot} ${texts.spotsOwned(progress.spots, PLAYER.spots)}.`;
    }
    if (!isOneOf(FORK_WAYS, item) || steps === null) return texts.itemTexts[item];
    const text = wayText(texts, item, steps.has);
    // He can own both ways of a fork, but he uses only one of them at a time.
    const now = wayAt(progress.forks, forkOf(item));
    return now === null || now === item ? text : `${text} ${texts.oneOfTwo(texts.itemNames[now])}`;
  };
  /**
   * All steps of a thing, for the bubble: of a way of a fork, and of a special weapon that he owns. Before he has the weapon, he
   * has to know what it does.
   */
  const ladderOf = ({ item, steps }: Offer) => {
    const values = stepValues(texts, item);
    if (values === null || steps === null) return null;
    return isOneOf(FORK_WAYS, item) || steps.has > 0 ? { values, steps } : null;
  };
  /** The name on the tag. In a large workshop, the tray names the part: a short name is enough for a way. */
  const tagNameOf = (item: WorkbenchItem): string =>
    layout !== "shop" && isOneOf(FORK_WAYS, item)
      ? texts.wayShortNames[item]
      : texts.itemNames[item];
  const labelOf = (offer: Offer): string => {
    const { item, steps, state } = offer;
    const mark = news.get(item) ?? null;
    const name = `${mark === null ? "" : `${texts.newsLabels[mark]}: `}${texts.itemNames[item]}${used(offer) ? ` (${texts.worn})` : ""}`;
    const change = changeOf(offer);
    const what =
      change === null
        ? textOf(offer)
        : `${texts.stepNow}: ${change.now}. ${texts.stepNext}: ${change.next}.`;
    const text = `${steps === null ? "" : `${texts.stepsOf(steps.has, steps.all)} `}${what}`;
    switch (state.kind) {
      case "price":
        return state.missing === 0
          ? texts.buyOffer(name, text, state.price)
          : `${name}: ${text} ${texts.pollenPrice(state.price)}. ${texts.pollenMissing(state.missing)}`;
      case "most":
        return idle(offer) ? texts.wearItem(name, text) : `${name}: ${texts.moreLater}`;
      case "owned":
        if (!state.worn) return texts.wearItem(name, text);
        return isGearItem(item) && canTakeOff(item)
          ? texts.takeItemOff(name)
          : `${name}: ${texts.worn}`;
      case "all":
        return idle(offer) ? texts.wearItem(name, text) : `${name}: ${allText(offer, texts)}`;
    }
  };

  /** True for the way of a fork and the special weapon that Seven uses now: he can own more than one. */
  const used = ({ item }: Offer) =>
    FORKS.some((fork) => wayAt(progress.forks, fork) === item) ||
    progress.specials.worn.some((special) => special === item);
  /** True for such a thing that he owns and does not use. */
  const aside = (offer: Offer) =>
    (isOneOf(FORK_WAYS, offer.item) || isOneOf(SPECIAL_WEAPONS, offer.item)) &&
    (offer.steps?.has ?? 0) > 0 &&
    !used(offer);
  /** True for one of these without a step for sale: a click uses it. */
  const idle = (offer: Offer) => aside(offer) && offer.state.kind !== "price";
  /** A click uses a thing that he owns. */
  const use = (item: GearItem) => () => {
    play("talismanWorn");
    onWear(item);
  };

  /** The prices of all things that are still for sale. The jar is full when Seven can buy the dearest one. */
  const prices = offers.flatMap(({ state }) => (state.kind === "price" ? [state.price] : []));
  const dearest = Math.max(1, ...prices);
  /** The hint: what the player can do here. */
  const hint = (): string | null => {
    if (bought.size > 0) return null;
    // In the workshop of the tutorial, the things that she sells later lie on the bench as drawings.
    if (prices.length === 0) return shop.drawings === true ? null : texts.workshopFull;
    if (!offers.some(canBuy)) return texts.workshopPoor;
    return offers.length === 1 ? texts.workshopSpotHint : texts.workshopHint;
  };
  const words = shop.fork === undefined ? texts.workshopGreetings[greeting] : texts.forkChosen;
  // A thing on a closed page is not under the pointer any more: its button left without an event.
  const pointed = offers.find(({ item }) => item === shown && places.has(item));
  const pots = (
    <PaintPots
      large={layout !== "shop"}
      color={sevenColor}
      pollen={progress.pollen}
      price={paint}
      onPaint={onPaint}
      onPoint={setShownColor}
    />
  );
  const bench = (
    <>
      {layout === "colors" && pots}
      <BenchZones items={items} layout={layout} />
      <WayTrays items={items} layout={layout} progress={progress} />
      {[...places.keys()].some((item) => zoneOf(item) === "basics") && (
        <BasicsBoard
          progress={progress}
          most={highest}
          layout={layout}
          next={pointed?.state.kind === "price" ? pointed.item : null}
        />
      )}
      <ul>
        {offers.map((offer) => {
          const { item, state } = offer;
          const place = places.get(item);
          if (place === undefined) return null;
          const mark = news.get(item) ?? null;
          // A finished thing on a page needs only its name and a check mark.
          const finished = layout !== "shop" && state.kind === "all" && !idle(offer);
          return (
            <BenchThing
              key={item}
              place={place}
              name={tagNameOf(item)}
              label={labelOf(offer)}
              look={lookOf(offer, used(offer))}
              finished={finished}
              steps={offer.steps}
              feature={isOneOf(SPECIAL_WEAPONS, item)}
              used={used(offer) || (state.kind === "owned" && state.worn)}
              news={mark}
              newsSide={newsSideOf(item)}
              glow={mark !== null && !seen.has(item)}
              onPick={
                canBuy(offer)
                  ? () => {
                      play(item === "spot" ? "sevenPainted" : "upgradeBought");
                      setBought((old) => new Set(old).add(item));
                      onBuy(item);
                    }
                  : isGearItem(item) &&
                      ((state.kind === "owned" && (!state.worn || canTakeOff(item))) || idle(offer))
                    ? use(item)
                    : null
              }
              // A click on a special weapon buys its next step: the button over the tag uses it. The ways have their coin.
              onUse={
                isOneOf(SPECIAL_WEAPONS, item) && aside(offer) && !idle(offer)
                  ? { label: texts.wearNamed(texts.itemNames[item]), pick: use(item) }
                  : null
              }
              onPoint={(on) => {
                if (on && mark !== null) setSeen((old) => new Set(old).add(item));
                setShown(on ? item : null);
                onHover(on ? item : null);
              }}
            >
              {finished ? null : isOneOf(FORK_WAYS, item) || isOneOf(SPECIAL_WEAPONS, item) ? (
                <LadderLine offer={offer} idle={idle(offer)} />
              ) : (
                <StateLine offer={offer} />
              )}
            </BenchThing>
          );
        })}
      </ul>
      <WayCoins items={items} layout={layout} progress={progress} onWear={onWear} />
    </>
  );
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
      {shop.drawings === true && <BenchDrawings />}
      {shownColor === null ? (
        <BenchBubble
          name={pointed === undefined ? null : texts.itemNames[pointed.item]}
          text={pointed === undefined ? words : textOf(pointed)}
          change={pointed === undefined ? null : changeOf(pointed)}
          ladder={pointed === undefined ? null : ladderOf(pointed)}
        />
      ) : (
        <BenchBubble name={texts.sevenColorNames[shownColor]} text={texts.paintText(paint)} />
      )}
      {layout === "shop" ? (
        bench
      ) : (
        <BenchPages
          page={page}
          signs={signs}
          gamepad={gamepad}
          onPage={(next) => {
            setShownColor(null);
            onPage(next);
          }}
        >
          {bench}
        </BenchPages>
      )}
      {progress.specials.owned.length > 0 && (
        <div
          className={cn(
            "absolute -translate-x-1/2",
            layout !== "shop" ? "top-[37%] left-[91.3%]" : "top-[44.2%] left-[90%]",
          )}
        >
          <SevenGear progress={progress} named={false} onGear={onGear} />
        </div>
      )}
      {layout === "shop" && pots}
      <div className="absolute bottom-[2cqw] left-[38%] -translate-x-1/2">
        <ActionButton
          main
          onClick={() => {
            if (performance.now() - openedAt < CONTINUE_AFTER_MS) return;
            onDone();
          }}
        >
          {texts.workshopDone}
        </ActionButton>
      </div>
    </section>
  );
}

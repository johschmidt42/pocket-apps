import { isOneOf } from "@pocket-apps/core/one-of";
import type { CampaignProgress } from "../schema.ts";
import {
  FORKS,
  forkOf,
  passed,
  WAY_PRICE,
  WAY_STEP_PRICES,
  WAY_STEPS,
  withWay,
  type Fork,
  type ForkWay,
  type Ways,
  type WaySteps,
} from "./forks.ts";
import { gain, withPlace, type Slots } from "./slots.ts";
import { NO_TALISMANS, TALISMAN, TALISMAN_PRICES, TALISMANS, type Talisman } from "./talismans.ts";
import { PLAYER } from "./tuning.ts";
import {
  NO_UPGRADES,
  spotPrice,
  UPGRADE_NAMES,
  UPGRADES,
  type UpgradeName,
  type Upgrades,
} from "./upgrades.ts";
import { SPECIAL_WEAPONS, type SpecialWeapon } from "./weapons.ts";

/**
 * What a workshop sells, and what each thing costs (CAMPAIGN.md "The workshop and the mechanic"). One list for all
 * things (`offersIn()`) and one purchase (`progressAfterBuy()`): the workbench shows the list, and the game buys from it.
 */

/**
 * The stock of a workshop.
 * - `upgrades`: the most steps of each upgrade that it sells. 0: not for sale.
 * - `waySteps`: the most steps of the ways of each fork. 0: they are not on the bench.
 * - `specials`: the special weapons for sale. `specialPlaces`: the most places for them.
 * - `talismans`: the talismans for sale. The game deals them when the workshop opens (`dealTalismans()`).
 *   `talismanPlaces`: the most places for them.
 * Each workshop sells spots too, and the second way of each fork on its bench that the player passed.
 */
export type Stock = {
  upgrades: Upgrades;
  waySteps: WaySteps;
  specials: readonly SpecialWeapon[];
  specialPlaces: number;
  talismans: readonly Talisman[];
  talismanPlaces: number;
};

/** The stock of a workshop in the plan of the campaign: only the number of its talismans, not which ones. */
export type PlannedStock = Omit<Stock, "talismans"> & { talismans: number };

/**
 * The talismans that a workshop sells: a random hand of the ones that Seven does not own yet (the user, 2026-12-13).
 * The game saves the hand (`shelf`): a reload does not deal again.
 */
export function dealTalismans(
  { talismans: { owned } }: CampaignProgress,
  count: number,
  dice: () => number,
): Talisman[] {
  const deck = TALISMANS.filter((talisman) => !owned.includes(talisman));
  const hand: Talisman[] = [];
  while (hand.length < count && deck.length > 0) {
    hand.push(...deck.splice(Math.floor(dice() * deck.length), 1));
  }
  return hand;
}

/** A workshop of the campaign as it is now: its planned stock, with the talismans that the game dealt for it. */
export function shopOf(
  { stock, fork }: { stock: PlannedStock; fork?: Fork },
  { shelf }: CampaignProgress,
): Shop {
  const shop = { stock: { ...stock, talismans: shelf ?? [] } };
  return fork === undefined ? shop : { ...shop, fork };
}

/** A workshop that sells only spots: the one of the tutorial (the user, 2026-12-12). */
export const ONLY_SPOTS: PlannedStock = {
  upgrades: NO_UPGRADES,
  waySteps: { stones: 0, barrel: 0, drum: 0, coating: 0, top: 0 },
  specials: [],
  specialPlaces: 1,
  talismans: 0,
  talismanPlaces: NO_TALISMANS.places,
};

/** The price of each special weapon in pollen. Seven has the rocket from the start. */
export const SPECIAL_PRICES: Record<SpecialWeapon, number> = {
  rocket: 90,
  silk: 90,
  berries: 120,
  balsam: 120,
  cork: 130,
};

/** The price of the second place for a special weapon (the user's wish of 2026-12-10: one more each 2 chapters). */
export const SPECIAL_PLACE_PRICE = 250;

/** The price of the third place for a talisman, from chapter 3 on (the user's wish of 2026-12-13). */
export const TALISMAN_PLACE_PRICE = 250;

/**
 * The price of a thing for Seven. With the old key (a talisman that he wears), all things in the workshops cost 10 % less: the
 * steps, the second ways, the talismans, the spots and the paint. The key itself costs its full price: he wears it only after
 * he bought it.
 */
export function priceFor(
  { talismans }: Pick<CampaignProgress, "talismans">,
  price: number,
): number {
  return talismans.worn.includes("key") ? Math.round(price * TALISMAN.key.part) : price;
}

/** A thing on the workbench: each thing that a workshop sells, and each thing that Seven can wear. */
export type WorkbenchItem =
  UpgradeName | "spot" | ForkWay | SpecialWeapon | "special-place" | Talisman | "talisman-place";

/**
 * The state of an offer. The tag at the thing shows it.
 * - "price": for sale. `missing`: the grains that Seven lacks, or 0 if he can buy it.
 * - "most": he has all steps that this chapter sells. A later chapter sells more.
 * - "owned": a special weapon or a talisman that he owns. `worn`: he carries it now. Else a click puts it on.
 * - "all": there is nothing more to buy.
 */
export type OfferState =
  | { kind: "price"; price: number; missing: number }
  | { kind: "most" }
  | { kind: "owned"; worn: boolean }
  | { kind: "all" };

/** The steps of a thing: the steps that Seven `has`, the steps up to `here` in this chapter, and `all` steps. */
export type Steps = { has: number; here: number; all: number };

/** One offer of a workshop. `steps` is null for a thing without steps. */
export type Offer = { item: WorkbenchItem; steps: Steps | null; state: OfferState };

/** The part of a workshop level that the offers need: its stock and its fork. */
export type Shop = { stock: Stock; fork?: Fork };

/**
 * The fork at which the player has to choose one of two ways for free, before the workshop sells anything, or null: the
 * workshop has no fork, or he owns one of its ways already (he need not use it: on the map, he can change back to the
 * stones of an earlier fork). The choice counts at once: from then on, the other way costs `WAY_PRICE`.
 */
export function openForkIn({ fork }: { fork?: Fork }, { ways }: CampaignProgress): Fork | null {
  return fork !== undefined && !passed(ways, fork) ? fork : null;
}

/** All offers of a workshop, in the order of the workbench: also the things that Seven cannot buy now. */
export function offersIn({ stock }: Shop, progress: CampaignProgress): Offer[] {
  const { pollen, upgrades, ways, specials, talismans, spots } = progress;
  const priced = (full: number): OfferState => {
    const price = priceFor(progress, full);
    return { kind: "price", price, missing: Math.max(price - pollen, 0) };
  };
  /** A thing with steps: the price of the next one, or the mark that there is none here. */
  const stepped = (item: WorkbenchItem, steps: Steps, price: number | undefined): Offer => ({
    item,
    steps,
    state:
      steps.has >= steps.all || price === undefined
        ? { kind: "all" }
        : steps.has >= steps.here
          ? { kind: "most" }
          : priced(price),
  });
  const single = (item: WorkbenchItem, owned: boolean, price: number): Offer => ({
    item,
    steps: null,
    state: owned ? { kind: "all" } : priced(price),
  });
  /** A thing that Seven can carry. */
  const slotted = <T extends SpecialWeapon | Talisman>(
    { owned, worn }: Slots<T>,
    item: T,
    price: number,
  ): Offer => ({
    item,
    steps: null,
    state: owned.includes(item) ? { kind: "owned", worn: worn.includes(item) } : priced(price),
  });

  const forUpgrades = UPGRADE_NAMES.filter((name) => stock.upgrades[name] > 0).map((name) => {
    const { prices } = UPGRADES[name];
    const has = upgrades[name];
    return stepped(name, { has, here: stock.upgrades[name], all: prices.length }, prices[has]);
  });

  const onBench = FORKS.filter((fork) => stock.waySteps[fork.id] > 0 && passed(ways, fork));
  const forWays = onBench.flatMap((fork) =>
    fork.ways.map((way): Offer => {
      const has = ways[way] ?? 0;
      const steps = { has, here: stock.waySteps[fork.id], all: WAY_STEPS };
      return stepped(way, steps, has === 0 ? WAY_PRICE : WAY_STEP_PRICES[fork.id][has - 1]);
    }),
  );

  // The second place for a special weapon makes sense only with two of them. It lies next to the last special weapon, not
  // in its place: with a double click, the player would buy both.
  const forSpecials = [
    ...stock.specials.map((special) => slotted(specials, special, SPECIAL_PRICES[special])),
    ...(stock.specialPlaces > 1 && specials.owned.length > 1
      ? [single("special-place", specials.places >= stock.specialPlaces, SPECIAL_PLACE_PRICE)]
      : []),
  ];

  const forTalismans = [
    ...stock.talismans.map((talisman) => slotted(talismans, talisman, TALISMAN_PRICES[talisman])),
    ...(stock.talismanPlaces > NO_TALISMANS.places
      ? [single("talisman-place", talismans.places >= stock.talismanPlaces, TALISMAN_PLACE_PRICE)]
      : []),
  ];

  return [
    ...forUpgrades,
    ...forWays,
    ...forSpecials,
    ...forTalismans,
    single("spot", spots >= PLAYER.spots, spotPrice(spots)),
  ];
}

/** True if Seven can buy the offer now: there is one more for sale, and he has the pollen for it. */
export function canBuy({ state }: Offer): boolean {
  return state.kind === "price" && state.missing === 0;
}

/** The ways after the choice at a fork: this way, and not the other one of the fork. */
export function withFreeWay(ways: Ways, way: ForkWay): Ways {
  const others: readonly ForkWay[] = forkOf(way).ways;
  const kept = Object.entries(ways).filter(([name]) => !others.some((other) => other === name));
  return { ...Object.fromEntries(kept), [way]: 1 };
}

/** The progress with a thing that Seven got. He uses it at once: also a way with a new step. */
function withItem(progress: CampaignProgress, item: WorkbenchItem): CampaignProgress {
  const { upgrades, forks, ways, specials, talismans } = progress;
  if (item === "spot") return { ...progress, spots: progress.spots + 1 };
  if (item === "special-place") return { ...progress, specials: withPlace(specials) };
  if (item === "talisman-place") return { ...progress, talismans: withPlace(talismans) };
  if (isOneOf(UPGRADE_NAMES, item)) {
    return { ...progress, upgrades: { ...upgrades, [item]: upgrades[item] + 1 } };
  }
  if (isOneOf(SPECIAL_WEAPONS, item)) return { ...progress, specials: gain(specials, item) };
  if (isOneOf(TALISMANS, item)) return { ...progress, talismans: gain(talismans, item) };
  return {
    ...progress,
    ways: { ...ways, [item]: (ways[item] ?? 0) + 1 },
    forks: withWay(forks, item),
  };
}

/**
 * The progress after Seven got a thing in the workshop. While a fork is open (`openForkIn()`), he gets only one of its
 * ways, for free. Else he buys an offer. Without the offer or the pollen for it, the progress stays the same.
 */
export function progressAfterBuy(
  shop: Shop,
  progress: CampaignProgress,
  item: WorkbenchItem,
): CampaignProgress {
  const fork = openForkIn(shop, progress);
  if (fork !== null) {
    const ways: readonly ForkWay[] = fork.ways;
    const way = ways.find((one) => one === item);
    if (way === undefined) return progress;
    return {
      ...progress,
      ways: withFreeWay(progress.ways, way),
      forks: withWay(progress.forks, way),
    };
  }
  const offer = offersIn(shop, progress).find((one) => one.item === item);
  if (offer?.state.kind !== "price" || !canBuy(offer)) return progress;
  return withItem({ ...progress, pollen: progress.pollen - offer.state.price }, item);
}

import { isOneOf } from "@pocket-apps/core/one-of";
import type { CampaignProgress } from "../schema.ts";
import {
  FORK_WAYS,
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
import { FIRST_SPECIALS } from "./gear.ts";
import { gain, withPlace } from "./slots.ts";
import {
  NO_TALISMANS,
  TALISMAN,
  TALISMAN_CHAPTERS,
  TALISMAN_PRICES,
  TALISMANS,
  type Talisman,
} from "./talismans.ts";
import { PLAYER } from "./tuning.ts";
import {
  NO_UPGRADES,
  POWER_PRICES,
  spotPrice,
  UPGRADE_NAMES,
  UPGRADES,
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
 * - `specials`: the special weapons for sale. `powerSteps`: the most steps of the power of each one. `specialPlaces`: the most
 *   places for them.
 * - `talismans`: the talismans for sale. The game deals them when the workshop opens (`dealTalismans()`).
 *   `talismanPlaces`: the most places for them.
 * Each workshop sells spots too, and the second way of each fork on its bench that the player passed.
 */
export type Stock = {
  upgrades: Upgrades;
  waySteps: WaySteps;
  specials: readonly SpecialWeapon[];
  powerSteps: number;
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
  chapter: number,
): Talisman[] {
  // Only the talismans of this chapter and of the chapters before it (`TALISMAN_CHAPTERS`).
  const deck = TALISMANS.filter(
    (talisman) => !owned.includes(talisman) && TALISMAN_CHAPTERS[talisman] <= chapter,
  );
  const hand: Talisman[] = [];
  while (hand.length < count && deck.length > 0) {
    hand.push(...deck.splice(Math.floor(dice() * deck.length), 1));
  }
  return hand;
}

/** A workshop of the campaign as it is now: its planned stock, with the talismans that the game dealt for it. */
export function shopOf(
  { stock, fork, gift }: { stock: PlannedStock; fork?: Fork; gift?: boolean },
  { shelf }: CampaignProgress,
): Shop {
  const shop = { stock: { ...stock, talismans: shelf ?? [] } };
  return {
    ...shop,
    ...(fork === undefined ? {} : { fork }),
    ...(gift === undefined ? {} : { gift }),
  };
}

/** A workshop that sells only spots: the one of the tutorial (the user, 2026-12-12). */
export const ONLY_SPOTS: PlannedStock = {
  upgrades: NO_UPGRADES,
  waySteps: { stones: 0, barrel: 0, drum: 0, coating: 0, top: 0 },
  specials: [],
  powerSteps: 0,
  specialPlaces: 1,
  talismans: 0,
  talismanPlaces: NO_TALISMANS.places,
};

/** The price of each special weapon in pollen. Seven gets the rocket or the silk bomb for free in the tutorial. */
export const SPECIAL_PRICES: Record<SpecialWeapon, number> = {
  rocket: 90,
  silk: 90,
  berries: 120,
  balsam: 120,
  cork: 130,
  doll: 130,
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

/** The things on the workbench: each thing that a workshop sells, and each thing that Seven can wear. */
export const WORKBENCH_ITEMS = [
  ...UPGRADE_NAMES,
  "spot",
  ...FORK_WAYS,
  ...SPECIAL_WEAPONS,
  "special-place",
  ...TALISMANS,
  "talisman-place",
] as const;
export type WorkbenchItem = (typeof WORKBENCH_ITEMS)[number];

/**
 * The state of an offer. The tag at the thing shows it.
 * - "price": for sale. `missing`: the grains that Seven lacks, or 0 if he can buy it.
 * - "most": he has all steps that this chapter sells. A later chapter sells more.
 * - "owned": a talisman that he owns. `worn`: he carries it now. Else a click puts it on.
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

/**
 * The part of a workshop level that the offers need: its stock, its fork, and if Seven gets his first special weapon there
 * (`gift`).
 */
export type Shop = { stock: Stock; fork?: Fork; gift?: boolean };

/**
 * The fork at which the player has to choose one of two ways for free, before the workshop sells anything, or null: the
 * workshop has no fork, or he owns one of its ways already (he need not use it: on the map, he can change back to the
 * stones of an earlier fork). The choice counts at once: from then on, the other way costs `WAY_PRICE`.
 */
export function openForkIn({ fork }: { fork?: Fork }, { ways }: CampaignProgress): Fork | null {
  return fork !== undefined && !passed(ways, fork) ? fork : null;
}

/** A thing of a choice: a way of a fork, or a first special weapon. */
export type ChoiceItem = ForkWay | (typeof FIRST_SPECIALS)[number];

/**
 * The two things of which the player has to take one for free before the workshop sells anything, or null: the ways of an open
 * fork, or the first special weapons in the workshop of the tutorial, while he owns none.
 */
export function openChoiceIn(
  shop: { fork?: Fork; gift?: boolean },
  progress: CampaignProgress,
): readonly ChoiceItem[] | null {
  if (shop.gift === true && progress.specials.owned.length === 0) return FIRST_SPECIALS;
  return openForkIn(shop, progress)?.ways ?? null;
}

/** All offers of a workshop, in the order of the workbench: also the things that Seven cannot buy now. */
export function offersIn({ stock }: Shop, progress: CampaignProgress): Offer[] {
  const { pollen, upgrades, powers, ways, specials, talismans, spots } = progress;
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
    // The first step of a special weapon is the weapon itself, as with a way of a fork. The next ones are its power.
    ...stock.specials.map((special): Offer => {
      const power = powers[special] ?? 0;
      const owned = specials.owned.includes(special);
      const steps = {
        has: owned ? 1 + power : 0,
        here: 1 + stock.powerSteps,
        all: 1 + POWER_PRICES.length,
      };
      return stepped(special, steps, owned ? POWER_PRICES[power] : SPECIAL_PRICES[special]);
    }),
    ...(stock.specialPlaces > 1 && specials.owned.length > 1
      ? [single("special-place", specials.places >= stock.specialPlaces, SPECIAL_PLACE_PRICE)]
      : []),
  ];

  const forTalismans = [
    ...stock.talismans.map((talisman): Offer => ({
      item: talisman,
      steps: null,
      state: talismans.owned.includes(talisman)
        ? { kind: "owned", worn: talismans.worn.includes(talisman) }
        : priced(TALISMAN_PRICES[talisman]),
    })),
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

/**
 * The most steps of each thing that workshops sold: of a thing without steps, 1 if it was for sale. A thing that is not in
 * the record was not for sale.
 */
export type Sold = Partial<Record<WorkbenchItem, number>>;

/**
 * The most steps of each thing that a workshop of the campaign sells (its planned stock). Not the talismans: the game deals
 * them at random (`dealTalismans()`), and the progress knows the ones that Seven saw (`seenTalismans`).
 */
export function soldIn(stock: PlannedStock): Sold {
  const sold: Sold = {};
  for (const name of UPGRADE_NAMES) {
    if (stock.upgrades[name] > 0) sold[name] = stock.upgrades[name];
  }
  for (const fork of FORKS) {
    for (const way of fork.ways) {
      if (stock.waySteps[fork.id] > 0) sold[way] = stock.waySteps[fork.id];
    }
  }
  for (const special of stock.specials) sold[special] = 1 + stock.powerSteps;
  if (stock.specialPlaces > 1) sold["special-place"] = stock.specialPlaces - 1;
  if (stock.talismanPlaces > NO_TALISMANS.places) {
    sold["talisman-place"] = stock.talismanPlaces - NO_TALISMANS.places;
  }
  return sold;
}

/** The most steps of each thing in all these records. */
export function soldInAll(all: readonly Sold[]): Sold {
  const most: Sold = {};
  for (const item of WORKBENCH_ITEMS) {
    const steps = Math.max(0, ...all.map((sold) => sold[item] ?? 0));
    if (steps > 0) most[item] = steps;
  }
  return most;
}

/**
 * Why an offer is news for the player. The workshop shows the new things, so that he sees them first (the user, 2026-12-17).
 * - "new": no workshop before this one sold the thing, or no workshop laid out the talisman for Seven. He does not have it.
 * - "step": Seven has the thing. This workshop sells more steps of it than each workshop before it.
 * Only a thing for sale is news. The spots are never news. In the first workshop that sells things, all things are new: then
 * no thing is news (`before` is null), because a mark on each thing does not help.
 */
export type News = "new" | "step";

/** How many places Seven has of a thing without steps: for a special weapon or for a talisman. */
function placesOf(item: WorkbenchItem, { specials, talismans }: CampaignProgress): number {
  if (item === "special-place") return specials.places - 1;
  return item === "talisman-place" ? talismans.places - NO_TALISMANS.places : 0;
}

/** Why the offer is news, if the workshops before this one sold the things in `before`. Null: it is not news. */
export function newsOf(offer: Offer, before: Sold | null, progress: CampaignProgress): News | null {
  const { item, steps, state } = offer;
  if (state.kind !== "price" || item === "spot" || before === null) return null;
  if (isOneOf(TALISMANS, item)) return progress.seenTalismans.includes(item) ? null : "new";
  const sold = before[item] ?? 0;
  // A place is for sale when Seven has all places that were for sale before: the next one is new.
  if (steps === null) return placesOf(item, progress) >= sold ? "new" : null;
  if (steps.has === 0) return sold === 0 ? "new" : null;
  return steps.here > sold ? "step" : null;
}

/**
 * The progress when Seven leaves a workshop: he saw the talismans that it laid out, and the next workshop deals its own ones
 * (`dealTalismans()`).
 */
export function progressAfterWorkshop(progress: CampaignProgress): CampaignProgress {
  const shown = (progress.shelf ?? []).filter(
    (talisman) => !progress.seenTalismans.includes(talisman),
  );
  return { ...progress, shelf: null, seenTalismans: [...progress.seenTalismans, ...shown] };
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

/** The progress with a thing that Seven got. He uses it at once: also a way or a special weapon with a new step. */
function withItem(progress: CampaignProgress, item: WorkbenchItem): CampaignProgress {
  const { upgrades, powers, forks, ways, specials, talismans } = progress;
  if (item === "spot") return { ...progress, spots: progress.spots + 1 };
  if (item === "special-place") return { ...progress, specials: withPlace(specials) };
  if (item === "talisman-place") return { ...progress, talismans: withPlace(talismans) };
  if (isOneOf(UPGRADE_NAMES, item)) {
    return { ...progress, upgrades: { ...upgrades, [item]: upgrades[item] + 1 } };
  }
  if (isOneOf(SPECIAL_WEAPONS, item)) {
    const steps = powers[item] ?? 0;
    return {
      ...progress,
      specials: gain(specials, item),
      powers: specials.owned.includes(item) ? { ...powers, [item]: steps + 1 } : powers,
    };
  }
  if (isOneOf(TALISMANS, item)) return { ...progress, talismans: gain(talismans, item) };
  return {
    ...progress,
    ways: { ...ways, [item]: (ways[item] ?? 0) + 1 },
    forks: withWay(forks, item),
  };
}

/**
 * The progress after Seven got a thing in the workshop. While a choice is open (`openChoiceIn()`), he gets only one of its
 * things, for free. Else he buys an offer. Without the offer or the pollen for it, the progress stays the same.
 */
export function progressAfterBuy(
  shop: Shop,
  progress: CampaignProgress,
  item: WorkbenchItem,
): CampaignProgress {
  const choice = openChoiceIn(shop, progress);
  if (choice !== null) {
    const taken = choice.find((one) => one === item);
    if (taken === undefined) return progress;
    if (isOneOf(FIRST_SPECIALS, taken)) return withItem(progress, taken);
    return {
      ...progress,
      ways: withFreeWay(progress.ways, taken),
      forks: withWay(progress.forks, taken),
    };
  }
  const offer = offersIn(shop, progress).find((one) => one.item === item);
  if (offer?.state.kind !== "price" || !canBuy(offer)) return progress;
  return withItem({ ...progress, pollen: progress.pollen - offer.state.price }, item);
}

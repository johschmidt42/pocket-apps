import { DEFAULT_DIFFICULTY, priceIn, startSpots, type Difficulty } from "./difficulties.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import type { CampaignProgress } from "../schema.ts";
import {
  FORK_WAYS,
  FORKS,
  forkOf,
  passed,
  WAY_PRICE,
  WAY_STEP_PRICES,
  wayStepsOf,
  withWay,
  type Fork,
  type ForkWay,
  type Ways,
  type WaySteps,
} from "./forks.ts";
import { canTakeGift, GIFTS, HOLSTER_PLACES, openGiftsIn, type Gift } from "./gifts.ts";
import { gain, withPlace } from "./slots.ts";
import {
  NO_TALISMANS,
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
 * - `specials`: the special weapons for sale. `powerSteps`: the most steps of the power of each one.
 * - `talismans`: the talismans for sale. The game deals them when the workshop opens (`dealTalismans()`).
 *   `talismanPlaces`: the most places for them.
 * Each workshop sells spots too, and the second way of each fork on its bench that the player passed.
 */
export type Stock = {
  upgrades: Upgrades;
  waySteps: WaySteps;
  specials: readonly SpecialWeapon[];
  powerSteps: number;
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
  {
    stock,
    fork,
    gifts,
    drawings,
  }: { stock: PlannedStock; fork?: Fork; gifts?: readonly Gift[]; drawings?: boolean },
  { shelf }: CampaignProgress,
): Shop {
  const shop = { stock: { ...stock, talismans: shelf ?? [] } };
  return {
    ...shop,
    ...(fork === undefined ? {} : { fork }),
    ...(gifts === undefined ? {} : { gifts }),
    ...(drawings === undefined ? {} : { drawings }),
  };
}

/** A workshop that sells only spots: the one of the tutorial (the user, 2026-12-12). */
export const ONLY_SPOTS: PlannedStock = {
  upgrades: NO_UPGRADES,
  waySteps: { stones: 0, barrel: 0, drum: 0, coating: 0, top: 0, trigger: 0 },
  specials: [],
  powerSteps: 0,
  talismans: 0,
  talismanPlaces: NO_TALISMANS.places,
};

/** The price of each special weapon in pollen. Seven has the silk bomb from the start (`START_SPECIALS`). */
export const SPECIAL_PRICES: Record<SpecialWeapon, number> = {
  rocket: 90,
  silk: 90,
  berries: 120,
  balsam: 120,
  cork: 130,
  doll: 130,
  spring: 140,
  // By design the strongest one (the user, 2026-12-22), thus it costs the most.
  vortex: 200,
};

/** The price of the third place for a talisman, from chapter 3 on (the user's wish of 2026-12-13). */
export const TALISMAN_PLACE_PRICE = 250;

/** The things on the workbench: each thing that a workshop sells, each thing that Seven can wear, and the gifts. */
export const WORKBENCH_ITEMS = [
  ...UPGRADE_NAMES,
  "spot",
  ...FORK_WAYS,
  ...SPECIAL_WEAPONS,
  ...TALISMANS,
  "talisman-place",
  ...GIFTS,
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
 * The part of a workshop level that the offers need: its stock, its fork, its gifts, and if its bench shows the drawings of later
 * things (`drawings`).
 */
export type Shop = { stock: Stock; fork?: Fork; gifts?: readonly Gift[]; drawings?: boolean };

/**
 * The fork at which the player has to choose one of two ways for free, before the workshop sells anything, or null: the
 * workshop has no fork, or he owns one of its ways already (he need not use it: on the map, he can change back to the
 * stones of an earlier fork). The choice counts at once: from then on, the other way costs `WAY_PRICE`.
 *
 * If he passed this fork, but not an earlier one, the workshop opens the earlier one. This happens to a save from before
 * 102.0, in the middle of chapter 4: he took the coating there, and the attachment is behind him.
 */
export function openForkIn(
  { fork, stock }: { fork?: Fork; stock?: { waySteps: WaySteps } },
  { ways }: CampaignProgress,
): Fork | null {
  if (fork === undefined) return null;
  if (!passed(ways, fork)) return fork;
  return FORKS.find((one) => (stock?.waySteps[one.id] ?? 0) > 0 && !passed(ways, one)) ?? null;
}

/** A thing of a choice: a way of a fork. */
export type ChoiceItem = ForkWay;

/**
 * The two things of which the player has to take one for free before the workshop sells anything, or null: the ways of an
 * open fork (`openForkIn()`).
 */
export function openChoiceIn(
  shop: { fork?: Fork },
  progress: CampaignProgress,
): readonly ChoiceItem[] | null {
  return openForkIn(shop, progress)?.ways ?? null;
}

/** True while Seven has to take the gift or one of the two things of the choice first: the workshop sells nothing yet. */
export function isOpenIn(
  shop: { fork?: Fork; gifts?: readonly Gift[] },
  progress: CampaignProgress,
): boolean {
  return openGiftsIn(shop, progress) !== null || openChoiceIn(shop, progress) !== null;
}

/**
 * All offers of a workshop, in the order of the workbench: also the things that Seven cannot buy now. The difficulty changes
 * the prices. When each level starts with all spots, the spots lie there as a thing that he has already.
 */
export function offersIn(
  { stock }: Shop,
  progress: CampaignProgress,
  difficulty: Difficulty = DEFAULT_DIFFICULTY,
): Offer[] {
  const { pollen, upgrades, powers, ways, specials, talismans, spots } = progress;
  const priced = (full: number): OfferState => {
    const price = priceIn(difficulty, full);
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
      const steps = { has, here: stock.waySteps[fork.id], all: wayStepsOf(fork.id) };
      return stepped(way, steps, has === 0 ? WAY_PRICE : WAY_STEP_PRICES[fork.id][has - 1]);
    }),
  );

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
    single(
      "spot",
      startSpots(difficulty, spots) >= PLAYER.spots,
      spotPrice(startSpots(difficulty, spots)),
    ),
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

/** How many places for a talisman Seven has more than at the start, for the thing that gives one. */
function placesOf(item: WorkbenchItem, { talismans }: CampaignProgress): number {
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

/** The progress with a gift of the mentor. With the double holster, he carries a second special weapon at once, if he owns one. */
export function withGift(progress: CampaignProgress, gift: Gift): CampaignProgress {
  const { gifts, specials } = progress;
  if (!canTakeGift(gifts, gift)) return progress;
  return {
    ...progress,
    gifts: [...gifts, gift],
    specials:
      gift === "holster" && specials.places < HOLSTER_PLACES ? withPlace(specials) : specials,
  };
}

/** The progress with a thing that Seven got. He uses it at once: also a way or a special weapon with a new step. */
function withItem(progress: CampaignProgress, item: WorkbenchItem): CampaignProgress {
  const { upgrades, powers, forks, ways, specials, talismans } = progress;
  if (item === "spot") return { ...progress, spots: progress.spots + 1 };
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
  if (isOneOf(GIFTS, item)) return withGift(progress, item);
  return {
    ...progress,
    ways: { ...ways, [item]: (ways[item] ?? 0) + 1 },
    forks: withWay(forks, item),
  };
}

/**
 * The progress after Seven got a thing in the workshop. While gifts are open (`openGiftsIn()`), he gets only one of them. While a
 * choice is open (`openChoiceIn()`), he gets only one of its things, for free. Else he buys an offer. Without the offer or the pollen for it, the progress stays the same.
 */
export function progressAfterBuy(
  shop: Shop,
  progress: CampaignProgress,
  item: WorkbenchItem,
  difficulty: Difficulty = DEFAULT_DIFFICULTY,
): CampaignProgress {
  const gifts = openGiftsIn(shop, progress);
  if (gifts !== null) return isOneOf(gifts, item) ? withGift(progress, item) : progress;
  const choice = openChoiceIn(shop, progress);
  if (choice !== null) {
    const taken = choice.find((one) => one === item);
    if (taken === undefined) return progress;
    return {
      ...progress,
      ways: withFreeWay(progress.ways, taken),
      forks: withWay(progress.forks, taken),
    };
  }
  const offer = offersIn(shop, progress, difficulty).find((one) => one.item === item);
  if (offer?.state.kind !== "price" || !canBuy(offer)) return progress;
  // The save game can have fewer spots than the next level starts with (after a change from "hard"): a new spot counts from there.
  const spots = item === "spot" ? startSpots(difficulty, progress.spots) : progress.spots;
  return withItem({ ...progress, spots, pollen: progress.pollen - offer.state.price }, item);
}

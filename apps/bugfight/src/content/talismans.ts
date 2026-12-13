import type { Slots } from "./slots.ts";

/**
 * The talismans (the user's wish, 2026-12-13: "sowas wie talismane"): small things that Seven buys in a workshop and
 * wears. He wears two at a time; chapter 3 sells the third place (not built yet). The player
 * changes the worn one on the map and in each workshop ("Gear"). They are a little dearer than the simple upgrades.
 * - "pouch": a pollen pouch. Each won level gives more pollen.
 * - "acorn": the cap of an acorn, a helmet. It takes the first hit of each level and flies off. (First, it was an eggshell
 *   around Seven: it looked silly and took too much room, the user, 2026-12-13.)
 * - "amber": rubbed amber pulls light things. The pollen and the drops fly to Seven from far away.
 * - "wing": the wing of a dragonfly, a fan. The magazine fills again faster.
 * - "clover": a clover with four leaves. The enemies drop more bubbles.
 * - "jelly": royal jelly, the food that makes a queen of a bee. The drops in the bubbles do more.
 * - "horn": the horn of a rhino beetle. With few spots, the stones of Seven hit harder.
 */
export const TALISMANS = ["pouch", "acorn", "amber", "wing", "clover", "jelly", "horn"] as const;
export type Talisman = (typeof TALISMANS)[number];

/** The price of each talisman in pollen. */
export const TALISMAN_PRICES: Record<Talisman, number> = {
  pouch: 120,
  acorn: 200,
  amber: 120,
  wing: 180,
  clover: 160,
  jelly: 160,
  horn: 160,
};

/**
 * The values of the talismans.
 * - `pouch.extra`: this part more pollen (the user's choice, 2026-12-13: first 20 %). From the start of chapter 1 to the
 *   end of chapter 2, 15 % are about 250 grains.
 * - `amber.reach`: the magnet of Seven (`LOOT.magnetDistance`) reaches this many times as far.
 * - `wing.refill`: the magazine fills again in this part of the time (the user's choice, 2026-12-13: first 0.6).
 * - `clover.drops`: this many times the chance of a drop.
 * - `jelly.extra`: the shield of dew and the rush of sugar last this part longer. A charge and a spot cannot be a part
 *   larger: they count twice with this chance.
 * - `horn`: with `spots` or fewer, a stone does `damage` times its damage.
 */
export const TALISMAN = {
  pouch: { extra: 0.15 },
  amber: { reach: 2.4 },
  wing: { refill: 0.7 },
  clover: { drops: 1.5 },
  jelly: { extra: 0.4 },
  horn: { spots: 2, damage: 1.4 },
};

/** No talisman, and two places (the user, 2026-12-13; first one): the start of the campaign. */
export const NO_TALISMANS: Slots<Talisman> = { owned: [], worn: [], places: 2 };

import type { Slots } from "./slots.ts";

/**
 * The talismans (the user's wish, 2026-12-13: "sowas wie talismane"): small things that Seven buys in a workshop and
 * wears. He wears one at a time in the chapters 1 and 2; chapter 3 sells the second place (not built yet). The player
 * changes the worn one on the map ("Gear"). They are a little dearer than the simple upgrades.
 * - "pouch": a pollen pouch. Each won level gives more pollen.
 * - "eggshell": the shell of an egg around Seven at the start of each level. It takes the first hit and breaks.
 * - "amber": rubbed amber pulls light things. The pollen and the drops fly to Seven from far away.
 * - "wing": the wing of a dragonfly, a fan. The magazine fills again faster.
 * - "clover": a clover with four leaves. The enemies drop more bubbles.
 * - "horn": the horn of a rhino beetle. With few spots, the stones of Seven hit harder.
 */
export const TALISMANS = ["pouch", "eggshell", "amber", "wing", "clover", "horn"] as const;
export type Talisman = (typeof TALISMANS)[number];

/** The price of each talisman in pollen. */
export const TALISMAN_PRICES: Record<Talisman, number> = {
  pouch: 120,
  eggshell: 200,
  amber: 120,
  wing: 180,
  clover: 160,
  horn: 160,
};

/**
 * The values of the talismans.
 * - `pouch.extra`: this part more pollen. The user named 10 % as an example: from the start of chapter 1 to the end of
 *   chapter 2, 10 % are about 170 grains and 20 % about 340. With 10 %, the pouch paid only a little more than its own
 *   price, and it takes the one place of the other talismans.
 * - `amber.reach`: the magnet of Seven (`LOOT.magnetDistance`) reaches this many times as far.
 * - `wing.refill`: the magazine fills again in this part of the time.
 * - `clover.drops`: this many times the chance of a drop.
 * - `horn`: with `spots` or fewer, a stone does `damage` times its damage.
 */
export const TALISMAN = {
  pouch: { extra: 0.2 },
  amber: { reach: 2.4 },
  wing: { refill: 0.6 },
  clover: { drops: 1.5 },
  horn: { spots: 2, damage: 1.4 },
};

/** No talisman, and one place: the start of the campaign. */
export const NO_TALISMANS: Slots<Talisman> = { owned: [], worn: [], places: 1 };

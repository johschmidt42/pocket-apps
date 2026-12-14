import type { Slots } from "./slots.ts";

/**
 * The talismans (the user's wish, 2026-12-13: "sowas wie talismane"): small things that Seven buys in a workshop and
 * wears. He wears two at a time; chapter 3 sells the third place (`TALISMAN_PLACE_PRICE` in `content/workshop.ts`). The
 * player changes the worn one on the map and in each workshop ("Gear"). They are a little dearer than the simple upgrades.
 * - "pouch": a pollen pouch. Each won level gives more pollen.
 * - "acorn": the cap of an acorn, a helmet. It takes the first hit of each level and flies off. (First, it was an eggshell
 *   around Seven: it looked silly and took too much room, the user, 2026-12-13.)
 * - "amber": rubbed amber pulls light things. The pollen and the drops fly to Seven from far away.
 * - "wing": the wing of a dragonfly, a fan. The magazine fills again faster.
 * - "clover": a clover with four leaves. The enemies drop more bubbles.
 * - "jelly": royal jelly, the food that makes a queen of a bee. The drops in the bubbles do more.
 * - "horn": the horn of a rhino beetle. With few spots, the stones of Seven hit harder.
 * - "maple": a winged seed of a maple tree that flies in circles around Seven. It catches enemy shots and hits enemies
 *   (`sim/maple.ts`).
 * - "nettle": the leaf of a stinging nettle. What hurts Seven burns itself: a hit on him sets off a burst around him
 *   (`sim/nettle.ts`).
 * - "pearl": a river pearl. Each few shots, Seven shoots a pearl in place of a stone: it hits much harder and takes the enemy
 *   shots on its way with it, as a mussel wraps each grain of sand.
 * - "airbell": the diving bell of a water spider. After a hit, a bubble of air protects Seven longer, and bursts
 *   (`sim/airbell.ts`).
 * - "key": the old key of the cellar. All things in the workshops cost less while he wears it (`priceFor()` in
 *   `content/workshop.ts`).
 * - "rubber": the rubber ring of a preserving jar. A stone that hits nothing and leaves the field at the top or at a side
 *   bounces back one time (`sim/rubber.ts`).
 */
export const TALISMANS = [
  "pouch",
  "acorn",
  "amber",
  "wing",
  "clover",
  "jelly",
  "horn",
  "maple",
  "nettle",
  "pearl",
  "airbell",
  "key",
  "rubber",
] as const;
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
  maple: 200,
  nettle: 140,
  pearl: 180,
  airbell: 140,
  key: 120,
  rubber: 160,
};

/**
 * The values of the talismans.
 * - `pouch.extra`: this part more pollen (the user's choice, 2026-12-13: first 20 %). From the start of chapter 1 to the
 *   end of chapter 2, 15 % are about 250 grains.
 * - `amber.reach`: the magnet of Seven (`LOOT.magnetDistance`) reaches this many times as far (the user, 2026-12-14: twice as
 *   far as at first).
 * - `wing.refill`: the magazine fills again in this part of the time (the user's choice, 2026-12-13: first 0.6).
 * - `clover.drops`: this many times the chance of a drop.
 * - `jelly.extra`: the shield of dew and the rush of sugar last this part longer. A charge and a spot cannot be a part
 *   larger: they count twice with this chance.
 * - `horn`: with `spots` or fewer, a stone does `damage` times its damage.
 * - `maple`: the seed flies a circle of `orbit` field units around Seven in `seconds`. It catches a shot or hits an enemy
 *   that comes nearer than `radius` to it. Then it spins away, and comes back after `restSeconds`. Its hit does `damage`
 *   times the damage of a stone of Seven.
 * - `nettle`: the burst destroys all enemy shots in `clear` field units, and does `damage` times the damage of a stone of
 *   Seven to each enemy in `radius`.
 * - `pearl`: each `every`-th shot of Seven is a pearl with `damage` times the damage, `size` times as large. On its way, it
 *   takes the enemy shots in `wash` field units with it. (First, it only hit harder: the user felt no difference to the
 *   blast stones of the finale drum, 2026-12-14.)
 * - `airbell`: after a hit, Seven is safe for `safe` times the usual time. At its end, the bubble bursts in `radius` field
 *   units: it destroys the enemy shots and does `damage` times the damage of a stone of Seven to each enemy. (First 2 times,
 *   260 units and no damage: too weak, the user, 2026-12-14.)
 * - `key.part`: a thing costs this part of its price.
 * - `rubber`: a stone that comes back has `damage` of its damage. It turns to the nearest enemy that is at most `turn`
 *   (radians) away from the way of a plain bounce, and at most `reach` field units far.
 */
export const TALISMAN = {
  pouch: { extra: 0.15 },
  amber: { reach: 4.8 },
  wing: { refill: 0.7 },
  clover: { drops: 1.5 },
  jelly: { extra: 0.4 },
  horn: { spots: 2, damage: 1.4 },
  maple: { orbit: 74, seconds: 1.15, radius: 24, restSeconds: 1.6, damage: 3 },
  nettle: { clear: 420, radius: 270, damage: 8 },
  pearl: { every: 8, damage: 2.5, size: 1.55, wash: 62 },
  airbell: { safe: 2.5, radius: 286, damage: 12 },
  key: { part: 0.9 },
  rubber: { damage: 0.5, turn: 0.45, reach: 900 },
};

/** No talisman, and two places (the user, 2026-12-13; first one): the start of the campaign. */
export const NO_TALISMANS: Slots<Talisman> = { owned: [], worn: [], places: 2 };

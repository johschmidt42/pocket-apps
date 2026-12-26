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
 * - "jelly": royal jelly, the food that makes a queen of a bee. The shield of dew and the rush of sugar last longer.
 * - "cherries": twin cherries on one stalk. A charge or a spot from a bubble can count twice. Before 78.0, the royal
 *   jelly did this too. The user found that too strong for one talisman (2026-12-17).
 * - "horn": the horn of a rhino beetle. With few spots, the stones of Seven hit harder.
 * - "maple": a winged seed of a maple tree that flies in circles around Seven. It catches enemy shots and hits enemies
 *   (`sim/maple.ts`).
 * - "nettle": the leaf of a stinging nettle. What hurts Seven burns itself: a hit on him sets off a burst around him
 *   (`sim/nettle.ts`).
 * - "pearl": a river pearl. Still water lies around Seven: the enemy shots in it fly slower (`sim/pearl-ring.ts`).
 * - "airbell": the diving bell of a water spider. After a hit, a bubble of air protects Seven longer, and bursts
 *   (`sim/airbell.ts`).
 * - "rubber": the rubber ring of a preserving jar. Every third stone that hits nothing and leaves the field at the top or at a side
 *   bounces back one time (`sim/rubber.ts`).
 * - "thistle": the head of a thistle, full of spines. The enemies are tougher, but each won level gives more pollen
 *   (`thistleToughness()`, and `thistlePollen()` in `content/campaign.ts`).
 * - "tooth": the tooth of a stag beetle. Seven hurts the bosses more and all other enemies less (`sim/hits.ts`).
 * - "scarab": an amulet in the shape of a scarab, from the mentor of Seven. In the old Egypt, it stood for a new life. When
 *   Seven loses his last spot, it saves him one time in each level (`sim/scarab.ts`; the user, 2026-12-26: "Zweite Chance
 *   sollte ein Talisman werden"). In December 2026, the user had found a silk cocoon that took the deadly hit too strong.
 * "thistle" and "tooth" are for the late chapters (the user, 2026-12-17: more talismans for 250 pollen or more; the user chose
 * these two from a list of ideas).
 * Until 97.2, there was an old key too: everything in the workshops cost 10 % less. The user took it out (2026-12-22): one
 * wears it in each workshop and never else, thus it was no choice.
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
  "rubber",
  "cherries",
  "thistle",
  "tooth",
  "scarab",
] as const;
export type Talisman = (typeof TALISMANS)[number];

/**
 * The price of each talisman in pollen. The user set three prices on 2026-12-17. The river pearl costs 250 (first 180).
 * The royal jelly costs 200 (first 160). The twin cherries cost 200.
 */
export const TALISMAN_PRICES: Record<Talisman, number> = {
  pouch: 120,
  acorn: 200,
  amber: 120,
  wing: 180,
  clover: 160,
  jelly: 200,
  horn: 160,
  maple: 200,
  nettle: 140,
  pearl: 250,
  airbell: 140,
  rubber: 160,
  cherries: 200,
  thistle: 250,
  tooth: 280,
  scarab: 280,
};

/**
 * The first chapter whose workshops sell each talisman (the user, 2026-12-17). The cheap ones (less than 200 pollen) come
 * from chapter 1 on, the ones for 200 from chapter 3 on, and the ones for 250 or more from chapter 6 on.
 */
export const TALISMAN_CHAPTERS: Record<Talisman, number> = {
  pouch: 1,
  amber: 1,
  nettle: 1,
  airbell: 1,
  clover: 1,
  horn: 1,
  rubber: 1,
  wing: 1,
  acorn: 3,
  jelly: 3,
  maple: 3,
  cherries: 3,
  pearl: 6,
  thistle: 6,
  tooth: 6,
  scarab: 6,
};

/**
 * The values of the talismans.
 * - `pouch.extra`: this part more pollen (the user's choice, 2026-12-13: first 20 %). From the start of chapter 1 to the
 *   end of chapter 2, 15 % are about 250 grains.
 * - `amber.reach`: the magnet of Seven (`LOOT.magnetDistance`) reaches this many times as far for the pollen (the user,
 *   2026-12-14: twice as far as at first; 2026-12-21: 25 % less, and no more pull on the bubbles).
 * - `wing.refill`: the magazine fills again in this part of the time (the user's choice, 2026-12-13: first 0.6; then 0.7;
 *   2026-12-21: 0.75).
 * - `clover.drops`: this many times the chance of a drop (the user, 2026-12-21: first 1.5).
 * - `jelly.extra`: the shield of dew and the rush of sugar last this part longer (the user, 2026-12-21: first 0.4).
 * - `cherries.chance`: a charge or a spot from a bubble counts twice with this chance. (A charge and a spot cannot be a
 *   part larger, as a shield can.)
 * - `horn`: with `spots` or fewer, a stone does `damage` times its damage (the user, 2026-12-21: first 1.4).
 * - `maple`: the seed flies a circle of `orbit` field units around Seven in `seconds`. It catches a shot or hits an enemy
 *   that comes nearer than `radius` to it. Then it spins away, and comes back after `restSeconds` (the user,
 *   2026-12-21: first 1.6 seconds). Its hit does `damage` times the damage of a stone of Seven.
 * - `nettle`: the burst destroys all enemy shots in `clear` field units, and does `damage` times the damage of a stone of
 *   Seven to each enemy in `radius`.
 * - `pearl`: the enemy shots nearer than `radius` field units to Seven move at `slow` times their speed. (First, each 8th
 *   shot was a stronger pearl: the user felt no difference to the blast stones of the finale drum. Then it also took the
 *   enemy shots on its way with it: too strong, the user, 2026-12-15. Then 150 units: the user found the circle a little too
 *   large, 2026-12-15. Then 108 units: 10 % less, the user, 2026-12-21.)
 * - `airbell`: after a hit, Seven is safe for `safe` times the usual time. At its end, the bubble bursts in `radius` field
 *   units: it destroys the enemy shots and does `damage` times the damage of a stone of Seven to each enemy. (First 2 times,
 *   260 units and no damage: too weak, the user, 2026-12-14. Then 286 units: the user found it too large, 2026-12-21.)
 * - `thistle`: the enemies have `toughness` times their hit points, and a won level gives `pollen` of its new grains on
 *   top.
 * - `tooth`: Seven does `boss` times his damage to a boss, and `others` times his damage to all other enemies (the user,
 *   2026-12-21: first 0.9).
 * - `scarab`: Seven comes back with `spots` spots. For `safeSeconds`, the shield of dew is around him, and the enemy shots in
 *   `clear` field units are gone.
 * - `rubber`: each stone number `every` of the stones that miss comes back (the user, 2026-12-24: with all of them, the ring was too
 *   strong; for the bot, a level of chapter 4 took 15 % less time, now 6 %). A stone that comes back has `damage` of its damage. It turns to the nearest enemy that is at most `turn`
 *   (radians) away from its way back, and at most `reach` field units far. Its way back is random (the user, 2026-12-21): straight
 *   back as from a mirror, or `side` radians to the left or to the right of it.
 */
export const TALISMAN = {
  pouch: { extra: 0.15 },
  amber: { reach: 3.6 },
  wing: { refill: 0.75 },
  clover: { drops: 1.3 },
  jelly: { extra: 0.3 },
  cherries: { chance: 0.4 },
  horn: { spots: 2, damage: 1.3 },
  maple: { orbit: 74, seconds: 1.15, radius: 24, restSeconds: 5, damage: 3 },
  nettle: { clear: 420, radius: 270, damage: 8 },
  pearl: { radius: 108, slow: 0.5 },
  airbell: { safe: 2.5, radius: 143, damage: 12 },
  rubber: { every: 3, damage: 0.5, turn: 0.45, reach: 900, side: 0.6 },
  thistle: { toughness: 1.2, pollen: 0.3 },
  tooth: { boss: 1.15, others: 0.8 },
  scarab: { spots: 2, safeSeconds: 3, clear: 420 },
};

/** The toughness of the enemies with these talismans on: the thistle head makes them tougher. */
export function thistleToughness(worn: readonly Talisman[]): number {
  return worn.includes("thistle") ? TALISMAN.thistle.toughness : 1;
}

/**
 * No talisman, and one place: the start of the campaign. Chapter 3 sells the second place, chapter 6 the third (the user,
 * 2026-12-17; from 2026-12-13 on, Seven had two places from the start).
 */
export const NO_TALISMANS: Slots<Talisman> = { owned: [], worn: [], places: 1 };

/**
 * The talismans of the free play: the player chooses up to `MOST_FREE_TALISMANS` of them on the setup screen (the user,
 * 2026-12-17: to test them). The pollen pouch is not in the list: the free play keeps no pollen.
 */
export const FREE_TALISMANS: readonly Talisman[] = TALISMANS.filter(
  (talisman) => talisman !== "pouch",
);

/** At most this many talismans in the free play: as many as the places of the campaign. */
export const MOST_FREE_TALISMANS = 3;

/**
 * The talismans of the free play after a click on one: off if it was on, else on at the end. A fourth one takes the
 * place of the oldest one, as in the gear of the campaign. Unknown names and the ones of the campaign only go away.
 */
export function toggleFreeTalisman(worn: readonly Talisman[], clicked: Talisman): Talisman[] {
  const kept = worn.filter((talisman) => FREE_TALISMANS.includes(talisman));
  if (kept.includes(clicked)) return kept.filter((talisman) => talisman !== clicked);
  if (!FREE_TALISMANS.includes(clicked)) return kept;
  return [...kept, clicked].slice(-MOST_FREE_TALISMANS);
}

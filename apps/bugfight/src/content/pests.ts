/**
 * Three pests of the greenhouse (chapter 6): the fungus gnat, the potato beetle and the froghopper. All lengths are in field
 * units, all times in seconds, all speeds in field units per second. The hit points are for the gear of Seven at the start
 * of chapter 6 (the end gear of chapter 5): the chapter needs no more factor for them.
 */

/** The fungus gnats of a wave: how many, and the height of the highest row of their places at the top of the field. */
export type FungusGnatGroup = { count: number; top: number };

/** The potato beetles of a wave: how many (in teams of `POTATO_BEETLE.team.size`), and the highest place of a team. */
export type PotatoBeetleGroup = { count: number; top: number };

/** The froghoppers of a wave: how many, and the highest place where they sit. */
export type FroghopperGroup = { count: number; top: number };

/**
 * The fungus gnat ("Trauermücke", Bradysia): a small, dark, thin gnat with long legs and smoky wings. Its larvae live in
 * the wet soil of the pots, and the adults dance in columns over the soil. In the game, it is the only enemy that comes
 * from below: a column rises out of the soil at the bottom edge, past Seven, and turns at the top. From there, the gnats
 * dive at Seven and go back into the soil. Each one that dives comes up again in a later column.
 */
export const FUNGUS_GNAT = {
  /** The figure is larger than this (`enemy-looks.ts`). A larger radius touches Seven too often: with 18, the bot lost. */
  radius: 15,
  /** Two stones of one shot at the fire power 6 kill it. */
  hitPoints: 46,
  /**
   * The columns: the first one comes after `firstSeconds`, then the next one after `everySeconds`, with up to `size`
   * gnats out of the soil. Crumbs of soil jump at the bottom edge for `warnSeconds` (the warning), then the gnats rise one
   * after the other, `gapSeconds` apart. A column comes out at most `aside` to the side of Seven, and never nearer than
   * `edge` to the side of the field.
   */
  column: {
    firstSeconds: 0.5,
    everySeconds: 1.7,
    size: 5,
    warnSeconds: 0.95,
    gapSeconds: 0.15,
    aside: 170,
    edge: 120,
    /** The gnats come out of the soil this far under the bottom edge. */
    under: 40,
    /** A new crumb of soil jumps this often in the warning. */
    crumbSeconds: 0.12,
  },
  /** The rise: its speed, and the dance of the column from side to side (`sway` to each side, `swaysPerSecond`). */
  rise: { speed: 380, sway: 36, swaysPerSecond: 2.4 },
  /** At the top, it flies in a curve to its place in this time. The places are `spacing` apart, in rows `rowGap` apart. */
  turnSeconds: 0.7,
  spacing: 92,
  rowGap: 58,
  rows: 3,
  /** At its place, it dances: this far to each side and up and down. */
  dance: { x: 22, y: 14, perSecond: 1.3 },
  /**
   * The dive: each `everySeconds`, one gnat at its place quivers for `warnSeconds`, then it dives at Seven with `speed` in a
   * straight line and goes on into the soil. With `fewFrom` or fewer gnats, the dives come each `fewSeconds`.
   */
  dive: {
    firstSeconds: 2.2,
    everySeconds: 1.25,
    warnSeconds: 0.45,
    speed: 640,
    fewFrom: 4,
    fewSeconds: 0.8,
  },
  /** Its weak spit: each `everySeconds`, one gnat at its place spits a small, slow drop at Seven. */
  spit: { firstSeconds: 1.6, everySeconds: 1.9, speed: 250, radius: 7 },
};

/**
 * The potato beetle ("Kartoffelkäfer", Leptinotarsa decemlineata): cream with ten black stripes. It eats the leaves of the
 * tomato plants too. In the game, three of them are a volleyball team, and their ball is a tomato (Claude's idea, 2026-12-26;
 * the user: "irgendwas Neuem. Was Kreativem. Ganz neues Angriffsmuster"). They play as in the real game: one pulls a green
 * tomato out, they pass it on, and it ripens with each touch. Then one sets it high, and the spiker smashes the red tomato at
 * Seven. It bursts where he was. Seven can play too: enough stones burst a tomato in a rally over its own team, and a smash
 * that enough stones hit flies back to the spiker.
 */
export const POTATO_BEETLE = {
  radius: 28,
  hitPoints: 150,
  /**
   * A team: its places around its middle, which sways `sway` to each side. Two teams are `rowGap` apart in height. A team
   * flies in from over the top edge in `entrySeconds`, `entryGapSeconds` after the last one.
   */
  team: {
    size: 3,
    places: [
      { x: -98, y: 18 },
      { x: 98, y: 18 },
      { x: 0, y: -62 },
    ],
    sway: { x: 46, y: 12, seconds: 5.2 },
    rowGap: 120,
    entrySeconds: 1.1,
    entryGapSeconds: 0.7,
  },
  tomato: {
    radius: 21,
    /** One beetle holds the new tomato for `serveSeconds`. After a point, the team waits for `pauseSeconds`. */
    serveSeconds: 0.55,
    pauseSeconds: 0.9,
    /** A pass flies this long, the high set before the smash too. */
    passSeconds: 0.62,
    setSeconds: 0.85,
    /** After this many touches, the tomato is red: the next one is the smash, when it is its turn. */
    touches: 2,
    /** The damage that bursts it in a rally, and the damage that throws a smash back. */
    rallyHitPoints: 100,
    smashHitPoints: 55,
  },
  /**
   * The smash: one team after the other, `everySeconds` apart. The mark on the floor follows Seven, and it stands still from
   * the part `lockAt` of the set on. The tomato flies there with `speed` and bursts into a ring of drops.
   */
  smash: {
    firstSeconds: 2.4,
    everySeconds: 1.25,
    lockAt: 0.62,
    speed: 760,
    splash: { drops: 7, speed: 215, radius: 8 },
  },
  /**
   * The burst of a tomato over its team: it hurts all enemies in `radius` and dazes the potato beetles for `dazeSeconds`. A
   * smash that comes back (with `returnSpeed`) hurts more.
   */
  juice: { radius: 135, damage: 130, returnDamage: 320, returnSpeed: 980, dazeSeconds: 1.7 },
  /** The red stain on the floor fades in this time. */
  stainSeconds: 1.6,
};

/**
 * The froghopper ("Schaumzikade", Philaenus spumarius): a stout bug with a wide head, brown and cream. For its size, it is
 * the best jumper of all insects: it leaps 70 cm high, with a force of 400 times its weight. Its nymphs live in a ball of
 * foam ("cuckoo spit") that they blow from their sap. In the game, it sits still, crouches and leaps in a fast, flat arc to a
 * new place. At its old place, it leaves a ball of foam that stops the stones for some seconds.
 */
export const FROGHOPPER = {
  radius: 25,
  hitPoints: 380,
  entryGapSeconds: 0.55,
  /** It sits for this time (from, to), then it crouches for `crouchSeconds` (the warning) and leaps. */
  sitSeconds: [1.5, 2.5],
  crouchSeconds: 0.5,
  /**
   * The leap: a fast, flat arc with `speed`, at least `leastSeconds` and at most `mostSeconds` long. At the top of the arc, it
   * is `high` larger: it is near the camera. High in the arc (over `over` of its height), it is over Seven: its body does not
   * hurt. The landing takes `landSeconds`. A new place is at least `least` and at most `most` away, inside the area of the
   * kind: `area.x` to the sides and `area.down` under `top` (but not under `area.lowest`: only a pounce comes down to Seven),
   * and at least `apart` from the others.
   */
  leap: {
    speed: 1150,
    leastSeconds: 0.36,
    mostSeconds: 0.68,
    high: 0.55,
    over: 0.45,
    landSeconds: 0.22,
    least: 260,
    most: 620,
    area: { x: 660, down: 330, lowest: -20 },
    apart: 170,
  },
  /**
   * The pounce: each `everySeconds`, the next froghopper that crouches leaps at the place of Seven (but not lower than
   * `lowest`). The mark of its landing shows while it crouches.
   */
  pounce: { firstSeconds: 3.4, everySeconds: 3.2, lowest: -330 },
  /**
   * The spit: with this chance, it spits one blob of foam at Seven while it sits. Pink: it is an enemy shot. With more than
   * `shareFrom` froghoppers, they share the chance: a large group does not spit more often than `shareFrom` of them.
   */
  spit: { chance: 0.45, shareFrom: 6, at: 0.45, speed: 330, radius: 10 },
  /** The ball of foam at its old place: it stops each stone in `radius` for `seconds`, then it bursts. */
  foam: { radius: 42, seconds: 4, growSeconds: 0.25 },
};

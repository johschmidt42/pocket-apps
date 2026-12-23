/**
 * Two guests of the sunflower field (chapter 7): the locust and the click beetle. All lengths are in field units, all
 * times in seconds, all speeds in field units per second. The hit points are for the gear of Seven at the start of
 * chapter 7 (the end gear of chapter 6): the chapter needs no more factor for them.
 */

/** The locusts of a wave: how many. They fly in flocks of at most `LOCUST.flock.most`, over the whole field. */
export type LocustGroup = { count: number };

/** The click beetles of a wave: how many, and the height of their places at the top of the field. */
export type ClickBeetleGroup = { count: number; top: number };

/**
 * The locust ("Wanderheuschrecke", Locusta migratoria): a large grasshopper that changes its color and its mind when many
 * of them come together: then they fly as one swarm, for days, and eat each green leaf. In the game, the flock is a river:
 * it flows in wide curves over the field and through the place of Seven, it closes its gaps, and it splits around a blast.
 * Now and then some locusts land, chew and spit.
 */
export const LOCUST = {
  radius: 16,
  /** One stone at the fire power 7 kills it. */
  hitPoints: 26,
  /**
   * A flock: at most `most` locusts; the second flock comes `gapSeconds` after the first one. `scouts` locusts fly in front
   * of the others, `scoutGap` apart, and the rest follows `lead` behind them.
   */
  flock: { most: 40, gapSeconds: 3.2, scouts: 3, scoutGap: 60, lead: 100 },
  /**
   * The river: it flows with `speed` along its course. The locusts fly in `strands`, `spacing` apart along the course, and
   * the river is `width` to each side of its middle. After each `clump` locusts, there is a gap of `gap`: a lane for Seven.
   * A locust that closes a gap moves up with `closeSpeed`. It follows its place with `follow` (the part of the way in a
   * second), and it is never faster than `fastest`.
   */
  river: {
    speed: 480,
    spacing: 17,
    width: 74,
    clump: 9,
    gap: 135,
    closeSpeed: 240,
    follow: 14,
    fastest: 1050,
  },
  /**
   * Before each pass, the shade of the flock runs along the whole course for `warnSeconds`. After a pass, the flock is out
   * of the field for `pauseSeconds`. With at most `fewFrom` locusts left, it flies `few` times as fast.
   */
  pass: { firstSeconds: 0.5, warnSeconds: 1.25, pauseSeconds: 0.2, fewFrom: 7, few: 1.35 },
  /**
   * A blast or a special weapon is a stone in the river: the river flows around it, `radius` from its middle. The hole
   * opens in `openSeconds`, stays for `holdSeconds` and closes in `closeSeconds`.
   */
  stone: { radius: 165, openSeconds: 0.12, holdSeconds: 0.75, closeSeconds: 0.9 },
  /**
   * The landing: each `everySeconds`, up to `group` locusts leave the river over Seven (at least `over` higher than he is)
   * and glide to the floor in `glideSeconds`. There, each one chews for `chewSeconds` and spits, `spits` times. Then it
   * takes off to the next side. At most `most` sit on the floor at the same time.
   */
  land: {
    firstSeconds: 2.6,
    everySeconds: 2.1,
    group: 2,
    most: 5,
    over: 190,
    glideSeconds: 0.42,
    chewSeconds: 1.15,
    spits: 2,
    apart: 95,
    leaveSpeed: 640,
  },
  /** Its spit: one pink drop at Seven. */
  spit: { speed: 340, radius: 8 },
};

/**
 * The click beetle ("Schnellkäfer", Elateridae): a long, narrow beetle that cannot stand up with its short legs when it
 * lies on its back. It has a peg and a groove under its chest: it bends, the peg snaps into the groove with a loud click,
 * and the beetle flies up, 30 times its own length. In the game, its back is a shield: it dives at Seven back first. When
 * it misses or when enough stones hit it, it lands on its back. Then it is weak, until it clicks.
 */
export const CLICK_BEETLE = {
  radius: 30,
  hitPoints: 880,
  entryGapSeconds: 0.55,
  entrySeconds: 1.1,
  /** At its place, it sways this far to the sides and up and down. The places keep `edge` from the side edges. */
  hover: { swayX: 26, swayY: 12, perSecond: 0.32, edge: 190 },
  /**
   * The dive: after `firstSeconds`, then each `everySeconds`, one beetle turns to Seven. It pulls up for `aimSeconds` (the
   * warning), then it dives in a straight line with `speed`, `past` units farther than the place of Seven. At most `most`
   * aim and dive at the same time. With at most `fewFrom` left, they dive after `fewSeconds`.
   */
  dive: {
    firstSeconds: 0.7,
    everySeconds: 1.15,
    aimSeconds: 0.55,
    speed: 830,
    past: 70,
    most: 2,
    fewFrom: 2,
    fewSeconds: 0.7,
  },
  /**
   * The shield of its back takes all but `share` of the damage. The force of the hits adds up: at `topple` points, it falls
   * on its back. The force gets less by `calm` points in a second.
   */
  shield: { share: 0.1, topple: 230, calm: 110 },
  /**
   * A toss through the air: the bounce after a dive that missed, the fall after a hit that toppled it, and the flip of its
   * click. It takes `seconds`. In the middle of it, the beetle is `high` larger, and over `over` of its height it is over
   * Seven: its body does not hurt.
   */
  toss: { seconds: 0.72, high: 0.75, over: 0.35, topple: 0.45 },
  /**
   * On its back, it lies over Seven, from `over.from` to `over.to` units higher, at most `aside` to the side, and at least
   * `apart` from the others. It kicks for this time (from, to), and each hit does `weak` times its damage.
   */
  lie: {
    seconds: [1.35, 2],
    weak: 1.6,
    over: { from: 210, to: 380 },
    lowest: -170,
    highest: 330,
    aside: 230,
    apart: 130,
  },
  /**
   * The click: it bends for `bendSeconds` (the warning) with two small ticks at `ticks`. Then it clicks: a ring of `shots`
   * places with `speed`, but none in a gap of `gap` radians. The middle of the gap is between `aside` from and to (radians)
   * beside the line to Seven: he must move a little.
   */
  click: {
    bendSeconds: 0.9,
    ticks: [0.12, 0.5],
    shots: 20,
    speed: 285,
    radius: 8,
    gap: 1.15,
    aside: [0.35, 0.75],
  },
  /** After its click, it dives again at once with this chance, from a place this far over Seven. Else it flies to a new place. */
  again: { chance: 0.4, over: 400 },
};

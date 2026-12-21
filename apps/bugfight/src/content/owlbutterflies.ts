/**
 * The owl butterfly of the palm house (chapter 6). All lengths are in field units, all times in seconds.
 */

/** The owl butterflies of a wave: `count` of them. `top`: the middle of the height of their loops. */
export type OwlButterflyGroup = { count: number; top: number };

/**
 * The owl butterfly ("Bananenfalter", Caligo): a large butterfly of the tropics. Closed, it shows the underside of its
 * wings: brown as bark, with fine wavy lines and a big eye spot on each hind wing, as the eye of an owl. Open, it shows
 * the upper side: a dull blue gray at the root, a warm brown at the edge, and a cream band across each fore wing.
 *
 * Its idea is the bark: closed, a hit does only half its damage. It flies in slow, wide loops. Now and then, it flutters
 * fast (the warning) and opens its wings: it hangs in the air, stares at Seven with the eyes on its wings, and shoots
 * two fans of pink shots. Open, each hit does double damage. Thus the player waits for the open wings, and dodges.
 */
export const OWL_BUTTERFLY = {
  /** The radius of its body: a touch hurts Seven only near its middle. */
  radius: 24,
  /** A weapon finds its wings: closed, and open (wider). */
  closedRadius: 36,
  openRadius: 54,
  /** For chapter 6, with the end gear of chapter 5. */
  hitPoints: 800,
  /** The part of the damage of a hit: closed (the bark), and open. */
  closedDamage: 0.5,
  openDamage: 2,
  /** They come one after the other from the top edge, down to their loops. */
  entryGapSeconds: 0.55,
  entrySeconds: 1.8,
  /**
   * The loops: each one circles a middle of its own, with `radius` to the sides and `squash` of it up and down, in
   * `loopSeconds` for a full circle. The middle drifts at `drift` to a new place near its own column.
   */
  loop: { radius: 150, squash: 0.65, loopSeconds: 6.5, drift: 55, roam: 100, rise: 70 },
  /** The first opening comes after `firstSeconds`. Then one of them flutters in each `everySeconds`. */
  firstSeconds: 2.2,
  everySeconds: 2.1,
  /** With few left, they open this many times as often. At most `mostOpen` are open (or flutter) at a time. */
  fewFaster: 1.4,
  few: 2,
  mostOpen: 2,
  /** One that closed its wings flies on for this time before it can open again. */
  restSeconds: 1.6,
  /** The warning: a quick flutter, and it gets slower on its loop. */
  flutterSeconds: 0.6,
  flutterSlow: 0.35,
  /** Open: it hangs in the air for `openSeconds`, and shoots a fan at each moment of `volleys`. */
  openSeconds: 1.5,
  volleys: [0.25, 0.9],
  /** The shots of a fan: the first fan has `shots`, the second one fewer, between the lines of the first. */
  shots: 5,
  shotAngle: 0.21,
  shotSpeed: 300,
  shotRadius: 9,
  /** It closes its wings in this time. */
  closeSeconds: 0.3,
  /** Only one this far over Seven opens. */
  over: 230,
};

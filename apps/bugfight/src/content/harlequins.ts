/** The harlequin ladybugs of a wave: squads of up to 7, each one with its leader. */
export type HarlequinGroup = {
  /** All members together, with the leaders. */
  count: number;
  /** The height of the formation: the leaders fly lower, the last pairs fly higher. */
  top: number;
};

/**
 * The harlequin ladybug ("Asiatischer Marienkäfer", short "Harlekin"): the rival of Seven. Real harlequin ladybugs came
 * from Asia and push out the ladybugs of Europe. A real one has up to 19 spots and a black "M" on its pale neck shield,
 * and it bleeds a bitter yellow liquid from its knees when something touches it.
 *
 * They fly as a fighter squad of one leader and three pairs. They come in as an air show: a V, a loop in a row, and a
 * burst to their places. From the formation, a pair dives to two places left and right over Seven, aims, fires a burst
 * at him from both sides, and flies a loop back. All lengths are in field units, all times in seconds.
 */
export const HARLEQUIN = {
  radius: 22,
  hitPoints: 44,
  /** The members of a squad: the leader and three pairs. The next squad comes this much later, from the other side. */
  squad: 7,
  squadGapSeconds: 1.2,
  /**
   * The air show. The V comes in at the height `lowY` with `speed`. At `loopX` (on the side of its start), it changes
   * to a row and flies a loop with `loopRadius`, and a quarter more. Then each one flies straight to its place.
   */
  show: {
    speed: 700,
    lowY: 120,
    loopX: 150,
    loopRadius: 150,
    /** The V: each pair is this far behind the pair before it, and this far to the side. */
    behind: 40,
    side: 40,
    /** In the row, each one is this far behind the one before it. */
    row: 48,
    /** The change from the V to the row takes this way. */
    change: 320,
  },
  /** The formation at the top: the pairs stand this far apart to the sides, and each pair higher than the one before. */
  pairX: 104,
  pairY: 40,
  /** The formation sways this far, in this time. */
  swayX: 70,
  swayY: 16,
  swaySeconds: 6,
  /** It flies to its place with this speed, and turns this fast (radians per second). Near its place, it holds it. */
  joinSpeed: 560,
  turnSpeed: 4.6,
  joinSeconds: 2.2,
  joinEnd: 46,
  holdSpeed: 420,
  /** The first attack comes after this time. With its leader, a squad attacks in pairs; without him, one by one. */
  firstAttackSeconds: 3.9,
  attackEverySeconds: 1.8,
  aloneEverySeconds: 1.2,
  /** One holds its place at least this long before its next attack. */
  restSeconds: 0.7,
  /** At most this many of them attack at the same time. A furious one does not count. */
  mostAttackers: 4,
  /** The warning: it opens its wing covers, shakes and blinks. */
  signalSeconds: 0.5,
  /**
   * The dive: on a curve to a place beside and over Seven, not at him. The two of a pair take the two sides. The places
   * are always in the field, and never lower than `spotLow`.
   */
  diveSpeed: 560,
  diveTurn: 5.2,
  diveSeconds: 1.8,
  spotX: 250,
  spotY: 270,
  spotLow: -60,
  spotEnd: 60,
  /**
   * The aim: it brakes to `aimDrift` and turns to Seven, and its gun glows. In the last `lockSeconds`, its direction
   * stays: now Seven can get out of the line.
   */
  aimSeconds: 0.55,
  aimDrift: 60,
  lockSeconds: 0.22,
  /** The burst: this many shots, one after the other. */
  shots: 3,
  shotGapSeconds: 0.13,
  shotSpeed: 430,
  shotRadius: 8,
  /** The loop back to its place. */
  loopSpeed: 470,
  loopSeconds: 4,
  /**
   * Its wing mate died: it gets furious and attacks at once, with a short warning, a faster dive and more shots. After
   * this attack it is calm again.
   */
  furious: { signalSeconds: 0.3, speedUp: 1.25, shots: 5 },
  /**
   * The leader died: the squad is disordered for this time. Nobody attacks, and each one staggers in small circles with
   * this speed and this turn (radians per second).
   */
  confusedSeconds: 2.8,
  confusedSpeed: 150,
  confusedTurn: 3.4,
};

/**
 * The leader of a squad: black with orange spots, larger and tougher. He stays at the tip of the formation, nearest to
 * Seven, and sends the pairs. When all others of his squad are dead, he attacks himself.
 */
export const HARLEQUIN_LEAD = {
  radius: 27,
  hitPoints: 112,
  shots: 5,
};

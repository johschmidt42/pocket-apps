import type { MiniBossPhase } from "./enemies.ts";
import type { LampPlan } from "./lamps.ts";
import type { FloorEntrance } from "./minibosses.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Atlas Moth ("Der Atlasspinner", Attacus atlas), the second mini boss of chapter 6 (the greenhouse, its
// palm house). Real biology: it is one of the largest moths of the world. Its wings are red brown, with cream bands and a
// clear "window" in each wing. The tips of its fore wings look like the heads of cobras: in danger it drops to the ground
// and beats its wings slowly, and the snakes scare the birds. It has no mouth: it lives only some days on the fat of its
// caterpillar, so it fights with its whole body. As each moth, it cannot leave a light alone. See `sim/atlasmoth.ts`. All
// lengths are in field units, all times in seconds.

/** The boss fight with the Atlas Moth: the height of the line on which it flies. */
export type AtlasMothGroup = {
  /** The height of its line, in field units from the middle of the field (y up). */
  top: number;
};

/**
 * The attacks of the Atlas Moth (`ATLAS_MOTH`):
 * - "gust": it lifts its wings high, then it beats them some times. The wind blows over the field from one side: it bends
 *   the stones of Seven aside, and it carries the scales of each beat in curves.
 * - "cobra": a snake head at the tip of a fore wing rears up and hisses. Then the wing strikes at Seven as a cobra.
 * - "scales": it shivers, and clouds of its wing scales drift down slowly. They hurt.
 * - "display": it drops on the floor at the place of Seven and shows its snakes, as a real one in danger: its weak moment.
 * - "spiral": it flies around a lamp in a spiral that gets smaller, then it dives at Seven and hits the floor.
 */
export type AtlasMothAttack = "gust" | "cobra" | "scales" | "display" | "spiral";

/** One phase of the Atlas Moth. */
export type AtlasMothPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly AtlasMothAttack[];
  /** Between two attacks it flies on its line for this time. */
  pauseSeconds: number;
  /** The beats of a gust. From phase 2, the wind turns after the half of them. */
  beats: number;
  /** The snake heads in one cobra attack: one after the other. */
  cobras: number;
  /** A snake head rears up for this time before it strikes. */
  rearSeconds: number;
  /** The clouds of scales of one shiver. */
  clouds: number;
};

/**
 * One wing of the right side, as the field shows it at rest: its root (the shoulder, from the middle of the body; the head
 * is at -y), its length and its width, and its turn from +x in radians (less than 0: to the head).
 */
export type WingSpec = {
  rootX: number;
  rootY: number;
  length: number;
  width: number;
  angle: number;
};

export const ATLAS_MOTH = {
  /** The circle of its thorax. Its head and its abdomen are circles of their own (`body`). */
  radius: 56,
  hitPoints: 14000,
  /** The figure is this much larger than its parts (`models/atlasmoth.ts`). */
  size: 4,
  /**
   * Its head and its abdomen: their middles from the middle of the thorax, and their radii. A hit there counts as a hit on
   * the body.
   */
  body: { headY: -68, headRadius: 44, tailY: 74, tailRadius: 40 },
  /** Its wings: the fore wing with the snake head at its tip, and the hind wing. A hit there does less damage. */
  wings: {
    fore: { rootX: 30, rootY: -18, length: 470, width: 290, angle: -0.26 },
    hind: { rootX: 26, rootY: 22, length: 330, width: 270, angle: 0.64 },
  } satisfies Record<"fore" | "hind", WingSpec>,
  /**
   * The circles on each wing where a stone hits it: the part of its length along the line from its root to its tip, the
   * distance behind that line (to the back of the moth), and the radius.
   */
  wingTargets: {
    fore: [
      { along: 0.3, behind: 50, radius: 92 },
      { along: 0.6, behind: 92, radius: 112 },
      { along: 0.88, behind: 64, radius: 84 },
    ],
    hind: [
      { along: 0.38, behind: 0, radius: 100 },
      { along: 0.76, behind: 0, radius: 84 },
    ],
  },
  /**
   * The part of the damage that it takes: on its body and on its wings, at other times and in a weak moment (it lies dazed
   * on the floor, or it shows its snakes there). In its entrance and its cries, nothing hurts it.
   */
  damage: { body: 1, wing: 0.35, openBody: 1.8, openWing: 0.6 },
  /**
   * Its entrance: it rests flat on the floor of the palm house with its wings open, and comes with the ground. It looks
   * like a dead leaf. Then its eyes open, its antennas rise, and it flies up to its line.
   */
  entrance: {
    floorY: 150,
    unawareSeconds: 1.3,
    noticeSeconds: 1.35,
    riseSeconds: 0.9,
    sitting: 0.14,
    again: { unawareSeconds: 0.3, noticeSeconds: 0.5, riseSeconds: 0.5 },
  } satisfies FloorEntrance,
  entrySeconds: ARRIVAL.seconds,
  roarSeconds: 1.9,
  rageSeconds: 2,
  mouthY: -100,
  /**
   * Its flight on its line: it follows the place of Seven at `follow` of his distance, at most `speed`, and at most `side`
   * from the middle. It rocks up and down `bob` with each slow beat. It keeps the bot `keep` from its middle.
   */
  hover: { speed: 150, follow: 0.45, side: 260, bob: 12, beatsPerSecond: 0.9, keep: 190 },
  /**
   * The gust: it lifts its wings for `liftSeconds` (the dust gathers at the side of the wind), then it beats them, one
   * beat each `beatSeconds`. Each beat makes the wind stronger. The wind bends each stone aside at `bend` (field units
   * per second each second) at its full strength, and each scale at `drift`, at most at `driftMost`. After the last beat,
   * the wind dies in `fadeSeconds`. Each beat throws a fan of `scales` scales down, `apart` radians from each other.
   */
  gust: {
    liftSeconds: 0.95,
    beatSeconds: 0.62,
    bend: 2600,
    drift: 520,
    driftMost: 340,
    fadeSeconds: 2.6,
    scales: 5,
    apart: 0.3,
    speed: 190,
  },
  /**
   * The snake heads: Seven is under a wing when he is more than `side` from its middle. A head aims at Seven, and its
   * aim is fixed for the last `lockSeconds`. Then the wing turns at its root to him, at most `mostTurn` radians, in
   * `strikeSeconds`, and the moth lunges at most `lunge` to him. The head hits in the circle `headRadius`, `beyond` past
   * the place of Seven. It stays out for `holdSeconds` and goes back in `backSeconds`. The next head of the attack rears
   * after `nextSeconds`. A reflex: when Seven stays under a wing for `reflexSeconds`, its head strikes by itself, at
   * most each `reflexRestSeconds`.
   */
  cobra: {
    lockSeconds: 0.3,
    strikeSeconds: 0.15,
    holdSeconds: 0.34,
    backSeconds: 0.5,
    nextSeconds: 0.2,
    mostTurn: 1.5,
    lunge: 230,
    headRadius: 44,
    beyond: 50,
    side: 250,
    reflexSeconds: 1.4,
    reflexRestSeconds: 4.5,
  },
  /**
   * The scales: it shivers for `shiverSeconds`, then clouds of scales come off its wings in two waves, `waveSeconds`
   * apart. Each cloud falls at a speed between `slowest` and `fastest`, and sways `sway` to the side in `swaySeconds`.
   */
  scales: {
    shiverSeconds: 0.75,
    waveSeconds: 0.35,
    slowest: 80,
    fastest: 125,
    sway: 70,
    swaySeconds: 2.3,
    radius: 26,
  },
  /**
   * The threat display (phase 2): its shadow follows Seven on the floor for `shadowSeconds`, and it is fixed for the last
   * `lockSeconds`. It falls in `fallSeconds`. Its body hits in the circle `slamRadius` as it lands, and `ring` scales fly
   * off. Then it lies on the floor for `displaySeconds` and beats its wings slowly: the snakes show, and the head on the
   * side of Seven strikes one time after `strikeAfter`. Then it flies up in `liftSeconds`.
   */
  display: {
    shadowSeconds: 1.15,
    lockSeconds: 0.38,
    fallSeconds: 0.3,
    slamRadius: 118,
    ring: 12,
    ringSpeed: 230,
    displaySeconds: 2.6,
    strikeAfter: 0.95,
    liftSeconds: 0.75,
    lowest: -260,
  },
  /**
   * The spiral (phase 3): around the lamp on the side of Seven, `turns` turns in `seconds`, from the distance `from` to
   * `to`. It sheds a scale each `trailSeconds`. Then it stops and aims at Seven for `aimSeconds` (fixed for the last
   * `lockSeconds`), and dives `beyond` past his place at `diveSpeed`. It lies dazed on the floor for `groundedSeconds`:
   * its weak moment. Then it flies back to its line in `returnSeconds`.
   */
  spiral: {
    turns: 1.6,
    seconds: 2.9,
    from: 330,
    to: 120,
    trailSeconds: 0.24,
    aimSeconds: 0.7,
    lockSeconds: 0.3,
    diveSpeed: 1500,
    beyond: 150,
    groundedSeconds: 1.7,
    returnSeconds: 0.9,
    half: 70,
  },
  /**
   * A lamp that flares draws it in: it flies to the lamp in `goSeconds`, flutters around it at `radius` for
   * `flutterSeconds`, bumps against the hot glass and lies dazed under it for `dazedSeconds`: its weak moment. In the
   * spiral it falls at once, for `spiralDazedSeconds`. It comes again at most after `restSeconds`.
   */
  lure: {
    goSeconds: 0.65,
    flutterSeconds: 1,
    radius: 85,
    dazedSeconds: 2,
    spiralDazedSeconds: 2.6,
    restSeconds: 8,
  },
  phases: {
    1: {
      from: 1,
      attacks: ["gust", "cobra", "scales", "cobra"],
      pauseSeconds: 1,
      beats: 3,
      cobras: 1,
      rearSeconds: 0.9,
      clouds: 8,
    },
    2: {
      from: 2 / 3,
      attacks: ["display", "gust", "cobra", "scales", "display", "cobra"],
      pauseSeconds: 0.85,
      beats: 4,
      cobras: 2,
      rearSeconds: 0.8,
      clouds: 10,
    },
    3: {
      from: 1 / 3,
      attacks: ["spiral", "cobra", "gust", "scales", "spiral", "cobra"],
      pauseSeconds: 0.7,
      beats: 5,
      cobras: 2,
      rearSeconds: 0.72,
      clouds: 12,
    },
  } satisfies Record<MiniBossPhase, AtlasMothPhase>,
  /** At its death, this many clumps of pollen. */
  lootClumps: 14,
};

/**
 * The two grow lamps of the palm house: they hang low at the sides, and they come with the ground. A stone makes a lamp
 * flare, and the moth must go to the light. It is dusk: a little darker outside the light.
 */
export const ATLAS_LAMPS: LampPlan = {
  kind: "bulb",
  dark: 0.22,
  places: [
    { x: -470, y: -30 },
    { x: 470, y: -30 },
  ],
};

import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Walking Leaf ("Das Wandelnde Blatt", a giant leaf insect of the genus Phyllium), the first mini boss
// of chapter 6 (the orchid house of the greenhouse). Real biology: the female is flat and green as a leaf, with brown
// veins and dry edges, and her legs have lobes as small leaves. She cannot fly. When she walks, she sways to and fro as a
// leaf in the wind, so that nobody sees her. Her eggs look like the seeds of a plant: ants carry them into their nest. The
// young nymphs are red-brown and run as ants. All of this is in the fight. See `sim/walkingleaf.ts` (her moves),
// `sim/walkingleaf-hide.ts` (her game of hide and seek) and `sim/walkingleaf-brood.ts` (the leaves, the eggs and the
// nymphs). All lengths are in field units, all times in seconds.

/** The boss fight with the Walking Leaf: the height of the line on which she walks. */
export type WalkingLeafGroup = {
  /** The height of her line, in field units from the middle of the field (y up). */
  top: number;
};

/** The fallen leaves of the orchids, among which she hides. They come only in her fight. */
export type FallenLeafGroup = { count: number };

/** Her eggs and the nymphs that hatch from them. They come only when she drops them. */
export type LeafNymphGroup = { count: number };

/**
 * The attacks of the Walking Leaf.
 * - "hide": a gust blows fallen leaves into the field, and she hides among them as one more leaf. All drift down and
 *   sway in the wind. Who finds her and shoots her startles her: her weak moment. If nobody finds her in time, she glides
 *   at Seven out of her hiding place.
 * - "gust": she lifts the lobes of her legs and throws fans of sharp dry leaves at Seven.
 * - "eggs": she curls her abdomen and flicks eggs around Seven. They look like seeds. Each one hatches into a nymph that
 *   runs at Seven.
 * - "glide": she lets the warm air lift her and glides down at Seven as a leaf that falls, in swings. She lands with a
 *   ring of dry leaves and lies flat for a moment: her weak moment.
 */
export type WalkingLeafAttack = "hide" | "gust" | "eggs" | "glide";

/** One phase of the Walking Leaf. */
export type WalkingLeafPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly WalkingLeafAttack[];
  /** Between two attacks she walks on her line for this time. */
  pauseSeconds: number;
  /** Her hide: this many fallen leaves around her, this long, and this many gusts that shuffle all leaves. */
  leaves: number;
  hideSeconds: number;
  shuffles: number;
  /** Her gust: this many fans of `shards` dry leaves each. */
  volleys: number;
  shards: number;
  /** Her clutch: this many eggs. */
  eggs: number;
  /** Her glides in a row, and the dry leaves that fly off at each landing. */
  glides: number;
  landShards: number;
};

export const WALKING_LEAF = {
  /** Her flat body is about 110 units wide and 190 long, with her head and her legs: the circle covers her abdomen. */
  radius: 68,
  hitPoints: 10000,
  /** Her head and her legs reach this far under her middle while she waits over the field. */
  entryReach: 120,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Her entrance: she lies as a leaf among fallen leaves at `floorY`, and all come with the ground in the arrival. Then
   * her feelers twitch for `unawareSeconds`, she sees Seven (`noticeSeconds`), stands up and walks to her line
   * (`riseSeconds`). `again`: the short entrance of a new try. `sitting`: she lies flat, so she looks smaller.
   */
  entrance: {
    floorY: 250,
    unawareSeconds: 1.2,
    noticeSeconds: 1.1,
    riseSeconds: 0.9,
    sitting: 0.08,
    leaves: 4,
    again: { unawareSeconds: 0.3, noticeSeconds: 0.6, riseSeconds: 0.6 },
  },
  roarSeconds: 1.8,
  rageSeconds: 1.7,
  /** She faces Seven in her cries: her head is this far under her middle. */
  mouthY: -120,
  /** The part of the damage that she takes: at other times, startled after she was found, and when she lies flat. */
  damage: { normal: 0.85, startled: 1.6, landed: 1.5 },
  /**
   * Her walk on her line: she follows Seven at `speed`, at most `side` from the middle, and she sways as a leaf in the
   * wind (`sway` units each `swaySeconds`). She turns at `turnSpeed` (radians per second).
   */
  walk: { speed: 150, side: 560, sway: 14, swaySeconds: 1.6, turnSpeed: 3.2, backSeconds: 1 },
  /**
   * Her hide. A gust blows the leaves in from the top edge to their places in `gatherSeconds`, and she runs to her own
   * place among them. Then all drift down at `drift` and sway in the wind: `sway` units to the side and `swayTurn`
   * radians each `swaySeconds`. She sways `lag` of a sway later than the leaves: a tell. Her feelers twitch out for
   * `twitchOutSeconds` each `twitchSeconds`, and her red eye opens for `blinkSeconds` each `blinkEvery` seconds. A shuffle moves all leaves
   * and her to new places in `shuffleSeconds`, on curves. A hit startles her for `startledSeconds`. The places lie in
   * `columns` columns and two rows, between `left` and `right` and between `low` and `high`, with a random shift of
   * `jitter` at most.
   */
  hide: {
    gatherSeconds: 1.3,
    drift: 18,
    sway: 22,
    swayTurn: 0.2,
    swaySeconds: 2.4,
    lag: 0.3,
    twitchSeconds: 1.5,
    twitchOutSeconds: 0.4,
    blinkSeconds: 0.3,
    blinkEvery: 2.3,
    shuffleSeconds: 1,
    startledSeconds: 1.6,
    columns: 5,
    left: -600,
    right: 600,
    low: 40,
    high: 300,
    jitter: 34,
    /** The leaves fly out of the field in this time when she is found or comes out. */
    awaySeconds: 1.2,
  },
  /**
   * Her gust: she lifts her lobes for `windSeconds` (`nextWindSeconds` for the next fan), then the dry leaves fly at
   * Seven, `apart` radians from each other. Each next fan is turned by half a gap.
   */
  gust: {
    windSeconds: 0.8,
    nextWindSeconds: 0.45,
    afterSeconds: 0.4,
    apart: 0.16,
    speed: 360,
    radius: 13,
  },
  /**
   * Her clutch: she curls her abdomen for `curlSeconds`, then she flicks one egg each `everySeconds`. Each egg flies for
   * `flySeconds` to a place `near` to `far` from Seven, lies there and hatches after `hatchSeconds`: it wobbles and
   * cracks more and more in this time. The nymph runs at Seven at `speed`, turns at `turnSpeed` (radians per second), and
   * runs on straight after `chaseSeconds`.
   */
  eggs: {
    curlSeconds: 0.7,
    everySeconds: 0.16,
    afterSeconds: 0.5,
    flySeconds: 0.75,
    near: 170,
    far: 280,
    hatchSeconds: 2.6,
    speed: 205,
    turnSpeed: 2.4,
    chaseSeconds: 5,
  },
  /**
   * Her glide: she spreads her lobes and rises for `liftSeconds`, then she glides to the mark in `flySeconds`, in
   * `swings` swings of `swing` units to the side that get smaller. The mark follows Seven at `follow` units per second
   * until it is fixed for the last `lockSeconds`. At the top of her glide she looks `high` larger (near the camera). Her
   * landing hurts in `reach` for `hitSeconds`, and dry leaves fly off at `shardSpeed`. Then she lies flat for
   * `landSeconds` (her weak moment) and walks back to her line.
   */
  glide: {
    liftSeconds: 0.6,
    flySeconds: 1.35,
    swings: 2.5,
    swing: 170,
    follow: 520,
    lockSeconds: 0.45,
    high: 0.32,
    reach: 100,
    hitSeconds: 0.12,
    shardSpeed: 280,
    landSeconds: 1.35,
    nextSeconds: 0.35,
  },
  phases: {
    1: {
      from: 1,
      attacks: ["gust", "eggs", "hide"],
      pauseSeconds: 0.9,
      leaves: 5,
      hideSeconds: 7,
      shuffles: 0,
      volleys: 2,
      shards: 7,
      eggs: 4,
      glides: 1,
      landShards: 8,
    },
    2: {
      from: 2 / 3,
      attacks: ["hide", "glide", "gust", "eggs", "glide", "gust"],
      pauseSeconds: 0.75,
      leaves: 7,
      hideSeconds: 7.5,
      shuffles: 1,
      volleys: 3,
      shards: 9,
      eggs: 5,
      glides: 1,
      landShards: 10,
    },
    3: {
      from: 1 / 3,
      attacks: ["hide", "glide", "eggs", "gust", "glide", "gust"],
      pauseSeconds: 0.6,
      leaves: 9,
      hideSeconds: 7.5,
      shuffles: 2,
      volleys: 3,
      shards: 11,
      eggs: 6,
      glides: 2,
      landShards: 12,
    },
  } satisfies Record<MiniBossPhase, WalkingLeafPhase>,
  /** At her death, this many clumps of pollen. */
  lootClumps: 14,
};

/** A fallen leaf of the orchids: about as large as her abdomen. Three stones tear it. */
export const FALLEN_LEAF = { radius: 62, hitPoints: 60 };

/** An egg of the Walking Leaf (a seed with a pale cap) and the nymph that hatches from it. */
export const LEAF_NYMPH = { radius: 20, eggRadius: 15, eggHitPoints: 22, hitPoints: 40 };

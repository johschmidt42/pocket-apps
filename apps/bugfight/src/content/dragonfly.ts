import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Emperor Dragonfly ("Die Königslibelle", Anax imperator), the first mini boss of chapter 4 (the
// pond). Its body changes in the fight. Real biology: the larva lives in the water for years. It shoots out a folding mask
// with two hooks, the fastest grab of all insects, and it swims with a jet of water out of its tail. Then it climbs out of
// the water, its skin splits, and the dragonfly comes out. The dragonfly does not chase its prey: it flies to the place
// where the prey WILL be. It moves its four wings one by one: thus it stands in the air and flies backwards. In the heat it
// holds its abdomen straight up to the sun (the "obelisk"). See `sim/dragonfly.ts`. All lengths are in field units, all
// times in seconds.

/** The boss fight with the Emperor Dragonfly: the height of the line on which it waits. */
export type DragonflyGroup = {
  /** The height of its line, in field units from the middle of the field (y up). */
  top: number;
};

/**
 * The attacks of the Emperor Dragonfly (`DRAGONFLY`). The larva in the water:
 * - "mask": it shoots its mask along a marked line. After a miss, the long arm lies stretched out: its weak moment.
 * - "jet": it turns its tail to Seven and shoots fans of drops out of it. Each jet pushes the larva forwards.
 * - "surge": it dives, follows Seven as a shade, and bursts out of the water at the place of the bubbles.
 *
 * The dragonfly in the air:
 * - "hunt": a mark runs ahead of Seven, to the place where he will be. When the mark closes, the dragonfly shoots
 *   through it in a straight line. After the last flight it must cool down on a lily pad: its weak moment.
 * - "retreat": it darts in front of Seven, then it flies backwards and throws fans of drops.
 * - "wind": it stands in the air and beats its wings: the wind carries petals through the field in curves.
 */
export type DragonflyAttack = "mask" | "jet" | "surge" | "hunt" | "retreat" | "wind";

/** One phase of the Emperor Dragonfly. */
export type DragonflyPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly DragonflyAttack[];
  /** Between two attacks it waits for this time. */
  pauseSeconds: number;
  /** Its hunts: this many flights in a row, for each hunt of the phase (then from the start again). */
  flights: readonly number[];
  /** The mark runs ahead of Seven for this time, first and for each next flight of a chain. */
  aimSeconds: number;
  nextAimSeconds: number;
  /** When it stops after a flight, it flings this many drops back at Seven. */
  stopDrops: number;
  /** Its fans while it flies backwards, and the drops of each. */
  fans: number;
  fanDrops: number;
  /** It cools down on a lily pad for this time. */
  baskSeconds: number;
};

export const DRAGONFLY = {
  /** The circle of the larva, and of the breast of the dragonfly (`flyRadius`). */
  radius: 78,
  flyRadius: 64,
  hitPoints: 7600,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Its entrance: a shade swims in under the water and around the field, with bubbles over it (the arrival and
   * `unawareSeconds`). Then it stops under its line, the water boils for `noticeSeconds`, and it breaks the surface.
   * `again`: the short entrance of a new try.
   */
  entrance: {
    unawareSeconds: 0.9,
    noticeSeconds: 1.1,
    again: { unawareSeconds: 0.7, noticeSeconds: 0.6 },
  },
  roarSeconds: 1.7,
  rageSeconds: 1.8,
  mouthY: -66,
  /**
   * The part of the damage that it takes: the armor of the larva, its weak moment with the arm stretched out, the
   * hatching (a reward for fire), the dragonfly, and its rest on the lily pad.
   */
  damage: { larva: 0.8, stuck: 2, hatching: 1.5, fly: 1, basking: 2 },
  /** The lily pads of its arena: the last one, in the middle, is the place of the hatching. */
  pads: [
    { x: -490, y: 190, radius: 138 },
    { x: 490, y: 190, radius: 138 },
    { x: 0, y: 232, radius: 158 },
  ],
  /** The larva swims at this speed after Seven, at most `side` from the middle. It turns at `turnSpeed` (radians/s). */
  swim: { speed: 125, side: 470, turnSpeed: 2.6 },
  /** The dragonfly follows Seven on its line at this speed, with small jerks `jerk` to the side each `jerkSeconds`. */
  hover: { speed: 430, side: 560, jerk: 150, jerkSeconds: 0.55, turnSpeed: 7, keep: 200 },
  /**
   * The shot of the mask: the line follows Seven for `aimSeconds`, and is fixed for the last `lockSeconds` of it. The
   * arm shoots out in `outSeconds`, `beyond` past Seven, at most `most` long. Its line hurts in the width `half` at both
   * sides. After a miss, it lies on the water for `stuckSeconds`: each shot at it counts. Then it folds back in
   * `backSeconds`. After a hit, it folds back at once. `shots`: the shots in one attack; only the last one gets stuck.
   * The hooks hit the water so hard that `spray` drops fly off to all sides.
   */
  mask: {
    aimSeconds: 0.85,
    nextAimSeconds: 0.5,
    lockSeconds: 0.3,
    outSeconds: 0.14,
    beyond: 260,
    least: 420,
    most: 1000,
    half: 30,
    target: 26,
    clawRadius: 44,
    stuckSeconds: 2.2,
    snapSeconds: 0.3,
    backSeconds: 0.45,
    shots: [2, 1, 3],
    spray: 8,
    spraySpeed: 235,
    sprayRadius: 11,
  },
  /**
   * The jets: it turns its tail to Seven for `turnSeconds` and sucks in water for `suckSeconds` (the fan shows). Then
   * `drops` drops shoot out of the tail, `apart` radians from each other, and the jet pushes it `push` units per
   * second forwards, less with `drag`. `jets` in one attack: each next fan is turned by half a gap.
   */
  jet: {
    turnSeconds: 0.55,
    suckSeconds: 0.5,
    nextSuckSeconds: 0.34,
    afterSeconds: 0.42,
    jets: 3,
    drops: 9,
    apart: 0.2,
    speed: 350,
    radius: 12,
    push: 620,
    drag: 2.6,
    tail: 96,
    lowest: 40,
    highest: 260,
    side: 600,
  },
  /**
   * The surge: it dives in `diveSeconds`, follows Seven deep in the water at `stalkSpeed` for `stalkSeconds`, then the
   * bubbles boil at its place for `boilSeconds`: the mark is fixed. It bursts out in the circle `reach`, for
   * `hitSeconds`, and `drops` drops fly off. `bursts`: the bursts in one
   * attack; it dives again after `againSeconds`. Then it swims back to its line in `backSeconds`.
   */
  surge: {
    diveSeconds: 0.5,
    stalkSpeed: 620,
    stalkSeconds: 1.25,
    boilSeconds: 0.75,
    reach: 138,
    hitSeconds: 0.12,
    bursts: [1, 2],
    againSeconds: 0.35,
    drops: 13,
    dropSpeed: 270,
    dropRadius: 12,
    restSeconds: 0.9,
    backSeconds: 1.1,
    lowest: -290,
    highest: 60,
    side: 640,
  },
  /**
   * The hatching after the first phase: it climbs on the lily pad, its skin cracks, the dragonfly comes out of it, and
   * its wings unfold and shine. Then it flies up.
   */
  hatch: { climbSeconds: 1, crackSeconds: 1.2, outSeconds: 1.5, unfoldSeconds: 1.5 },
  /**
   * The empty skin: it slips off the lily pad and drifts over the field with the current (`speedX`, `speedY`). It is a
   * cover for Seven: it catches the drops of the dragonfly, at most `catches`. A flight of the dragonfly tears it. Seven
   * and his stones pass it.
   */
  skin: {
    radius: 74,
    catches: 14,
    restSeconds: 2.2,
    speedX: 22,
    speedY: -46,
    sway: 34,
    lowest: -300,
    seconds: 26,
  },
  /**
   * The hunt: the mark is where Seven will be in `lockSeconds` + `flightSeconds`, at his speed now (at most `most`
   * ahead). The speed of Seven is a mean of the last `meanSeconds`. When the mark closes, it is fixed: the dragonfly
   * pulls back for `lockSeconds`, then it is at the mark after `flightSeconds`, and flies on `beyond` past it. Its speed
   * stays between `slowest` and `fastest`. It stops dead in the air for `stopSeconds` before the next mark, and flings
   * the water of its wings back at Seven: a fan with `stopApart` radians between the drops.
   */
  hunt: {
    lockSeconds: 0.32,
    flightSeconds: 0.26,
    most: 430,
    meanSeconds: 0.1,
    beyond: 330,
    slowest: 1250,
    fastest: 2700,
    stopSeconds: 0.22,
    stopApart: 0.27,
    stopSpeed: 300,
    half: 56,
    sideEdge: 690,
    heightEdge: 350,
    settleSeconds: 0.75,
    startSeconds: 0.5,
  },
  /**
   * The flight backwards: it darts to a place `ahead` over Seven in `dartSeconds`, glares at him for `glareSeconds`,
   * and flies backwards up to its line, with a fan each `everySeconds`. The drops are `apart` radians from each other;
   * each second fan is turned by half a gap.
   */
  retreat: {
    dartSeconds: 0.5,
    glareSeconds: 0.45,
    ahead: 330,
    lowest: -40,
    highest: 120,
    everySeconds: 0.36,
    afterSeconds: 0.35,
    apart: 0.22,
    speed: 375,
    radius: 12,
    weave: 120,
  },
  /**
   * The wind: it flies to the middle of its line in `goSeconds` and beats its wings for `beatSeconds`. A petal falls
   * from the top edge each `everySeconds` at `fall` units per second. The wind carries all petals to the side, at most at
   * `strength`, to and fro in `swingSeconds`: they fall in curves. The wind never moves Seven.
   */
  wind: {
    goSeconds: 0.6,
    beatSeconds: 4.2,
    everySeconds: 0.07,
    fall: 150,
    strength: 270,
    swingSeconds: 2.7,
    radius: 13,
  },
  phases: {
    1: {
      from: 1,
      attacks: ["mask", "jet", "surge"],
      pauseSeconds: 0.5,
      flights: [0],
      aimSeconds: 0,
      nextAimSeconds: 0,
      stopDrops: 0,
      fans: 0,
      fanDrops: 0,
      baskSeconds: 0,
    },
    2: {
      from: 2 / 3,
      attacks: ["hunt", "retreat"],
      pauseSeconds: 0.6,
      flights: [2, 3],
      aimSeconds: 1,
      nextAimSeconds: 0.7,
      stopDrops: 5,
      fans: 6,
      fanDrops: 7,
      baskSeconds: 1.9,
    },
    3: {
      from: 1 / 3,
      attacks: ["hunt", "wind", "hunt", "retreat"],
      pauseSeconds: 0.5,
      flights: [3, 2, 4],
      aimSeconds: 0.85,
      nextAimSeconds: 0.45,
      stopDrops: 7,
      fans: 7,
      fanDrops: 8,
      baskSeconds: 2.2,
    },
  } satisfies Record<MiniBossPhase, DragonflyPhase>,
  /** At its death, this many clumps of pollen. */
  lootClumps: 14,
};

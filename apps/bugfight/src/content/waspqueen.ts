import type { PhaseNumber } from "./enemies.ts";
import type { FloorEntrance } from "./minibosses.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the wasp queen ("Die Wespenkönigin", Polistes: a paper wasp), the boss at the end of chapter 3 (the
// picnic). Her arena is the hall of combs in her paper nest: a floor of hexagonal cells with paper caps. The floor plays
// along: it is her board. She is a fencer: slim, proud and fast, and her sting is her rapier. See `sim/waspqueen.ts` (her
// moves), `sim/comb-cells.ts` (the board), `sim/paper-walls.ts` (the walls that she builds) and `sim/wasp-guard.ts` (her
// guard). All lengths are in field units, all times in seconds, all angles in radians.

/** The boss fight with the wasp queen: the height of the line on which she hovers. */
export type WaspQueenGroup = {
  /** The height of her line, in field units from the middle of the field (y up). */
  top: number;
};

/** The walls of paper of the wasp queen. They come only when she builds them: their group has none at the start. */
export type PaperWallGroup = { count: number };

/** The guard of the wasp queen. It comes only when she calls it: its group has none at the start. */
export type WaspGuardGroup = { count: number };

/**
 * The attacks of the wasp queen (`WASP_QUEEN`):
 * - "combo": her duel. She lunges along marked lanes, in a rhythm (`combo` of the phase). A feint only twitches. After
 *   the last lunge she is out of breath: her weak moment.
 * - "volley": she shoots fans of stings.
 * - "parry": she crosses her sting and her wings. Each shot that hits her comes back as a sting. If nothing hits her, she
 *   drops her guard: a short weak moment.
 * - "cells": she conducts the board. The caps of cells bulge in a pattern and burst.
 * - "walls": she builds a wall of paper hexagons that sinks through the field.
 * - "guard": her guard climbs out of the cells around her and flies in formation.
 * - "fan": the guard opens as a fan, and each wasp shoots a sting.
 * - "phalanx": the guard lines up abreast and thrusts down on marked lanes.
 */
export type WaspAttack =
  "combo" | "volley" | "parry" | "cells" | "walls" | "guard" | "fan" | "phalanx";

/** One step of her combo. */
export type ComboStep = "lunge" | "feint";

/**
 * A pattern of bursting cells on the board (`sim/comb-cells.ts`):
 * - "stripes": each second stripe of cells, on another axis of the comb at each beat;
 * - "thirds": the cells have three colors, as a board: two of them burst, the third is free, another one at each beat;
 * - "rings": each second ring of cells around her own cell;
 * - "chase": the cell under Seven and three cells beside it, again and again: he must keep moving;
 * - "wave": a wave runs through the hall from one side to the other. One lane of cells stays free.
 */
export type CellPattern = "stripes" | "thirds" | "rings" | "chase" | "wave";

/** One phase of the wasp queen. */
export type WaspPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. An attack never comes two times in a row. */
  attacks: readonly WaspAttack[];
  /** Between two attacks she hovers for this time. */
  hoverSeconds: number;
  /** After the cells, the walls and the call of the guard, her next attack comes after this time: the two run together. */
  overlapSeconds: number;
  /** The steps of her combo. The last step is always a lunge. */
  combo: readonly ComboStep[];
  /** The mark of her first lunge shows for this time, and the marks of the next ones. */
  aimSeconds: number;
  nextAimSeconds: number;
  /** Her volley: this many fans, each with this many stings. */
  fans: number;
  stings: number;
  /** The patterns of her cells, by turns, and this many beats of each. */
  patterns: readonly CellPattern[];
  beats: number;
  /** The caps of the cells bulge for this time before they burst. */
  warnSeconds: number;
  /** The rows of paper of one wall attack. */
  rows: number;
};

export const WASP_QUEEN = {
  /** The circle covers her breast, her waist and the front of her back part. With the sting she is about 330 units long. */
  radius: 60,
  hitPoints: 6100,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Her big capped cell comes with the ground and bulges. Then she cuts its cap open in a clean circle, climbs out and
   * flies to her line. Then she salutes with her sting (`saluteSeconds`), as a fencer, and cries out.
   */
  entrance: {
    floorY: 150,
    unawareSeconds: 1.3,
    noticeSeconds: 1.7,
    riseSeconds: 1.1,
    sitting: 0.42,
    again: { unawareSeconds: 0.2, noticeSeconds: 0.6, riseSeconds: 0.6 },
  } satisfies FloorEntrance,
  saluteSeconds: 1.15,
  roarSeconds: 1.8,
  rageSeconds: 1.8,
  /** Her mouth is this far under her middle. The rings of her cry come out of it. */
  mouthY: -62,
  /** The part of the damage that she takes in her weak moment (out of breath), and else. */
  openDamage: 1.6,
  closedDamage: 0.62,
  /** Her back part behind her middle hurts Seven too. In a lunge, the sting in front of her does. */
  parts: { tail: 74, tailRadius: 34, sting: 118, stingRadius: 26 },
  /**
   * She hovers over Seven at `speed`, at least `edge` from the sides, and sways. The bot keeps `keep` from her.
   */
  hover: { speed: 300, edge: 190, sway: 26, swayPerSecond: 0.55, turn: 0.55, keep: 170 },
  /** At the start of these phases, one drop falls for sure (a spot, a shield or a rush). */
  helpPhases: [3, 5],
  phases: {
    // The duel.
    1: {
      from: 1,
      attacks: ["combo", "volley", "parry"],
      hoverSeconds: 0.9,
      overlapSeconds: 0.9,
      combo: ["lunge", "lunge"],
      aimSeconds: 1,
      nextAimSeconds: 0.8,
      fans: 2,
      stings: 5,
      patterns: [],
      beats: 0,
      warnSeconds: 1.3,
      rows: 0,
    },
    // The combs open.
    2: {
      from: 0.8,
      attacks: ["cells", "combo", "volley", "cells", "parry", "combo"],
      hoverSeconds: 0.8,
      overlapSeconds: 1.4,
      combo: ["lunge", "lunge", "lunge"],
      aimSeconds: 0.95,
      nextAimSeconds: 0.72,
      fans: 2,
      stings: 6,
      patterns: ["stripes", "thirds", "rings"],
      beats: 4,
      warnSeconds: 1.25,
      rows: 0,
    },
    // She builds.
    3: {
      from: 0.6,
      attacks: ["walls", "combo", "parry", "walls", "volley", "cells", "combo"],
      hoverSeconds: 0.7,
      overlapSeconds: 1.2,
      combo: ["lunge", "lunge", "feint", "lunge"],
      aimSeconds: 0.9,
      nextAimSeconds: 0.68,
      fans: 2,
      stings: 7,
      patterns: ["chase", "thirds"],
      beats: 4,
      warnSeconds: 1.15,
      rows: 2,
    },
    // She calls her guard.
    4: {
      from: 0.4,
      attacks: ["guard", "fan", "phalanx", "combo", "cells", "phalanx", "volley"],
      hoverSeconds: 0.7,
      overlapSeconds: 0.8,
      combo: ["lunge", "feint", "lunge", "lunge"],
      aimSeconds: 0.85,
      nextAimSeconds: 0.64,
      fans: 2,
      stings: 7,
      patterns: ["rings", "stripes"],
      beats: 4,
      warnSeconds: 1.15,
      rows: 0,
    },
    // The nest falls apart.
    5: {
      from: 0.2,
      attacks: ["cells", "combo", "volley", "cells", "parry", "walls", "combo"],
      hoverSeconds: 0.5,
      overlapSeconds: 0.9,
      combo: ["lunge", "lunge", "feint", "lunge", "lunge"],
      aimSeconds: 0.8,
      nextAimSeconds: 0.56,
      fans: 3,
      stings: 7,
      patterns: ["wave", "thirds", "chase"],
      beats: 5,
      warnSeconds: 1.05,
      rows: 1,
    },
  } satisfies Record<PhaseNumber, WaspPhase>,
  /**
   * Her lunge: a lane shows from her through Seven (`aimSeconds`). It follows him until `lockSeconds` before the lunge.
   * Then she shoots along it at `speed`, `past` beyond the place of Seven, but at least `least` far, and not out of the
   * field (`edge`). The lane is `half` wide to each side. A feint only twitches `twitch` forward for `feintSeconds`.
   * After the last lunge she flies back to her line in `backSeconds`.
   */
  lunge: {
    lockSeconds: 0.32,
    speed: 1700,
    past: 240,
    least: 340,
    edge: 70,
    half: 58,
    restSeconds: 0.14,
    feintSeconds: 0.34,
    twitch: 58,
    backSeconds: 0.6,
  },
  /** Out of breath: after her combo, after a parry that nothing hit, and when the last wasp of her guard dies. */
  breath: { comboSeconds: 2.3, parrySeconds: 1.1, shockSeconds: 1.7 },
  /**
   * Her volley: she curls her back part under her for `windSeconds` and shoots a fan of stings over the angle `spread`,
   * then the next one after `nextSeconds`, turned by half a gap. A sting has the speed `speed` and the radius `radius`.
   */
  volley: {
    windSeconds: 0.75,
    nextSeconds: 0.55,
    afterSeconds: 0.35,
    spread: 1.35,
    speed: 400,
    radius: 11,
    from: 120,
  },
  /**
   * Her parry: she raises her sting for `raiseSeconds` (shots still hurt her), then she holds the cross for
   * `holdSeconds`. Each hit then comes back as a sting at `speed`, but at most one in each `riposteSeconds`.
   */
  parry: { raiseSeconds: 0.5, holdSeconds: 1.7, riposteSeconds: 0.2, speed: 430 },
  /**
   * She conducts the cells: she raises her sting for `raiseSeconds`, and each beat of the pattern follows after
   * `beatSeconds` (in the chase after `chaseSeconds`, with `chaseBeats` beats). A wave takes `waveSeconds` from one side
   * of the hall to the other, and its free lane is `lane` high to each side.
   */
  cells: {
    raiseSeconds: 0.55,
    beatSeconds: 1,
    chaseSeconds: 0.5,
    chaseBeats: 8,
    waveSeconds: 1.5,
    waveBeatSeconds: 1.9,
    waveBeats: 2,
    lane: 105,
    /** The rings start one after the other, from her cell outwards. */
    ringSeconds: 0.06,
  },
  /**
   * She builds a wall: she flies along the top of the field in `buildSeconds` and lays one hexagon after the other. The
   * next wall of the same attack follows after `nextSeconds`.
   */
  build: { top: 330, startSeconds: 0.55, buildSeconds: 1.25, nextSeconds: 0.35, reach: 690 },
  /** She commands her guard: she points with her sting for this time. */
  command: { callSeconds: 1.5, fanSeconds: 2.5, phalanxSeconds: 2.4 },
  /** How dark the hall is in each phase, as the clouds of a storm (0 to 1). In phase 5 the nest is open: light comes in. */
  gloom: { 1: 0.06, 2: 0.14, 3: 0.22, 4: 0.42, 5: 0 } satisfies Record<PhaseNumber, number>,
  /** At her death, this many clumps of pollen. */
  lootClumps: 20,
};

/**
 * The board of the hall: hexagonal cells that stand on a corner, with the radius `size` from the middle to a corner. The
 * cell of the queen has its middle at `x` 0 and `y` `originY`. A cap bulges (`warnSeconds` of the phase), bursts, and
 * the jet out of the cell hurts Seven for `burstSeconds` if his middle is in the cell. After `closeSeconds` the cell has
 * a new cap. In the last phase, the cells stay open.
 */
export const COMB = {
  size: 88,
  originY: 150,
  burstSeconds: 0.24,
  closeSeconds: 2.4,
};

/**
 * One hexagon of a wall of paper. It sinks at `speed` through the field, closed side by side with the others. It catches
 * the shots, and a few stones tear it to pieces: Seven needs a hole. Her lunge tears the ones on her lane.
 */
export const PAPER_WALL = {
  radius: 66,
  hitPoints: 48,
  speed: 112,
  /** A new hexagon unfolds in this time. */
  growSeconds: 0.3,
  /** After a wall is complete, it waits for this time and then sinks. */
  holdSeconds: 0.35,
};

/**
 * One wasp of the guard of the queen. It is weak, but its body catches the shots. The guard has `count` wasps. They climb
 * out of the cells around her in `hatchSeconds` and glide to their places in the formation at `speed` at most:
 * - "ring": a ring of the radius `ring` that turns around her;
 * - "fan": an arc under her over the angle `fanSpread`. Each wasp shoots a sting along its ray, `fanShots` times;
 * - "phalanx": a row abreast, `apart` from each other, at the height `phalanxY`. The lanes show for `aimSeconds`, then
 *   all thrust down at `thrustSpeed` and come back over the top edge;
 * - "parade": while the queen fences, they wait in two columns at the sides of the top edge.
 */
export const WASP_GUARD = {
  radius: 26,
  hitPoints: 78,
  count: 8,
  hatchSeconds: 0.5,
  speed: 620,
  ring: 168,
  turnsPerSecond: 0.16,
  fanRadius: 205,
  fanSpread: 2.5,
  fanReadySeconds: 0.8,
  fanEverySeconds: 0.7,
  fanShots: 2,
  stingSpeed: 330,
  stingRadius: 11,
  apart: 168,
  phalanxY: 300,
  alignSeconds: 0.7,
  aimSeconds: 1.2,
  thrustSpeed: 980,
};

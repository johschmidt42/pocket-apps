import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the giant centipede ("Der Riesen-Hundertfüßer", as a Scolopendra), the second mini boss of chapter 2
// (the forest floor). A tribute to the arcade game Centipede: its long body is everywhere in the field and winds around
// Seven. See `sim/centipede.ts` (its moves), `sim/centipede-ways.ts` (its ways), `sim/centipede-body.ts` (the segments
// behind its head). All lengths are in field units, all times in seconds, all angles in radians.

/** The boss fight with the giant centipede: the height of the place where it stops over Seven. */
export type CentipedeGroup = {
  /** The height of its place, in field units from the middle of the field (y up). */
  top: number;
};

/** The segments of its body, from its neck to its tail. */
export type CentipedeSegmentGroup = {
  count: number;
};

/**
 * The attacks of the giant centipede (`CENTIPEDE`):
 * - "run": a mark shows its way: it winds in waves across the field, from edge to edge.
 * - "venom": its front part rises, its poison claws open, and it spits pink venom at Seven: its weak moment.
 * - "coil": it runs a ring around the place of Seven, with a gap. Then the ring gets tight, and its claws clash in the
 *   middle. If they miss Seven, it is dizzy: its weak moment.
 * - "dive": it digs into the leaves, a trembling trail shows its way, and it bursts out at the place of Seven.
 */
export type CentipedeAttack = "run" | "venom" | "coil" | "dive";

/** One phase of the giant centipede. */
export type CentipedePhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. An attack never comes two times in a row. */
  attacks: readonly CentipedeAttack[];
  /** It crawls to its next place with this speed, and it runs its attacks with this speed. */
  crawlSpeed: number;
  runSpeed: number;
  /** Its run: 1 is one wave across the field, 2 is there and back: the two waves cross each other. */
  sweeps: number;
  /** True if its legs shoot in its run, one segment after the other. */
  spines: boolean;
  /** Its venom: this many fans of this many drops, one after the other. */
  fans: number;
  shots: number;
  /** After its fans, a whip of this many drops: they leave its claws one by one while its head swings. */
  whip: number;
  /** Its coil: when its claws clash, this many rings of this many drops fly out of the middle. */
  coilRings: number;
  coilShots: number;
  /** Its dive: it bursts out this many times, each time with this many drops around it. */
  bursts: number;
  burstShots: number;
};

export const CENTIPEDE = {
  /** The circle covers the plate of its head. Only its head takes damage: its back is armor. */
  radius: 42,
  /** 2500 before the second play-test of 2026-12-13: 30 % more (the user). */
  hitPoints: 3250,
  entrySeconds: ARRIVAL.seconds,
  /**
   * It lies curled up in a heap of dead leaves near the top edge and gnaws at a leaf. The heap comes with the ground.
   * Then it sees Seven, gets furious, and uncurls: it runs out of the heap to its place and cries out. In a new try after
   * a death, the entrance is short (`again`).
   */
  entrance: {
    heapY: 200,
    unawareSeconds: 1.5,
    noticeSeconds: 0.9,
    speed: 620,
    again: { unawareSeconds: 0.2, noticeSeconds: 0.5 },
  },
  roarSeconds: 1.7,
  rageSeconds: 1.6,
  /** The rings of its cry come out of its claws, this far under its middle. */
  mouthY: -40,
  /** The part of the damage that its head takes in its weak moments, and else. */
  openDamage: 1.35,
  closedDamage: 0.7,
  /**
   * Its body: one segment in each `spacing` units, the first one `neck` behind its head. At full life it has `most`
   * segments, at the end `least`: each time it loses a part of its life, its last segment breaks off. The less life it
   * has, the faster it gets: up to `1 + rage` times.
   */
  body: { spacing: 37, neck: 46, most: 14, least: 6, rage: 0.2 },
  /** Its place over Seven before an attack: at least `edge` from the sides of the field. */
  stage: { edge: 330, beside: 110 },
  /** Its run: the mark shows for `warnSeconds`. The waves are `high` high, and `waves` of them cross the field. */
  run: { warnSeconds: 1.05, high: 125, waves: 1.75, lowest: -270, highest: -60, out: 150 },
  /**
   * The shots of its legs in its run: a segment shoots two, to its sides. Its legs glow for `warnSeconds` before. They are
   * plain shots (the user, 2026-12-23; before, they looked like needles).
   */
  spines: { everySeconds: 0.3, warnSeconds: 0.45, speed: 190, radius: 10 },
  /**
   * Its venom: it rises for `riseSeconds`, spits a fan each `everySeconds`, and gapes for `gapeSeconds` after the last
   * drop. A fan is `spread` wide. The whip swings `swing` to each side, `swingsPerSecond` times per second.
   */
  venom: {
    riseSeconds: 0.75,
    everySeconds: 0.62,
    gapeSeconds: 0.75,
    speed: 300,
    radius: 10,
    spread: 1.5,
    dropSeconds: 0.075,
    swing: 0.95,
    swingsPerSecond: 0.8,
    turn: 1.1,
  },
  /**
   * Its coil: the mark of the ring follows Seven for `warnSeconds`, and it is fixed for the last `lockSeconds`. It runs
   * the ring, waits `holdSeconds`, and the ring gets tight in `closeSeconds`: the gap closes. Then its claws clash
   * (`biteSeconds`): they hurt within `reach`. The ring is as large as its body is long: the body covers `cover` radians
   * of it, but its radius is at least `least` and at most `most`. If it missed Seven, it crawls up to its place and is dizzy for `dizzySeconds`.
   * With the clash, rings of drops fly out of the middle, one each `ringSeconds` (`coilRings` of the phase; the user,
   * 2026-12-23). Seven is between two drops of the first ring, and the next ring closes these gaps.
   */
  coil: {
    warnSeconds: 0.75,
    lockSeconds: 0.2,
    cover: 3.9,
    least: 128,
    most: 150,
    holdSeconds: 0.3,
    closeSeconds: 1.05,
    tightest: 50,
    reach: 62,
    biteSeconds: 0.5,
    ringSeconds: 0.22,
    shotSpeed: 220,
    dizzySeconds: 1.9,
  },
  /**
   * Its dive: it goes down within `digLength` units and hunts Seven under the leaves at `speed`. The mark at his place
   * is fixed for `warnSeconds`, then it bursts out: everything within `reach` is hurt for `burstSeconds`. The hunt lasts
   * `mostSeconds` at most.
   */
  dive: {
    digLength: 80,
    speed: 620,
    turnSpeed: 5.6,
    warnSeconds: 0.9,
    reach: 88,
    burstSeconds: 0.16,
    mostSeconds: 2.6,
    shotSpeed: 235,
  },
  phases: {
    1: {
      from: 1,
      attacks: ["venom", "coil", "run"],
      crawlSpeed: 560,
      runSpeed: 800,
      sweeps: 1,
      spines: false,
      fans: 3,
      shots: 5,
      whip: 0,
      coilRings: 1,
      coilShots: 8,
      bursts: 0,
      burstShots: 0,
    },
    2: {
      from: 2 / 3,
      attacks: ["dive", "venom", "run", "coil", "venom"],
      crawlSpeed: 620,
      runSpeed: 900,
      sweeps: 2,
      spines: false,
      fans: 4,
      shots: 6,
      whip: 0,
      coilRings: 1,
      coilShots: 10,
      bursts: 1,
      burstShots: 8,
    },
    3: {
      from: 1 / 3,
      attacks: ["run", "venom", "dive", "coil"],
      crawlSpeed: 680,
      runSpeed: 960,
      sweeps: 1,
      spines: true,
      fans: 2,
      shots: 7,
      whip: 26,
      coilRings: 2,
      coilShots: 10,
      bursts: 2,
      burstShots: 8,
    },
  } satisfies Record<MiniBossPhase, CentipedePhase>,
  /** At its death, this many clumps of pollen. */
  lootClumps: 16,
};

/**
 * A segment of the body of the giant centipede, with its pair of legs. Its back is armor: shots spark off it. It hurts
 * Seven. It has no hit points of its own: it breaks off when the centipede loses life.
 */
export const CENTIPEDE_SEGMENT = {
  radius: 30,
  hitPoints: 1,
};

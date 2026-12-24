import type { PhaseNumber } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Thorn King ("Der Stachelkönig"), the boss at the end of chapter 9 (the autumn garden): a giant hedgehog
// (Erinaceus europaeus) who eats himself fat for the winter. For a ladybird he is a mountain. His arena is a great heap of
// leaves (the form "leafpile"). His idea: spines and leaves. Raised spines throw each stone back, flat spines let it through,
// and his nose is always open: it is ticklish. See `sim/thornking.ts` (his moves), `sim/thornking-body.ts` (his body, his
// spines and what a hit finds), `sim/thornking-weapons.ts` (his spines, his leaves, his husks and the rake). All lengths are
// in field units, all times in seconds, all angles in radians.

/** The boss fight with the Thorn King: the height of his middle at his place. */
export type ThornKingGroup = {
  /** The height, in field units from the middle of the field (y up). */
  top: number;
};

/**
 * The attacks of the Thorn King:
 * - "sniff": his snout comes out and sniffs. At the end he sneezes fans of wet leaves at Seven. Stones on his nose tickle him:
 *   then he sneezes too early, into his own leaves, and he is dazed.
 * - "heave": he throws chestnut husks up. Each one falls on its mark and bursts into spines. A stone opens a husk in the air.
 * - "ripple": his spines rise in a wave that goes over his back. The spines on the crest fly off to both sides.
 * - "ball": he rolls up and bounces through the arena as a pinball. At each edge, apples and leaves fly off him.
 * - "hunt": he digs into the heap. Only his crown sticks out, as the fin of a shark, and it hunts Seven.
 * - "fling": his front paws throw bows of leaves, one to each side of Seven in turns.
 */
export type ThornAttack = "sniff" | "heave" | "ripple" | "ball" | "hunt" | "fling";

/** The way of a wave of spines over his back: to his head, to his tail, to his left or to his right side. */
export type ThornCrest = "ahead" | "back" | "left" | "right";

/** One phase of the Thorn King. */
export type ThornPhase = {
  /** The phase starts when his hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** His attacks, in this order, again and again. */
  attacks: readonly ThornAttack[];
  /** He waits for this time before each attack. */
  guardSeconds: number;
  /** He sniffs for this time before he sneezes. */
  sniffSeconds: number;
  /** The fans of a sneeze, and the leaves of each fan. */
  sneezes: number;
  sneezeLeaves: number;
  /** The husks that he throws up at a time, and the spines of each one. */
  husks: number;
  huskSpines: number;
  /** The waves over his back, one after the other, and the time of each one. */
  crests: readonly ThornCrest[];
  crestSeconds: number;
  /** His ball: its bounces, its speed, and the warning before it starts. */
  bounces: number;
  rollSpeed: number;
  curlSeconds: number;
  /** His hunt under the leaves: its time and its speed. */
  huntSeconds: number;
  huntSpeed: number;
  /** The bows of leaves that his paws throw. */
  flings: number;
  /** A storm blows a leaf into the field each `stormEvery` seconds. `null`: no storm. */
  stormEvery: number | null;
  /** True while his spines never lie flat, except in his weak moments. */
  bristles: boolean;
};

const PHASE_1: ThornPhase = {
  from: 1,
  attacks: ["sniff", "heave"],
  guardSeconds: 0.35,
  sniffSeconds: 2,
  sneezes: 3,
  sneezeLeaves: 9,
  husks: 5,
  huskSpines: 8,
  crests: ["ahead"],
  crestSeconds: 1.15,
  bounces: 5,
  rollSpeed: 1050,
  curlSeconds: 1.05,
  huntSeconds: 5,
  huntSpeed: 470,
  flings: 7,
  stormEvery: null,
  bristles: false,
};

export const THORN_KING = {
  /** The circle of his middle. He is about 420 units long with his snout. */
  radius: 112,
  hitPoints: 29000,
  entryReach: 240,
  entrySeconds: ARRIVAL.seconds,
  /**
   * His entrance: the heap comes with the ground (`arriveSeconds`). It snores. Then it lifts, and one eye opens in the dark
   * between the leaves (`noticeSeconds`). Then his head breaks out, and he cries. A new try after a death has the times
   * `again`.
   */
  entrance: {
    arriveSeconds: ARRIVAL.seconds + 0.9,
    snoreEvery: 1.8,
    noticeSeconds: 1.5,
    again: { arriveSeconds: 0.35, snoreEvery: 1.8, noticeSeconds: 0.7 },
  },
  roarSeconds: 2,
  rageSeconds: 1.8,
  /** In his cry he faces Seven: his mouth is this far under his middle. */
  mouthY: -185,
  /** His body along his axis, from his middle: two circles. */
  body: [
    { along: 48, radius: 112 },
    { along: -44, radius: 112 },
  ],
  /** His head and his nose: in front of his body while his snout is out. */
  head: { along: 158, radius: 46, most: 0.6, turn: 3.2 },
  nose: { along: 206, radius: 27 },
  /**
   * The part of the damage of a hit: on his nose, on his face, on flat spines, on raised spines, through the leaves over him,
   * on his crown in the hunt, in his weak moments (he is dazed from a sneeze, or out of breath), and on his bare belly.
   */
  damage: {
    nose: 1.5,
    face: 1.15,
    flat: 0.85,
    raised: 0.06,
    leaves: 0.4,
    fin: 0.6,
    weak: 1.45,
    belly: 1.8,
  },
  /** Spines that stand up this far throw a stone back. */
  raisedFrom: 0.5,
  /** A wave of spines: its crest is `width` wide (1: half of his body). It goes from -`way` to `way` over his body. */
  crest: { width: 0.44, way: 1.35, reach: 150 },
  /** His place: between -`reach` and `reach`. His body turns `turn` radians in a second. */
  stand: { reach: 430, turn: 2.6, pace: 70 },
  /** He crawls to another place at this speed: under the leaves, or on his short legs. */
  crawl: { covered: 470, open: 380, near: 26 },
  /**
   * His nose: `tickle` points of damage on it make him sneeze too early. Then he is dazed for `dazedSeconds`. A fan of a
   * sneeze is `wide` radians wide, and the next one comes after `everySeconds`.
   */
  sniff: {
    outSeconds: 0.45,
    tickle: 800,
    dazedSeconds: 2.1,
    wide: 1.75,
    everySeconds: 0.32,
    speed: 460,
    endSeconds: 0.55,
  },
  /** His husks: up for `liftSeconds`, one each `everySeconds`, in the air for `flySeconds` with some spread. */
  heave: {
    liftSeconds: 0.55,
    everySeconds: 0.13,
    flySeconds: 1.45,
    spread: 0.35,
    apart: 210,
    radius: 27,
    burst: 52,
    speed: 310,
    endSeconds: 0.45,
  },
  /**
   * The wave over his back: his spines shiver for `shiverSeconds`. Then the crest goes over him. It throws a pair of spines
   * each `stepSeconds`. The next wave starts `overlap` of its time before the end of the last one.
   */
  ripple: { shiverSeconds: 0.65, stepSeconds: 0.062, speed: 400, overlap: 0.35, restSeconds: 1.1 },
  /**
   * His ball: its circle, the lane is fixed for the last `lockSeconds` of the warning. At an edge he rests for
   * `bounceSeconds` while the next lane shows, and turns `hunts` of the way to Seven. `fruit` things fly off him. Each stone
   * turns his way by `nudge` radians for each point of damage. He starts at the part `slow` of his speed, and each bounce
   * makes him faster by `faster`.
   */
  ball: {
    slow: 0.82,
    faster: 0.09,
    radius: 100,
    lockSeconds: 0.34,
    turn: 5,
    bounceSeconds: 0.34,
    hunts: 0.8,
    fruit: 7,
    fruitSpeed: 350,
    nudge: 0.00016,
    uncurlSeconds: 1.5,
  },
  /**
   * The rake at the edge of the arena: its teeth lie at `x` (on one side, then on the other) and `y`. If he rolls over them
   * (nearer than `catch`), its handle hits him after `swingSeconds`. But a slow ball only rolls over the teeth: the handle
   * swings after `bounces` bounces. He turns over in `tumbleSeconds` and lies on his back
   * for `lieSeconds`. Then the rake flies to the other side in `flySeconds`.
   */
  rake: {
    x: 505,
    y: -110,
    catch: 92,
    bounces: 2,
    swingSeconds: 0.24,
    tumbleSeconds: 0.55,
    lieSeconds: 2.5,
    flySeconds: 0.7,
    lowest: 70,
    highest: 210,
  },
  /**
   * His hunt under the leaves: he digs in for `sinkSeconds`. His crown turns at `turn` radians in a second to Seven. It hurts
   * in `radius`. Each `wakeEvery` units, a pair of leaves flies out of his furrow. `stop` points of damage on his crown stop
   * him: he comes up dazed. Then he crawls home at `homeSpeed` and breaks out of the heap: a ring of leaves.
   */
  hunt: {
    sinkSeconds: 0.8,
    turn: 2.1,
    radius: 50,
    wakeEvery: 96,
    wakeSpeed: 190,
    stop: 1500,
    homeSpeed: 880,
    breachSeconds: 0.85,
    ring: 32,
    gaps: 5,
    gap: 0.5,
    ringSpeed: 400,
  },
  /** The bows of leaves of his paws: one each `everySeconds`, `leaves` in each, `wide` radians wide. */
  fling: { everySeconds: 0.44, leaves: 10, wide: 1.05, off: 0.5, speed: 410, endSeconds: 0.7 },
  /** The storm: its leaves come from the top and from one side. The wind changes its side after `turnSeconds`. */
  storm: { speed: 300, spread: 90, turnSeconds: 7 },
  /** After each round of his attacks in the last phase he pants for this time: his spines fall. */
  pantSeconds: 1.9,
  /** The radius of each of his shots. */
  shots: { spine: 9, leaf: 12, apple: 22 },
  /** At the start of these phases, one drop falls for sure. */
  helpPhases: [3, 5],
  phases: {
    1: PHASE_1,
    2: {
      ...PHASE_1,
      from: 0.82,
      attacks: ["ripple", "sniff", "ripple", "heave"],
      guardSeconds: 0.55,
      sniffSeconds: 1.8,
      husks: 6,
      crests: ["ahead", "left", "right"],
    },
    3: {
      ...PHASE_1,
      from: 0.62,
      attacks: ["ball", "ripple", "sniff", "heave"],
      guardSeconds: 0.45,
      sniffSeconds: 1.7,
      sneezes: 4,
      husks: 7,
      crests: ["back", "ahead", "back"],
      crestSeconds: 1.05,
    },
    4: {
      ...PHASE_1,
      from: 0.41,
      attacks: ["hunt", "fling", "ripple", "heave", "sniff"],
      guardSeconds: 0.4,
      sniffSeconds: 1.6,
      sneezes: 4,
      sneezeLeaves: 10,
      husks: 8,
      crests: ["left", "right", "ahead", "back", "ahead"],
      crestSeconds: 0.95,
    },
    5: {
      ...PHASE_1,
      from: 0.2,
      attacks: ["ball", "ripple", "sniff", "hunt", "fling"],
      guardSeconds: 0.25,
      sniffSeconds: 1.5,
      sneezes: 4,
      sneezeLeaves: 10,
      husks: 8,
      crests: ["ahead", "back", "left", "right", "ahead", "back"],
      crestSeconds: 0.85,
      bounces: 7,
      rollSpeed: 1300,
      curlSeconds: 0.85,
      huntSeconds: 4.2,
      huntSpeed: 540,
      flings: 9,
      stormEvery: 0.3,
      bristles: true,
    },
  } satisfies Record<PhaseNumber, ThornPhase>,
  /** At his death, this many clumps of pollen. */
  lootClumps: 28,
};

/** What the figure must know of him. */
export type ThornLook = {
  /** The turn of his head from his axis to Seven (more: to his left). */
  head: number;
  /** How far his snout is out, from 0 (under the leaves, or in his ball) to 1. */
  snout: number;
  /** How far his spines stand up, from 0 (flat) to 1. */
  quills: number;
  /** The waves of spines on his back: the place of the crest (-1 to 1), and its way (0: to his head, more: to his left). */
  waves: { at: number; turn: number }[];
  /** How far he is rolled up (0 to 1), and how far his ball rolled, in radians. */
  curl: number;
  roll: number;
  /** How far he lies on his back, from 0 to 1. */
  belly: number;
  /** How deep he is in the heap, from 0 to 1: at 1 only his crown sticks out. */
  dug: number;
  /** How much his crown glows, from 0 to 1. */
  glow: number;
  /** How near his nose is to a sneeze, from 0 to 1. */
  tickle: number;
  /** How deep the leaves lie over him, from 0 to 1. */
  cover: number;
};

import type { PhaseNumber } from "./enemies.ts";
import { POND_MOON } from "./scenes.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the giant mosquito ("Die Riesenmücke"), the boss at the end of chapter 4 (the pond): the vampire of the
// pond. Her arena is the still, black water with the mirror image of the moon (the form "mirror"). She is a game of her
// needle, her mirror image and her whine. See `sim/giantmosquito.ts` (her moves), `sim/mosquito-stabs.ts` (the marks of her
// needle and the leaves of the water lilies), `sim/mosquito-song.ts` (the rings of her whine) and `sim/mosquito-brood.ts`
// (her rafts of eggs, her larvae, her doubles). All lengths are in field units, all times in seconds, all angles in radians.

/** The boss fight with the giant mosquito: the height of the line on which she hovers. */
export type GiantMosquitoGroup = {
  /** The height of her line, in field units from the middle of the field (y up). */
  top: number;
};

/** Her doubles, her rafts, her larvae and the young mosquitoes. They come in the fight: their groups have none at the start. */
export type MosquitoDoubleGroup = { count: number };
export type EggRaftGroup = { count: number };
export type WrigglerGroup = { count: number };
export type HatchlingGroup = { count: number };

/**
 * The attacks of the giant mosquito (`GIANT_MOSQUITO`):
 * - "sting": a mark on the water follows Seven and then stands still. Her needle strikes there, in a rhythm. Over a leaf of
 *   a water lily, it sticks: her weak moment.
 * - "needles": her needle opens into the six needles of a real mosquito. They fly from far apart to the place of Seven.
 * - "rafts": she glides over the water and lays rafts of eggs.
 * - "legs": her six legs open as a fan and slap on the water.
 * - "whine": she sings. Each tone is a ring with a gap: a high tone is fast and its gap is narrow, a low one is slow and its
 *   gap is wide. In a duet, her mirror image sings the second voice.
 * - "mirror": mist comes up, and there are four of her. Only the real one has a mirror image. They change places, then all
 *   stab at the same time.
 * - "drink": she drinks the light of the moon out of the water. It heals her, and her full belly is a big target.
 * - "seams": she sews rows of stabs over the whole field, with safe lanes between them.
 */
export type MosquitoAttack =
  "sting" | "needles" | "rafts" | "legs" | "whine" | "mirror" | "drink" | "seams";

/** A tone of her whine. */
export type Pitch = "high" | "low";

/** One phase of the giant mosquito. */
export type MosquitoPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. An attack never comes two times in a row. */
  attacks: readonly MosquitoAttack[];
  /** Between two attacks she hovers for this time. */
  hoverSeconds: number;
  /** After her rafts and her song, her next attack comes after this time: the two run together. */
  overlapSeconds: number;
  /** The rhythm of her stabs: the time for which the mark of each stab shows. */
  rhythm: readonly number[];
  /** Each stab into the water throws this many drops of her spit to all sides. A stab into a leaf throws none. */
  spit: number;
  /** The leaves of water lilies that drift through the arena. */
  pads: number;
  /** Her needles: this many volleys. */
  volleys: number;
  /** Her rafts of one attack. */
  rafts: number;
  /** Her legs slap this many times. */
  slaps: number;
  /** The melody of her whine, and true if her mirror image sings each second tone. */
  melody: readonly Pitch[];
  duet: boolean;
};

export const GIANT_MOSQUITO = {
  /** The circle covers her breast, her head and the front of her back part. With her needle she is about 400 units long. */
  radius: 58,
  /** While she is full, her belly is a bigger target. */
  fullRadius: 82,
  hitPoints: 10000,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Her entrance. First nobody is there, only the moon in the water: it comes with the ground (`stillSeconds`, see `ARRIVAL`). Then her mirror image glides through
   * the moon in `glideSeconds`. It comes back and waits in the moon for `waitSeconds`. Then she herself comes down out of the
   * dark in `downSeconds` and unfolds her legs. `again`: the short times of a new try.
   */
  entrance: {
    stillSeconds: 2.7,
    glideSeconds: 2.7,
    waitSeconds: 0.6,
    downSeconds: 1.4,
    again: { stillSeconds: 0.15, glideSeconds: 0.7, waitSeconds: 0.2, downSeconds: 0.7 },
  },
  roarSeconds: 1.9,
  rageSeconds: 1.8,
  /** Her mouth is this far under her middle. The rings of her cry come out of it. */
  mouthY: -70,
  /** The part of the damage that she takes in her weak moments, with a full belly, and else. */
  openDamage: 1.8,
  fullDamage: 1.3,
  closedDamage: 0.65,
  /** Her back part behind her middle hurts Seven too. */
  parts: { tail: 84, tailRadius: 30 },
  /** She hovers over Seven at `speed`, at least `edge` from the sides, and sways. The bot keeps `keep` from her. */
  hover: { speed: 260, edge: 230, sway: 34, swayPerSecond: 0.4, turn: 0.45, keep: 165 },
  /** At the start of these phases, one drop falls for sure (a spot, a shield or a rush). */
  helpPhases: [3, 5],
  phases: {
    // The sting.
    1: {
      from: 1,
      attacks: ["sting", "needles"],
      hoverSeconds: 0.85,
      overlapSeconds: 0.8,
      rhythm: [1.15, 0.64, 0.64],
      spit: 0,
      pads: 2,
      volleys: 3,
      rafts: 0,
      slaps: 0,
      melody: [],
      duet: false,
    },
    // The raft.
    2: {
      from: 0.8,
      attacks: ["rafts", "legs", "sting", "rafts", "needles", "legs", "sting"],
      hoverSeconds: 0.55,
      overlapSeconds: 0.4,
      rhythm: [1.05, 0.58, 0.58],
      spit: 6,
      pads: 2,
      volleys: 3,
      rafts: 3,
      slaps: 2,
      melody: [],
      duet: false,
    },
    // The whine.
    3: {
      from: 0.6,
      attacks: ["whine", "sting", "legs", "whine", "rafts", "needles", "whine", "legs"],
      hoverSeconds: 0.5,
      overlapSeconds: 0.25,
      rhythm: [1, 0.55, 0.85, 0.5],
      spit: 7,
      pads: 2,
      volleys: 2,
      rafts: 3,
      slaps: 3,
      melody: ["low", "low", "high", "low", "high", "high", "low"],
      duet: true,
    },
    // The mirror.
    4: {
      from: 0.4,
      attacks: ["mirror", "needles", "whine", "mirror", "sting", "legs"],
      hoverSeconds: 0.45,
      overlapSeconds: 0.25,
      rhythm: [0.95, 0.5, 0.5],
      spit: 6,
      pads: 2,
      volleys: 4,
      rafts: 0,
      slaps: 3,
      melody: ["high", "low", "high", "low", "high", "high"],
      duet: true,
    },
    // The thirst.
    5: {
      from: 0.2,
      attacks: ["drink", "seams", "whine", "sting", "seams", "legs", "mirror"],
      hoverSeconds: 0.35,
      overlapSeconds: 0.2,
      rhythm: [0.9, 0.48, 0.48, 0.75, 0.46],
      spit: 9,
      pads: 2,
      volleys: 4,
      rafts: 0,
      slaps: 4,
      melody: ["high", "low", "high", "high", "low", "high"],
      duet: true,
    },
  } satisfies Record<PhaseNumber, MosquitoPhase>,
  /**
   * Her stab. The mark follows Seven at `follow` and stands still for the last `lockSeconds`. She hovers `above` over the mark.
   * Then she strikes: the tip of her needle is `reach` in front of her middle and hits the mark, with the radius `radius`,
   * for `strikeSeconds`. After the last stab she rests for `restSeconds` with her needle in the water and flies back in
   * `backSeconds`.
   */
  stab: {
    follow: 560,
    lockSeconds: 0.3,
    above: 330,
    highest: 270,
    reach: 205,
    radius: 46,
    strikeSeconds: 0.14,
    restSeconds: 0.42,
    backSeconds: 0.5,
  },
  /**
   * The drops of her spit: a mosquito spits into the wound before it drinks. They fly as a star from each stab, at `speed`.
   * The star is turned so that Seven is in the middle between two of them: who stands still after his way out is safe.
   */
  spit: { speed: 280, radius: 10 },
  /** Her needle sticks in a leaf for this time: she pulls and struggles. */
  stuckSeconds: 2.9,
  /**
   * Her six needles: her sheath bends back and they open in front of her for `openSeconds`. A fine line shows the way of
   * each one. They start on an arc of the radius `arc` over the angle `spread`, and all fly through the place of Seven: they
   * come from far apart, as the fingers of a hand that closes. The
   * next volley follows after `nextSeconds`.
   */
  needles: {
    count: 6,
    openSeconds: 0.95,
    nextSeconds: 0.62,
    lockSeconds: 0.22,
    arc: 265,
    spread: 3.1,
    speed: 620,
    radius: 10,
    afterSeconds: 0.35,
  },
  /**
   * She lays her rafts: she flies to a side in `startSeconds`, glides across the field in `glideSeconds` at the height `low`,
   * from `reach` on one side to the other, and lays the rafts on her way.
   */
  glide: { startSeconds: 0.65, glideSeconds: 1.7, reach: 520, low: 70, dip: 46 },
  /**
   * Her legs: they open as a fan for `raiseSeconds`. Then they slap on the water one after the other, `stepSeconds` apart,
   * and each one hurts for `slapSeconds`. The fan has `count` lanes over the angle `spread`, each `length` long and `half`
   * wide to each side. The next fan is turned by half a gap.
   */
  legs: {
    count: 6,
    raiseSeconds: 1.05,
    nextSeconds: 0.66,
    stepSeconds: 0.06,
    slapSeconds: 0.12,
    afterSeconds: 0.35,
    spread: 2.5,
    from: 60,
    length: 780,
    half: 24,
  },
  /**
   * Her whine: she breathes in for `breathSeconds`, then a tone comes in each `beatSeconds`. A ring starts with the radius
   * `from` and grows until it is out of the field (`reach`). Its line is `half` wide to each side. Each gap looks at a point
   * at the height `gapY`: the point of the first tone is near Seven, and each next one is `step` away from the one before,
   * but not more than `most` from the middle. Thus both voices sing one melody, and Seven follows it to and fro. Two rings
   * can come at nearly the same time: then their gaps are so near that Seven comes from one to the other one at `pace`,
   * with `calmSeconds` to spare.
   */
  whine: {
    breathSeconds: 0.85,
    beatSeconds: { high: 0.62, low: 0.86 } satisfies Record<Pitch, number>,
    speed: { high: 410, low: 280 } satisfies Record<Pitch, number>,
    /** Half of the angle of the gap. */
    gap: { high: 0.2, low: 0.31 } satisfies Record<Pitch, number>,
    from: 60,
    gapY: -270,
    step: 215,
    most: 520,
    pace: 520,
    calmSeconds: 0.14,
    half: 7,
    reach: 1500,
    /** In a duet, she sings from this far to a side, and her mirror image from the other side. */
    side: 370,
  },
  /**
   * The mirror: the mist rises for `mistSeconds`, and she becomes four in a row (`apart`). They hold still for one step:
   * look for the mirror image. Then they change places in pairs,
   * `swaps` times (`swapSeconds` each). Then the marks of all show for `aimSeconds`, in a row, `markApart` from each other,
   * one of them on Seven. They stab `stabs` times. Who takes `find` (a part of her hit points) from the real one before, has
   * found her: the doubles are gone, and she is dizzy for `foundSeconds`.
   */
  mirror: {
    mistSeconds: 0.9,
    count: 4,
    apart: 350,
    swaps: 4,
    swapSeconds: 0.66,
    bow: 78,
    aimSeconds: 1.05,
    nextAimSeconds: 0.8,
    restSeconds: 0.32,
    stabs: 2,
    markApart: 190,
    find: 0.026,
    foundSeconds: 2.5,
  },
  /**
   * The thirst: she flies to the moon in `sinkSeconds` and drinks for `drinkSeconds`. At each of her `sips`, the water of
   * the moon swings: a slow ring with a gap, as a low tone of her whine. She gets at most `heal` of her full hit
   * points back, and never more than the start of her phase. Her full belly empties in `digestSeconds`. While there is light
   * in her belly, hits fill a counter: at `spill` (a part of her full hit points, it runs out in `forgetSeconds`) she loses
   * all that she drank and is weak for `spillSeconds`.
   */
  drink: {
    sinkSeconds: 0.7,
    drinkSeconds: 3.2,
    sips: 3,
    heal: 0.035,
    digestSeconds: 11,
    spill: 0.034,
    forgetSeconds: 5,
    spillSeconds: 2.4,
  },
  /** Each spot that her needle steals is a light in her belly. She keeps at most this many. When she spills, one comes back. */
  mostStolen: 3,
  /**
   * Her seams: parallel rows of stabs over the whole field, `apart` from each other, one row through Seven. The marks show
   * for `showSeconds`. Then she sews one row after the other at `speed`: a stitch in each `stitch`, with a pause of
   * `turnSeconds` between two rows. Each second pattern runs across. `patterns`: the number of patterns.
   */
  seams: {
    showSeconds: 1.15,
    apart: { down: 222, across: 205 },
    stitch: 104,
    speed: 2500,
    turnSeconds: 0.06,
    patterns: 2,
    tiredSeconds: 1.5,
  },
  /** How dark the pond is in each phase, as the clouds of a storm (0 to 1). */
  gloom: { 1: 0, 2: 0.06, 3: 0.12, 4: 0.3, 5: 0.2 } satisfies Record<PhaseNumber, number>,
  /** At her death, this many clumps of pollen. */
  lootClumps: 22,
};

/**
 * The mirror image of the moon in the black water: its middle and its radius. The painter of the arena puts it there. Her
 * mirror image glides through it before she comes, and she drinks out of it.
 */
export const WATER_MOON = POND_MOON;

/**
 * A leaf of a water lily that drifts through the arena at `speed`. The middle of a mark must be nearer than `radius` to its
 * middle: then the needle sticks in it. They drift between the heights `low` and `high`. A leaf with a hole sinks in
 * `sinkSeconds`, and the next one comes after `nextSeconds`.
 */
export const LILY_PAD = {
  radius: 84,
  speed: 34,
  low: -330,
  high: -70,
  edge: 150,
  growSeconds: 1.4,
  sinkSeconds: 1.1,
  nextSeconds: 3.2,
};

/**
 * One of her doubles: an illusion of mist and midges. Some hits burst it into `midges` midges that fly apart at `speed`:
 * they hurt. It drops nothing.
 */
export const MOSQUITO_DOUBLE = {
  radius: 58,
  hitPoints: 70,
  midges: 9,
  speed: 210,
  midgeRadius: 9,
};

/**
 * A raft of eggs: the eggs of a mosquito stick together and swim on the water, point up. It drops out of her, trembles, and
 * after `hatchSeconds` it lets `larvae` larvae go.
 */
export const EGG_RAFT = {
  radius: 40,
  hitPoints: 150,
  hatchSeconds: 2.9,
  drift: 16,
  larvae: 4,
};

/**
 * A larva of a mosquito. It dives out of the raft and jerks through the water for `swimSeconds`, over a way of `reach`.
 * Then it comes up, hangs head down under the surface and breathes through its tube for `hangSeconds`: now the stones reach
 * it. Then a young mosquito comes out of it. No more than `most` larvae and young mosquitoes live at the same time.
 */
export const WRIGGLER = {
  radius: 22,
  hitPoints: 34,
  swimSeconds: 1.5,
  jerks: 4,
  reach: 210,
  hangSeconds: 2,
  most: 12,
};

/**
 * A young mosquito out of a larva: it dries its wings for `drySeconds`, flies up, turns to Seven for `aimSeconds`, blinks for
 * `warnSeconds` and stings along a straight line at `speed`. Then it is gone.
 */
export const HATCHLING = {
  radius: 19,
  hitPoints: 34,
  drySeconds: 0.6,
  riseSeconds: 0.7,
  rise: 150,
  aimSeconds: 0.5,
  warnSeconds: 0.4,
  speed: 720,
};

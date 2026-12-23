import type { PhaseNumber } from "./enemies.ts";
import type { FloorEntrance } from "./minibosses.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the praying mantis ("Die Gottesanbeterin", Mantis religiosa), the boss at the end of chapter 6 (the
// greenhouse). Her arena is the crown of a large plant under the glass dome (the form "dome"). She does not fly: she clings
// to the stems and the leaves of the crown, and she walks and climbs on them. She is a hunter that waits: green and thin,
// she looks like one more stem among the stems. Her head turns to follow Seven: a mantis is the only insect that looks over
// its shoulder. Then she strikes with her two forelegs, faster than any other boss. She never holds Seven (the rule of the
// user): a strike costs a spot, and he flies on. See `sim/mantis.ts` (her moves), `sim/mantis-brood.ts` (her egg case and
// her nymphs) and `sim/mantis-lanes.ts` (the lanes of her strikes). All lengths are in field units, all times in seconds,
// all angles in radians.

/** The boss fight with the praying mantis: the height of her middle on the two stems in the middle of the crown. */
export type MantisGroup = {
  /** The height, in field units from the middle of the field (y up). */
  top: number;
};

/** Her egg case and her nymphs. They come only in the fight: their groups have none at the start. */
export type MantisBroodGroup = { count: number };

/**
 * The attacks of the praying mantis:
 * - "strike": her arms open, and a lane shows on the leaves. Then she strikes along the lane, and her whole body lunges
 *   after her arms. After it her arms stay out for a moment: her weak moment. Then she climbs to a new stem.
 * - "double": a strike from her stem, then she leaps to a large leaf at the side of the crown and strikes across the field.
 * - "frenzy": her madness. Strikes in a row: before each one she leaps to a new place around Seven.
 * - "display": the threat of a mantis. She rears up, spreads her wings with the two eye spots and rattles them: fans of
 *   shots fly out of them.
 * - "eggs": she lays an egg case on her stem. If nobody breaks it, it hatches a swarm of tiny nymphs that rush at Seven.
 * - "groom": she cleans her forelegs with her mouth, as a real mantis does after a hunt. Her arms are open: a weak moment.
 */
export type MantisAttack = "strike" | "double" | "frenzy" | "display" | "eggs" | "groom";

/** One phase of the praying mantis. */
export type MantisPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. */
  attacks: readonly MantisAttack[];
  /** She waits on her stem for this time before each attack. */
  lurkSeconds: number;
  /** Her arms open and her lane shows for this time before a strike: the warning. */
  cockSeconds: number;
  /** After a strike, her arms stay out for this time: her weak moment. */
  recoverSeconds: number;
  /** The strikes of her frenzy. */
  frenzy: number;
  /** Her display: this many volleys. In each, a fan of `fanShots` shots at `shotSpeed` from each eye spot. In the last phase each fan is a ring. */
  volleys: number;
  fanShots: number;
  shotSpeed: number;
  /** The nymphs that come out of one egg case. */
  nymphs: number;
  /** Her groom takes this time. */
  groomSeconds: number;
};

/** A stem of the crown: her middle when she sits on it, and the direction of her head along it. */
export type MantisPerch = { x: number; y: number; aimX: number; aimY: number };

/** The root of the crown: all stems come from it, over the top edge of the field. */
const ROOT = { x: 0, y: 1150 };

/** A stem: its middle, and its direction away from the root. */
function perch(x: number, y: number): MantisPerch {
  const far = Math.hypot(x - ROOT.x, y - ROOT.y);
  return { x, y, aimX: (x - ROOT.x) / far, aimY: (y - ROOT.y) / far };
}

export const MANTIS = {
  /** The circle of her middle (the base of her wings). The whole animal is about 380 units long. */
  radius: 44,
  hitPoints: 23000,
  /** Her figure reaches this far from her middle. */
  entryReach: 200,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Her entrance: she sits on the middle stem when the crown comes with the ground (`floorY`), still as a stem, and sways
   * with it. Then her head turns to Seven (`noticeSeconds`), and she unfolds from the stem (`riseSeconds`). Then her cry.
   */
  entrance: {
    floorY: 305,
    unawareSeconds: 1.6,
    noticeSeconds: 1.5,
    riseSeconds: 0.9,
    sitting: 0,
    again: { unawareSeconds: 0.2, noticeSeconds: 0.6, riseSeconds: 0.4 },
  } satisfies FloorEntrance,
  roarSeconds: 1.9,
  rageSeconds: 1.7,
  /** In her cry she faces Seven: her mouth is this far under her middle. */
  mouthY: -125,
  /**
   * Her body along her axis, from her middle: `along` to her head (negative: to her tail) and the radius of each circle.
   * Her head is the first one.
   */
  body: [
    { along: 122, radius: 30 },
    { along: 70, radius: 22 },
    { along: 0, radius: 44 },
    { along: -72, radius: 42 },
    { along: -138, radius: 30 },
  ],
  /** The stems of the crown, from the left to the right. She sits on them, her head away from the root. */
  perches: [
    perch(-630, 190),
    perch(-420, 250),
    perch(-210, 290),
    perch(0, 305),
    perch(210, 290),
    perch(420, 250),
    perch(630, 190),
  ],
  /** She enters on this stem: the one in the middle. */
  firstPerch: 3,
  /** The two large leaves at the sides of the crown: from there she strikes across the field. */
  ledges: { x: 655, lowest: -260, highest: 60 },
  /**
   * The part of the damage of a hit: while she prays on her stem (her folded forelegs cover her: the stones make sparks),
   * while she walks, while her arms are open, in her weak moment after a strike, while she grooms, in her display, and in
   * the air.
   */
  damage: { praying: 0.3, walking: 0.75, open: 1, weak: 1.6, groom: 1.5, display: 1.25, air: 0.5 },
  /** Her walk from stem to stem: at `speed`, and she turns along a stem in `alignSeconds`. */
  walk: { speed: 360, alignSeconds: 0.35 },
  /**
   * Her strike: her arms reach `reach` beyond her head, and her body lunges at most `lunge` after them. Her middle stays
   * over `lowest`. The lane goes `over` beyond Seven. Her aim is fixed for the last `lockSeconds` of her warning. Her arms
   * go out in `outSeconds`, and they hurt until `holdSeconds` later. The lane is two arms wide: `width` to each side.
   */
  strike: {
    reach: 140,
    lunge: 520,
    lowest: -200,
    over: 70,
    lockSeconds: 0.22,
    outSeconds: 0.1,
    holdSeconds: 0.16,
    width: 34,
  },
  /** Her head turns to Seven at most `turn` radians in a second, and at most `most` radians from her axis. */
  head: { turn: 4.5, most: 1.7 },
  /** Her leap to a new place: it takes `seconds`. In the air her body does not hurt. Her frenzy leaps `far` from Seven. */
  leap: { seconds: 0.5, far: 440 },
  /**
   * Her display: she rears up for `rearSeconds` (her wings open, and they rattle). Then each `everySeconds` a fan flies
   * from each of her two eye spots (`spots` to the side of her middle), `spread` wide around Seven. Seven is always in the
   * middle between two shots. She closes her wings in `closeSeconds`. In the last phase, a fan is a ring of `ringShots`
   * with `ringGaps` gaps, each `ringGap` wide.
   */
  display: {
    rearSeconds: 0.8,
    everySeconds: 0.55,
    spread: 1.5,
    closeSeconds: 0.5,
    spots: 72,
    radius: 11,
    ringShots: 16,
    ringGaps: 3,
    ringGap: 0.42,
  },
  /** Her eggs: she lays an egg case in `laySeconds`, this far behind her middle. At most `most` at a time. */
  eggs: { laySeconds: 1.3, behind: 175, most: 2 },
  /** At the start of these phases, one drop falls for sure. */
  helpPhases: [3, 5],
  phases: {
    1: {
      from: 1,
      attacks: ["strike", "strike", "groom"],
      lurkSeconds: 1.15,
      cockSeconds: 0.62,
      recoverSeconds: 1.05,
      frenzy: 0,
      volleys: 0,
      fanShots: 0,
      shotSpeed: 0,
      nymphs: 0,
      groomSeconds: 1.9,
    },
    2: {
      from: 0.8,
      attacks: ["strike", "display", "strike", "groom"],
      lurkSeconds: 1,
      cockSeconds: 0.58,
      recoverSeconds: 1,
      frenzy: 0,
      volleys: 2,
      fanShots: 5,
      shotSpeed: 300,
      nymphs: 0,
      groomSeconds: 1.7,
    },
    3: {
      from: 0.6,
      attacks: ["eggs", "strike", "display", "double", "groom"],
      lurkSeconds: 0.9,
      cockSeconds: 0.54,
      recoverSeconds: 0.95,
      frenzy: 0,
      volleys: 2,
      fanShots: 5,
      shotSpeed: 320,
      nymphs: 6,
      groomSeconds: 1.6,
    },
    4: {
      from: 0.4,
      attacks: ["double", "display", "eggs", "strike", "double", "groom"],
      lurkSeconds: 0.8,
      cockSeconds: 0.5,
      recoverSeconds: 0.9,
      frenzy: 0,
      volleys: 3,
      fanShots: 6,
      shotSpeed: 330,
      nymphs: 7,
      groomSeconds: 1.45,
    },
    5: {
      from: 0.2,
      attacks: ["frenzy", "display", "eggs", "frenzy", "groom"],
      lurkSeconds: 0.6,
      cockSeconds: 0.44,
      recoverSeconds: 0.85,
      frenzy: 4,
      volleys: 3,
      fanShots: 0,
      shotSpeed: 330,
      nymphs: 8,
      groomSeconds: 1.25,
    },
  } satisfies Record<PhaseNumber, MantisPhase>,
  /** At her death, this many clumps of pollen. */
  lootClumps: 24,
};

/**
 * Her egg case (an ootheca): a ball of foam that gets hard on her stem. It hatches after `hatchSeconds`. It trembles for
 * the last `trembleSeconds`. Its nymphs come out in a fan to Seven.
 */
export const OOTHECA = {
  radius: 34,
  hitPoints: 420,
  hatchSeconds: 4.8,
  trembleSeconds: 1.6,
  fan: 1.4,
};

/**
 * A nymph: a tiny mantis. It hops at `speed` to Seven, a hop each `hopSeconds`, and it turns at most `turn` in a second.
 * After `huntSeconds` it runs straight on and leaves the field. Its touch costs a spot, and then it is gone.
 */
export const MANTIS_NYMPH = {
  radius: 16,
  hitPoints: 26,
  speed: 330,
  hopSeconds: 0.3,
  turn: 2.1,
  huntSeconds: 2.6,
};

/** What the figure must know of her. */
export type MantisLook = {
  /** The turn of her head from her axis to Seven, in radians (more: to her left). */
  head: number;
  /** How far her arms are out, from 0 (folded) to 1 (her full reach). */
  reach: number;
  /** How high she is in a leap, from 0 (on the leaves) to 1. */
  air: number;
};

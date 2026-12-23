import type { PhaseNumber } from "./enemies.ts";
import type { FloorEntrance } from "./minibosses.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the stag beetle ("Der Hirschkäfer", Lucanus cervus), the boss at the end of chapter 2 (the forest
// floor). His arena is the cut stump of an old oak, with its year rings and a flow of dark sap: real stag beetles fight
// for such places. He walks on the stump on his six legs, his antlers to Seven. See `sim/stagbeetle.ts` (his moves),
// `sim/year-rings.ts` (the waves in the wood) and `sim/stagbranches.ts` (the pieces of bark that he throws). All lengths
// are in field units, all times in seconds, all angles in radians.

/** The boss fight with the stag beetle: the height of the line on which he walks. */
export type StagBeetleGroup = {
  /** The height of his line, in field units from the middle of the field (y up). */
  top: number;
};

/** The pieces of bark of the stag beetle. They come only when he throws them: their group has none at the start. */
export type StagBranchGroup = {
  count: number;
};

/**
 * The attacks of the stag beetle (`STAG_BEETLE`):
 * - "snap": he opens his antlers, and their reach shows on the floor. He lunges, and the antlers snap shut there. If
 *   Seven is out of the reach, the antlers stick in the wood: his weak moment.
 * - "toss": he hooks a piece of bark with his antlers, as a rival, and throws it at Seven.
 * - "rings": he rears up and stamps: waves run outwards along the year rings of the stump, each with gaps.
 * - "sap": he dips his antlers into the flow of sap and flings it up: slow, heavy drops fall.
 * - "flight": he opens his wing covers and charges through the field on marked lanes. His back is bare: his weak moment.
 */
export type StagAttack = "snap" | "toss" | "rings" | "sap" | "flight";

/** The guests at his sap in one phase: how many of each kind come together. */
export type StagGuests = Partial<
  Record<"chafers" | "woodants" | "bombardiers" | "beetles", number>
>;

/** One phase of the stag beetle. */
export type StagPhase = {
  /** The phase starts when his hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** His attacks, in this order, again and again. An attack never comes two times in a row. */
  attacks: readonly StagAttack[];
  /** Between two attacks he walks over Seven for this time. */
  walkSeconds: number;
  /** After the rings and the sap, his next attack comes after this time: the two attacks run together. */
  comboSeconds: number;
  /** His snap: he opens his antlers for this time, and for this time before the next lunge in a row. */
  openSeconds: number;
  nextOpenSeconds: number;
  /** His snap: this many lunges in a row. Only the last one can stick in the wood. */
  snaps: number;
  /** His toss: this many pieces of bark, one after the other. */
  branches: number;
  /** His stamps: this many waves in the year rings, one after the other, each with other gaps. */
  rings: number;
  /** The sap: this many drops. */
  drops: number;
  /** His flight: this many lanes. */
  lanes: number;
  /** On each lane, this many drops of the sap on his antlers fall behind him. */
  trail: number;
};

export const STAG_BEETLE = {
  /** The circle covers his head shield and the front of his wing covers. With the antlers he is about 370 units long. */
  radius: 78,
  /** 7400 before 2026-12-23: 15 % less, because his guests catch stones too (the user). */
  hitPoints: 6290,
  entrySeconds: ARRIVAL.seconds,
  /**
   * He stands at the flow of sap near the top edge, his back to Seven, and licks it. Then he hears Seven, turns round,
   * gets furious and walks to his line. The stump is high: he looks only a little smaller there (`sitting`).
   */
  entrance: {
    floorY: 150,
    unawareSeconds: 1.8,
    noticeSeconds: 1,
    riseSeconds: 0.9,
    sitting: 0.1,
    again: { unawareSeconds: 0.3, noticeSeconds: 0.5, riseSeconds: 0.5 },
  } satisfies FloorEntrance,
  roarSeconds: 1.9,
  rageSeconds: 1.8,
  /** His mouth is this far under his middle. The rings of his cry come out of it. */
  mouthY: -70,
  /**
   * The part of the damage that he takes in his weak moments (his antlers stick, or his back is bare), else, and while
   * his armor is closed (`armor`).
   */
  openDamage: 1.5,
  closedDamage: 0.6,
  armoredDamage: 0.22,
  /**
   * His body reaches out of the circle of his radius: his antlers (`antlers` in front of his middle) and his back part
   * (`tail` behind it) hurt Seven too. The antlers do not hurt while they stick in the wood.
   */
  parts: { antlers: 120, antlersRadius: 48, tail: 72, tailRadius: 62 },
  /**
   * His armor in phase 2: his neck shield and his wing covers close, and shots glance off with sparks. In his weak
   * moment, each `plateHitPoints` of damage break off one of the three plates, but the next one not before
   * `plateSeconds`: one weak moment takes two of them at most. Without plates, he takes the plain
   * damage. At the start of phase 3, the plates that are left break off.
   */
  armor: { plates: 3, plateHitPoints: 190, plateSeconds: 1.2 },
  /**
   * His walk: at `speed` to a place over Seven, at least `edge` from the sides of the field. He turns his antlers to
   * Seven, at most `turn` to the side. The bot keeps `keep` from him.
   */
  walk: { speed: 250, edge: 170, turn: 0.5, keep: 185 },
  /**
   * At the start of these phases, one drop falls for sure (a spot, a shield or a rush): nothing else in his long fight
   * can drop help for sure, while the ants of the queen do.
   */
  helpPhases: [3, 5],
  /**
   * Other insects of the chapter come to the sap too, as real ones do: stronger ones in each phase, as with the queen of the ants
   * (the user, 2026-12-23; before, only rose chafers). The first ones come `firstSeconds` after his cry, the next ones
   * `againSeconds` after the last one of them died. They float over him, in a row at the height `top` (the rhinoceros beetles at
   * `beetleTop`, `chaferWidth`: a part of the width of the field). They come only while he walks: never in the middle of an attack.
   * No hornets: the user does not want them in chapter 2.
   */
  guests: {
    top: 390,
    beetleTop: 325,
    chaferWidth: 0.5,
    firstSeconds: 5,
    againSeconds: 14,
    phases: {
      1: { chafers: 2 },
      2: { woodants: 5 },
      3: { bombardiers: 2 },
      4: { beetles: 2 },
      5: { beetles: 2, chafers: 3 },
    } satisfies Record<PhaseNumber, StagGuests>,
  },
  /**
   * Rows of small flying ants that do not spit: one stone kills each of them. They are there for the drops: each dead enemy
   * can drop one (the user, 2026-12-23). They fly under the other guests, in full view. The next row comes `againSeconds` after the last ant died.
   */
  ants: { count: 8, top: 250, firstSeconds: 3, againSeconds: 7 },
  phases: {
    1: {
      from: 1,
      attacks: ["snap", "toss"],
      walkSeconds: 1.1,
      comboSeconds: 1.1,
      openSeconds: 1.05,
      nextOpenSeconds: 0.7,
      snaps: 1,
      branches: 2,
      rings: 1,
      drops: 0,
      lanes: 0,
      trail: 0,
    },
    2: {
      from: 0.8,
      attacks: ["snap", "sap", "toss", "snap", "toss", "sap"],
      walkSeconds: 0.9,
      comboSeconds: 1.2,
      openSeconds: 1,
      nextOpenSeconds: 0.7,
      snaps: 1,
      branches: 2,
      rings: 1,
      drops: 12,
      lanes: 0,
      trail: 0,
    },
    3: {
      from: 0.6,
      attacks: ["rings", "snap", "sap", "rings", "toss", "snap"],
      walkSeconds: 0.8,
      comboSeconds: 0.9,
      openSeconds: 0.95,
      nextOpenSeconds: 0.65,
      snaps: 2,
      branches: 3,
      rings: 2,
      drops: 14,
      lanes: 0,
      trail: 0,
    },
    4: {
      from: 0.4,
      attacks: ["flight", "snap", "sap", "rings", "toss"],
      walkSeconds: 0.7,
      comboSeconds: 0.6,
      openSeconds: 0.9,
      nextOpenSeconds: 0.6,
      snaps: 2,
      branches: 3,
      rings: 2,
      drops: 15,
      lanes: 3,
      trail: 4,
    },
    5: {
      from: 0.2,
      attacks: ["rings", "snap", "sap", "flight", "toss"],
      walkSeconds: 0.5,
      comboSeconds: 0.4,
      openSeconds: 0.85,
      nextOpenSeconds: 0.55,
      snaps: 3,
      branches: 3,
      rings: 3,
      drops: 20,
      lanes: 4,
      trail: 6,
    },
  } satisfies Record<PhaseNumber, StagPhase>,
  /**
   * His snap: he opens his antlers (`openSeconds` and `nextOpenSeconds` in `phases`). The mark of their
   * reach (a circle of the radius `reach`) follows Seven until `lockSeconds` before the lunge. It stays between `lowest`
   * and `highest`. Then he lunges in `lungeSeconds`: his middle stops `stop` behind the mark. The antlers snap shut and
   * hurt Seven in the circle for `biteSeconds`. If Seven is out of it after the last lunge, they stick for
   * `stuckSeconds`. Else he pulls them back after `pullSeconds`. Then he walks back to his line in `backSeconds`.
   */
  snap: {
    lockSeconds: 0.35,
    lungeSeconds: 0.17,
    reach: 118,
    stop: 150,
    lowest: -290,
    highest: 20,
    biteSeconds: 0.1,
    pullSeconds: 0.45,
    stuckSeconds: 2.3,
    backSeconds: 0.8,
  },
  /**
   * His toss: he bends his head down and hooks a piece of bark for `hookSeconds` (`nextHookSeconds` for the next piece):
   * it lifts between his antlers. Then he throws it at Seven, and waits for `afterSeconds`. The piece starts `from`
   * in front of his middle.
   */
  toss: { hookSeconds: 0.9, nextHookSeconds: 0.5, afterSeconds: 0.45, from: 130 },
  /**
   * His stamps: he walks to the middle in `walkSeconds`, rears up for `rearSeconds` (`nextRearSeconds` for the next one)
   * and stamps.
   */
  stamp: { walkSeconds: 0.7, rearSeconds: 0.85, nextRearSeconds: 0.6, afterSeconds: 0.4 },
  /**
   * A wave in the year rings: it starts `start` around his feet and runs outwards at `speed`, until it is `end` wide:
   * then it is out of the field. It hurts `half` to each side of its line. It has `gaps` gaps at the same distance from
   * each other, all around. Each gap is `gap` units wide at each place (near his feet, at most the part `openPart`
   * of the wave is open). One gap is `least` to `most` (radians) to one side of Seven, the gap of the next wave is at his other
   * side.
   */
  ring: {
    start: 90,
    speed: 250,
    end: 1080,
    half: 13,
    gaps: 6,
    gap: 150,
    openPart: 0.6,
    least: 0.28,
    most: 0.5,
  },
  /**
   * The sap: he swings his antlers back for `windSeconds` and flings it up for `flingSeconds`. Then, for `rainSeconds`,
   * drops with the radius `radius` fall at `speed` from over the top edge. Each `aimed`th drop falls at the column of
   * Seven, the others are spread over `width`. The drops behind him in his flight fall slower, at `trailSpeed`.
   */
  sap: {
    windSeconds: 0.85,
    flingSeconds: 0.45,
    rainSeconds: 3.4,
    radius: 21,
    speed: 255,
    width: 1400,
    aimed: 2,
    trailSpeed: 150,
  },
  /**
   * His flight: he opens his wing covers for `openSeconds` and flies up out of the field in `leaveSeconds`. Then each
   * lane shows for `aimSeconds` (`nextAimSeconds` for the next ones) through the place of Seven, and he charges along it
   * at `speed`, from `out` beyond one edge to `out` beyond the other. After the last lane, he comes back over the top
   * edge in `arriveSeconds`. His thin wings do not fit under the covers at once: he folds them for `foldSeconds`. His
   * back is bare all the time. A lane from the side climbs or falls by `slant` at most; a lane from the top goes down at
   * `steep` to each side.
   */
  flight: {
    openSeconds: 0.9,
    leaveSeconds: 0.6,
    aimSeconds: 1.05,
    nextAimSeconds: 0.7,
    speed: 1250,
    out: 230,
    slant: 0.15,
    steep: 0.75,
    arriveSeconds: 0.9,
    foldSeconds: 1.9,
  },
  /** The dusk of his flight: how dark the forest is in each phase, as the clouds of a storm (0 to 1). */
  dusk: { 1: 0, 2: 0, 3: 0.12, 4: 0.42, 5: 0.55 } satisfies Record<PhaseNumber, number>,
  /** At his death, this many clumps of pollen. */
  lootClumps: 18,
};

/**
 * A piece of the bark of the oak that the stag beetle throws. It flies at `speed` in a straight line to the place of
 * Seven, turns, and leaves the field. It catches the shots. About four stones break it into splinters. It is long: its
 * two ends (`end` from its middle) hurt Seven too.
 */
export const STAG_BRANCH = {
  radius: 36,
  hitPoints: 70,
  speed: 460,
  end: 44,
  endRadius: 24,
  /** It makes this many turns in a second. */
  spin: 0.6,
};

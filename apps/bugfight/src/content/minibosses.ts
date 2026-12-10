import { ARRIVAL } from "./tuning.ts";

// The numbers of two prototypes of mini bosses (the user's words, 2026-12-10: "Mini Bosse sind toll"): the giant
// leafcutter and the bullet ant. They are in the free play (tab "Bosses") and not in the campaign: the user decides
// later where they go. See "The giant leafcutter" and "The bullet ant" in DESIGN.md.

/**
 * The entrance of a mini boss that sits on the floor (`sim/floor-entrance.ts`): it sits at `floorY` and comes with the
 * ground in the arrival. It does its own thing for `unawareSeconds`: it has not seen Seven. Then it sees him
 * (`noticeSeconds`), lifts off and flies to its line in `riseSeconds`. On the floor it looks `sitting` smaller (far from
 * the camera). In a new try after a death, the entrance is short (`again`).
 */
export type FloorEntrance = {
  floorY: number;
  unawareSeconds: number;
  noticeSeconds: number;
  riseSeconds: number;
  sitting: number;
  again: { unawareSeconds: number; noticeSeconds: number; riseSeconds: number };
};

/** The boss fight with the giant leafcutter: the height of the line on which she hovers. */
export type GiantCutterGroup = {
  /** The height of her line, in field units from the middle of the field (y up). */
  top: number;
};

/** The attacks of the giant leafcutter (`GIANT_CUTTER`). */
export type GiantCutterAttack = "cut" | "wall" | "whirl";

/** One phase of the giant leafcutter. */
export type GiantCutterPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. */
  attacks: readonly GiantCutterAttack[];
  /** Before each attack she glides to a new place on her line in this time. */
  glideSeconds: number;
  /** Her scissor cut: this many cuts, one after the other. */
  cuts: number;
  /** Her wall of leaves: this many walls, one after the other, and the speed of their fall. */
  walls: number;
  wallSpeed: number;
  /** Her whirl: this many pieces of leaf circle around her. */
  pieces: number;
};

/**
 * The giant leafcutter ("Riesen-Blattschneiderin"): a prototype of a mini boss for the gardens of fungus of the ant nest.
 * A soldier of the leafcutter ants: a huge head with jaws as sharp as scissors. She hovers on a line near the top and
 * glides from place to place on it before each attack. Her attacks:
 * - "cut": she opens her jaws and aims: a line from her jaws through Seven lights up (the warning). Then her jaws snap:
 *   the cut hurts along the whole line. In phase 2 and 3, two and three cuts come one after the other, each through
 *   the place of Seven at its start. After the last cut, her jaws stick for a moment: her weak spot.
 * - "wall": she shreds her leaf. A wall of leaf pieces falls from the top edge, with one gap near Seven. In phase 2 and
 *   3, two and three walls come one after the other, each with its gap away from the gap before.
 * - "whirl" (from phase 2 on): she spins: pieces of leaf circle around her, and she cuts her way down to Seven. At the
 *   end the pieces fly off, and she is dizzy for a moment: her weak spot. Then she flies back to her line.
 * All lengths are in field units, all times in seconds.
 */
export const GIANT_CUTTER = {
  /** Her body is about 180 units wide: the circle covers her head and her middle. */
  radius: 80,
  hitPoints: 1600,
  entrySeconds: ARRIVAL.seconds,
  /** She sits on the floor near the top edge and cuts a leaf, then she sees Seven. */
  entrance: {
    floorY: 320,
    unawareSeconds: 1.2,
    noticeSeconds: 0.9,
    riseSeconds: 1.1,
    sitting: 0.22,
    again: { unawareSeconds: 0, noticeSeconds: 0.5, riseSeconds: 0.7 },
  } satisfies FloorEntrance,
  roarSeconds: 1.8,
  rageSeconds: 1.8,
  /** Her jaws are this far under her middle. The cry and the cuts come out of them. */
  mouthY: -30,
  /** She stays this far from the side edges. */
  edge: 220,
  /** The part of the damage that she takes on her weak spot, and else (her head is armor). */
  openDamage: 1.5,
  closedDamage: 0.6,
  /** Her glide: at least `least` to the side, and she bobs `bob` up and down. */
  glide: { least: 280, bob: 6, bobPerSecond: 0.5 },
  phases: {
    1: {
      from: 1,
      attacks: ["cut", "wall", "cut", "wall"],
      glideSeconds: 1.1,
      cuts: 1,
      walls: 1,
      wallSpeed: 230,
      pieces: 6,
    },
    2: {
      from: 2 / 3,
      attacks: ["whirl", "cut", "wall", "cut"],
      glideSeconds: 0.9,
      cuts: 2,
      walls: 2,
      wallSpeed: 255,
      pieces: 8,
    },
    3: {
      from: 1 / 3,
      attacks: ["whirl", "cut", "wall", "whirl", "cut"],
      glideSeconds: 0.7,
      cuts: 3,
      walls: 3,
      wallSpeed: 280,
      pieces: 10,
    },
  } satisfies Record<1 | 2 | 3, GiantCutterPhase>,
  /**
   * Her scissor cut: the line shows for `aimSeconds` (`nextAimSeconds` for the next cut in a row), then the cut hurts for
   * `cutSeconds`, `width` to each side of the line. After the last cut, her jaws stick for `stuckSeconds`.
   */
  cut: { aimSeconds: 0.8, nextAimSeconds: 0.55, cutSeconds: 0.2, width: 28, stuckSeconds: 1 },
  /**
   * Her wall of leaves: she shreds her leaf for `shredSeconds`. Then a row of leaf pieces falls from the top edge: one
   * piece each `spacing` across the field, but none in a gap of `gap` units near Seven (within `gapReach`). A second
   * wall comes `wallGapSeconds` later, with its gap at least `shift` from the first gap.
   */
  wall: {
    shredSeconds: 0.7,
    spacing: 74,
    gap: 180,
    gapReach: 320,
    shift: 300,
    pieceRadius: 17,
    wallGapSeconds: 1.4,
    afterSeconds: 0.5,
  },
  /**
   * Her whirl: she spins for `spinSeconds` while the ring of pieces grows to `reach`. Then she cuts her way down to Seven
   * in `diveSeconds` (no lower than `lowest`; the ring turns `turnsPerSecond`). At the end, the pieces fly off at
   * `flySpeed`, she is dizzy for `dizzySeconds`, and she flies back to her line in `backSeconds`.
   */
  whirl: {
    spinSeconds: 0.6,
    reach: 170,
    pieceRadius: 20,
    turnsPerSecond: 0.8,
    diveSeconds: 1.7,
    lowest: -200,
    above: 60,
    flySpeed: 280,
    dizzySeconds: 1.1,
    backSeconds: 1,
  },
  /** At her death, this many clumps of pollen. */
  lootClumps: 14,
};

/** The boss fight with the bullet ant: the height of her line at the start. */
export type BulletAntGroup = {
  top: number;
};

/** The attacks of the bullet ant (`BULLET_ANT`). */
export type BulletAntAttack = "sprint" | "salvo";

/** One phase of the bullet ant. */
export type BulletAntPhase = {
  from: number;
  attacks: readonly BulletAntAttack[];
  /** Between two attacks she stalks Seven for this time. */
  stalkSeconds: number;
  /** Her sprint: this many sprints in a row. */
  sprints: number;
  /** Her salvo: this many shots of venom. */
  shots: number;
};

/**
 * The bullet ant ("Patronenameise"): a prototype of a mini boss for the tunnels of the ant nest. The ant with the most
 * painful sting in the world: big, black and fast. She hunts Seven: she stalks him from his side and from above, then
 * she sprints at him in a straight line, brakes and turns. Her attacks:
 * - "sprint": she crouches and aims: the line of her sprint shows on the floor. Then she shoots along it, her sting
 *   first. In phase 2 and 3, two and three sprints come in a row. After the last sprint she pants: her weak spot. While
 *   she pants, her sting hangs limp: Seven can fly under her and shoot.
 * - "salvo": she turns her back on Seven and shoots fast drops of venom from her sting at him.
 * - Her rage: the less life she has, the faster she gets (`rage`).
 * Her sting hurts more than other bodies: a touch costs `stingSpots` spots. All lengths are in field units, all times in
 * seconds.
 */
export const BULLET_ANT = {
  radius: 62,
  hitPoints: 1600,
  entrySeconds: ARRIVAL.seconds,
  /** She sits on the floor near the top edge and cleans her feelers, then she sees Seven. */
  entrance: {
    floorY: 300,
    unawareSeconds: 1.2,
    noticeSeconds: 0.9,
    riseSeconds: 1,
    sitting: 0.22,
    again: { unawareSeconds: 0, noticeSeconds: 0.5, riseSeconds: 0.6 },
  } satisfies FloorEntrance,
  roarSeconds: 1.6,
  rageSeconds: 1.6,
  mouthY: 0,
  /**
   * Her long body reaches out of the circle of her radius: her head (`head` in front of her middle) and her back part
   * with the sting (`tail` behind it) hurt Seven too.
   */
  parts: { head: 58, headRadius: 24, tail: 64, tailRadius: 26 },
  openDamage: 1.5,
  closedDamage: 0.6,
  stingSpots: 2,
  /**
   * Her rage: all her speeds are `1 + rage * lost` times higher, and her waits as much shorter (`lost` is the part of
   * her hit points that she lost, from 0 to 1).
   */
  rage: 0.6,
  /**
   * She stalks Seven: she flies at `speed` to a place `side` to one side of him and `height` over him (no higher than
   * `highest`, no lower than `lowest`, `edge` from the sides of the field). After each attack she takes the other side:
   * her sprints cross the field at a slant. Her wait there is up to `spread` longer or shorter by chance. The bot keeps
   * `keep` from her body while she stalks, turns and aims her sting.
   */
  stalk: {
    side: 330,
    height: 230,
    highest: 330,
    lowest: -120,
    edge: 90,
    speed: 320,
    spread: 0.25,
    keep: 150,
  },
  phases: {
    1: { from: 1, attacks: ["sprint", "sprint", "salvo"], stalkSeconds: 1.2, sprints: 1, shots: 3 },
    2: {
      from: 2 / 3,
      attacks: ["sprint", "salvo", "sprint"],
      stalkSeconds: 1,
      sprints: 2,
      shots: 3,
    },
    3: {
      from: 1 / 3,
      attacks: ["sprint", "salvo", "sprint", "sprint"],
      stalkSeconds: 0.8,
      sprints: 3,
      shots: 5,
    },
  } satisfies Record<1 | 2 | 3, BulletAntPhase>,
  /**
   * Her sprint: she aims for `aimSeconds` (`nextAimSeconds` for the next sprint in a row; never less than
   * `leastAimSeconds` in her rage), then she sprints at `speed` (on average: fast at the start, she brakes at the end)
   * `overshoot` past the place of Seven along her line: she stops at most `drop` under the height of Seven, no lower
   * than `lowest`, and `edge` from the sides. Thus she pants near his height, and he can fly under her. Between two
   * sprints she turns for `turnSeconds`. After the last she pants for `pantSeconds`.
   */
  sprint: {
    aimSeconds: 0.8,
    nextAimSeconds: 0.6,
    leastAimSeconds: 0.5,
    speed: 1100,
    overshoot: 240,
    drop: 0,
    lowest: -330,
    edge: 80,
    turnSeconds: 0.25,
    pantSeconds: 1.1,
  },
  /**
   * Her salvo: she turns her back on Seven for `rearSeconds`, then her shots fly one each `shotGapSeconds` at Seven, from
   * the tip of her sting (`sting` behind her middle). Five shots fly in a fan `spread` apart.
   */
  salvo: {
    rearSeconds: 0.55,
    shotGapSeconds: 0.13,
    shotSpeed: 480,
    shotRadius: 11,
    spread: 0.16,
    sting: 70,
    afterSeconds: 0.45,
  },
  lootClumps: 14,
};

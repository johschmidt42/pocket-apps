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
export type GiantCutterAttack = "throw" | "whirl";

/** One phase of the giant leafcutter. */
export type GiantCutterPhase = {
  /** The phase starts when her hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Her attacks, in this order, again and again. */
  attacks: readonly GiantCutterAttack[];
  /** Before each attack she glides to a new place on her line in this time. */
  glideSeconds: number;
  /** Her throw: this many leaf blades in one volley, and this many volleys one after the other. */
  blades: number;
  volleys: number;
  /** Her whirl: this many pieces of leaf circle around her. Twice as many fly off at its end. */
  pieces: number;
};

/**
 * The giant leafcutter ("Riesen-Blattschneiderin"): a prototype of a mini boss for the gardens of fungus of the ant nest.
 * A soldier of the leafcutter ants: a huge head with jaws as sharp as scissors. In her entrance she sits on a big pile
 * of cut leaves. She hovers on a line near the top and glides from place to place on it before each attack. Her
 * attacks:
 * - "throw": she fans out sharp leaf blades in her jaws, and a mark shows on the floor at the place of Seven (the
 *   warning). Then she throws them: they fly in arcs from both sides, spin, and meet at the mark (`LEAF_BLADE`). Two
 *   volleys come one after the other. Then she whets her blunt jaws: her weak spot.
 * - "whirl" (from phase 2 on): she spins: pieces of leaf circle around her, and she sweeps down and across the whole
 *   field at the height of Seven. Her ring catches each shot. At the end twice as many pieces fly off, and she is dizzy
 *   for a moment: her weak spot. Then she flies back to her line.
 * All lengths are in field units, all times in seconds.
 */
export const GIANT_CUTTER = {
  /** Her body is about 180 units wide: the circle covers her head and her middle. */
  radius: 80,
  hitPoints: 1625,
  entrySeconds: ARRIVAL.seconds,
  /** She sits on her pile of cut leaves near the top edge and cuts a leaf, then she sees Seven. */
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
  /** Her jaws are this far under her middle. The cry and the blades come out of them. */
  mouthY: -30,
  /** She stays this far from the side edges. */
  edge: 220,
  /** The part of the damage that she takes on her weak spot, and else (her head is armor). */
  openDamage: 1.5,
  closedDamage: 0.6,
  /** Her glide: at least `least` to the side, and she bobs `bob` up and down. */
  glide: { least: 280, bob: 6, bobPerSecond: 0.5 },
  phases: {
    1: { from: 1, attacks: ["throw", "throw"], glideSeconds: 1, blades: 4, volleys: 2, pieces: 6 },
    2: {
      from: 2 / 3,
      attacks: ["whirl", "throw", "throw"],
      glideSeconds: 0.85,
      blades: 5,
      volleys: 2,
      pieces: 8,
    },
    3: {
      from: 1 / 3,
      attacks: ["whirl", "throw", "throw"],
      glideSeconds: 0.7,
      blades: 6,
      volleys: 2,
      pieces: 10,
    },
  } satisfies Record<1 | 2 | 3, GiantCutterPhase>,
  /**
   * Her throw: she fans out her blades for `windSeconds` (`nextWindSeconds` for the next volley), while the mark shows at
   * the place of Seven. Then the blades fly. The outer blades start `bend` (radians) to the side of the straight way.
   * After the last volley, she whets her jaws for `whetSeconds`: her weak spot.
   */
  throw: {
    windSeconds: 0.8,
    nextWindSeconds: 0.55,
    bend: 0.95,
    afterSeconds: 0.45,
    whetSeconds: 1,
    markRadius: 70,
  },
  /**
   * Her whirl: she spins for `spinSeconds` while the ring of pieces grows to `reach` (the ring turns `turnsPerSecond`).
   * Then she sweeps through the field at `speed` on average: down to her side of the field (`sweepX` from the middle),
   * at `above` over the height of Seven (no lower than `lowest`, no higher than `highest`), and across the whole field
   * to the other side. While her ring turns, it catches each shot of Seven: nothing hurts her. At the end, twice as many
   * pieces as in the ring fly off at `flySpeed`, she is dizzy for `dizzySeconds`, and she flies back to her line in
   * `backSeconds`.
   */
  whirl: {
    spinSeconds: 0.6,
    reach: 170,
    pieceRadius: 20,
    flyRadius: 17,
    turnsPerSecond: 0.8,
    speed: 720,
    sweepX: 600,
    above: 40,
    lowest: -260,
    highest: 120,
    flySpeed: 280,
    dizzySeconds: 1.1,
    backSeconds: 1,
  },
  /** At her death, this many clumps of pollen. */
  lootClumps: 14,
};

/** The leaf blades of the giant leafcutter. They come only when she throws them: their group has none at the start. */
export type LeafBladeGroup = {
  count: number;
};

/**
 * A sharp leaf blade that the giant leafcutter throws. It flies at `speed` on an arc through the mark at the place of
 * Seven: it turns at a fixed rate until it passed the mark, and it turns on a little more (`overturn` of its turn so
 * far). Then it flies straight and leaves the field. It spins. Its body hurts Seven. Two stones tear it. All lengths are
 * in field units, all times in seconds.
 */
export const LEAF_BLADE = {
  radius: 20,
  hitPoints: 16,
  speed: 500,
  overturn: 1,
  /** It spins this many turns in a second. */
  spin: 2.2,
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
 * she sprints at him in straight lines across the whole field. Her attacks:
 * - "sprint": she crouches and aims: a row of glowing chevrons runs ahead of her along the lane, from edge to edge,
 *   through the place of Seven. Then she shoots along it, her sting first, and out of the field. She turns out of sight
 *   and comes back in at the same edge for the next sprint: 2, 3 and 3 sprints in her phases. After the last sprint she
 *   comes in over the top edge to a place away from Seven, shoots a salvo from her sting at him, and pants there: her
 *   weak spot. Her body still hurts then, but she is far from Seven, near the top.
 * - "salvo": she turns her back on Seven and shoots fast drops of venom from her sting at him.
 * - Her rage: the less life she has, the faster she gets (`rage`).
 * Her sting hurts more than other bodies: a touch costs `stingSpots` spots. All lengths are in field units, all times in
 * seconds.
 */
export const BULLET_ANT = {
  radius: 62,
  /**
   * The first mini boss of chapter 1 (61.0): with 1150 hit points, the bot with the fire power 2 wins in about 67 s and
   * keeps about 4 spots (the seed cracker: 68 s, 1.5 spots), with the fire power 1 in about 77 s. With 1400, the fight
   * took 75 s and 94 s. The bot dodges each sprint: for a human, the sprints are more danger.
   * Since 105.0, she has 15 % less life (the user, 2026-12-26).
   */
  hitPoints: 978,
  entrySeconds: ARRIVAL.seconds,
  /**
   * She lurks in her burrow, a dark hole in the floor of the tunnel near the top edge: only her feelers and her evil
   * eyes show. The hole comes with the ground. She sees Seven, bursts out of it (clods of earth fly), and cries out. The
   * hole stays on the floor for the fight.
   */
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
   * `keep` from her body, except while she aims and sprints (then it gets out of her lane).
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
    1: { from: 1, attacks: ["sprint", "salvo", "sprint"], stalkSeconds: 1, sprints: 3, shots: 5 },
    2: { from: 2 / 3, attacks: ["sprint", "salvo"], stalkSeconds: 0.9, sprints: 4, shots: 6 },
    3: {
      from: 1 / 3,
      attacks: ["sprint", "sprint", "salvo"],
      stalkSeconds: 0.7,
      sprints: 4,
      shots: 8,
    },
  } satisfies Record<1 | 2 | 3, BulletAntPhase>,
  /**
   * Her sprint: she aims for `aimSeconds` (`nextAimSeconds` for the next sprint in a row; never less than
   * `leastAimSeconds` in her rage). Her lane follows Seven until `lockSeconds` before the end of her aim: then it locks
   * (the chevrons flash). Then she sprints at `speed` through the place of Seven until she is `out` beyond an
   * edge of the field. Out of sight she turns, and in `turnSeconds` she comes back in at the same edge, `inset` inside it,
   * for the next sprint. After the last sprint she comes in over the top edge in `returnSeconds` to her place to pant:
   * at the height `pantY`, `pantSide` to the side of the middle, on the side away from Seven. There she shoots her
   * salvo, and then she pants for `pantSeconds`.
   */
  sprint: {
    aimSeconds: 0.7,
    nextAimSeconds: 0.5,
    leastAimSeconds: 0.4,
    lockSeconds: 0.3,
    speed: 1500,
    out: 150,
    inset: 40,
    turnSeconds: 0.45,
    returnSeconds: 1,
    pantY: 250,
    pantSide: 380,
    pantSeconds: 1.4,
  },
  /**
   * Her salvo: she turns her back on Seven for `rearSeconds`, then her shots fly one each `shotGapSeconds` at Seven, from
   * the tip of her sting (`sting` behind her middle). Five shots fly in a fan `spread` apart.
   */
  salvo: {
    rearSeconds: 0.55,
    shotGapSeconds: 0.13,
    shotSpeed: 620,
    shotRadius: 11,
    spread: 0.16,
    sting: 70,
    afterSeconds: 0.45,
  },
  lootClumps: 14,
};

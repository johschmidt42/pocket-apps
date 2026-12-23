import type { PhaseNumber } from "../content/enemies.ts";
import type { KnightAttack, KnightPlateName, KnightStep } from "../content/greenknight.ts";
import type { BossParts, EnemyBase, FloorWay, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `greenknight`, his squires and his shield.

/** One plate of his armor: the damage that it took, and true after it broke off. */
export type KnightPlate = { wear: number; broken: boolean };

/** A crack in the disc of the sunflower: a landing left it. It goes after `ticks`. */
export type KnightCrack = { x: number; y: number; ticks: number };

/** An edge of the field: he rides out over it, and comes back from there. */
export type KnightEdge = "top" | "bottom" | "left" | "right";

/** The lane of a ride: where his middle starts, and its fixed direction. */
export type KnightLane = { x: number; y: number; aimX: number; aimY: number };

/** The Green Knight: the boss of chapter 7. See `GREEN_KNIGHT` in `content/greenknight.ts` and `sim/greenknight.ts`. */
export type GreenKnight = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "greenknight";
    /**
     * - "waiting": out of the picture, before his start.
     * - "entering": the disc comes with the ground, his shadow falls over it, and he lands. Nothing hurts him.
     * - "noticing": he folds his wings, and his head turns to Seven. Nothing hurts him.
     * - "greeting": he salutes Seven before the fight. Nothing hurts him.
     * - "roaring": his first cry. Nothing hurts him.
     * - "raging": his cry of rage at the start of each next phase. Nothing hurts him.
     * - "guarding": he paces at his stand, his head to Seven.
     * - "saluting": his lances cross and open: a large attack comes.
     * - "leveling": his lances sink, and the lane of his ride shows: the warning.
     * - "riding": he charges along his lane, and out of the field.
     * - "wheeling": he turns round out of the field.
     * - "returning": he comes in from a side, tired.
     * - "tumbling": a crack caught his foot: he turns over in the air.
     * - "fallen": he lies flat on the disc: a weak moment.
     * - "crouching": his hind legs fold: a leap comes.
     * - "soaring": he is up in the air. His shadow hunts Seven and stops, and he falls down on it.
     * - "landed": he gets up after a leap.
     * - "hopping": a small leap to another place.
     * - "winding": his tail points to Seven, and the arc of his sword shows: the warning.
     * - "swinging": his sword swings through the arc.
     * - "stuck": his sword sticks in the disc for a moment.
     * - "reeling": stones threw his sword back, or his shield broke: a weak moment.
     * - "lifting": his wings go up for his song.
     * - "singing": he rubs his wings: fences of sound come.
     * - "calling": he calls his squires.
     * - "aiming": he aims his shield.
     * - "kneeling": he has no breath left after his tourney: a weak moment.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "greeting"
      | "roaring"
      | "raging"
      | "guarding"
      | "saluting"
      | "leveling"
      | "riding"
      | "wheeling"
      | "returning"
      | "tumbling"
      | "fallen"
      | "crouching"
      | "soaring"
      | "landed"
      | "hopping"
      | "winding"
      | "swinging"
      | "stuck"
      | "reeling"
      | "lifting"
      | "singing"
      | "calling"
      | "aiming"
      | "kneeling";
    /** The number of his attacks in this phase, and the attack that runs now. */
    attacks: number;
    next: KnightAttack | null;
    /** The steps of his joust that are still to come after the one that runs now. */
    steps: KnightStep[];
    /** The direction of his body (a unit vector): his head is there. */
    aimX: number;
    aimY: number;
    /** The turn of his head from his axis (radians, more: to his left): it follows Seven. */
    head: number;
    /** How high he is, from 0 (on the disc) to 1 (out of the picture). */
    air: number;
    /** The side to which he paces and from which his sword swings. */
    side: Side;
    /** The lane of his ride, or of the throw of his shield, while it shows and runs. */
    lane: KnightLane | null;
    /** The edge over which he left the field. */
    edge: KnightEdge;
    /** The way since the last pair of seeds that his feet threw up. */
    spurWay: number;
    /** The direction from his middle to the middle of the arc of his sword (radians), and the swings still to come. */
    swingAt: number;
    swingsLeft: number;
    /** The damage of the stones on his blade in this swing. */
    parried: number;
    /** The fences that he sang so far, and the gate of the last one. */
    fired: number;
    gate: number;
    /** The rings of seeds that are still to come from the last landing, the ticks to the next one, and its place. */
    ringsLeft: number;
    ringTicks: number;
    ringX: number;
    ringY: number;
    /** His armor. */
    plates: Record<KnightPlateName, KnightPlate>;
    /** The part that the last hit found, and its force: `wearKnight()` takes it. */
    hitPart: KnightPlateName | "sword";
    hitForce: number;
    /** The cracks in the disc. */
    cracks: KnightCrack[];
  };

/** One of his squires. See `KNIGHT_SQUIRE` and `sim/greenknight-court.ts`. */
export type KnightSquire = EnemyBase & {
  kind: "knightsquire";
  /** - "hopping": it is on its way in the air. - "saluting": it salutes one time. - "resting": it sits. */
  state: "waiting" | "hopping" | "saluting" | "resting";
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  aimX: number;
  aimY: number;
  /** How high it is in its leap, from 0 to 1. */
  air: number;
  /** True after its salute. */
  greeted: boolean;
};

/** His shield. See `KNIGHT_SHIELD` and `sim/greenknight-court.ts`. */
export type KnightShield = EnemyBase & {
  kind: "knightshield";
  /**
   * - "held": he holds it in front of him. - "stowed": it is on his back, and no weapon finds it. - "flying": it flies and
   * bounces. - "homing": it comes back.
   */
  state: "waiting" | "held" | "stowed" | "flying" | "homing";
  /** Its direction: his direction while he holds it, its flight in the throw. */
  aimX: number;
  aimY: number;
  /** The bounces of this throw so far. */
  bounces: number;
  /** Its turn around itself in the throw, in radians. */
  spin: number;
};

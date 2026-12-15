import type { PhaseNumber } from "../content/enemies.ts";
import type { BossParts, EnemyBase } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `antqueen` and its things.

/**
 * The queen of the ants: a boss. See `ANT_QUEEN` in `content/enemies.ts` and `sim/antqueen.ts`.
 */
export type AntQueen = EnemyBase &
  BossParts<PhaseNumber> & {
    kind: "antqueen";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": her carriers bring her in from the top edge. Nothing hurts her.
     * - "roaring": she rears up and cries out. Nothing hurts her.
     * - "flying": her carriers fly her to her next place. Her armor takes most of the damage.
     * - "idle": at her place, she waits for her next attack.
     * - "bending": she bends her back part forward: acid comes. Its skin is open: the weak spot.
     * - "spraying": she sprays a sweep of acid drops. Its skin is still open.
     * - "swelling": her back part swells: a ring of acid comes. Its skin is open.
     * - "bursting": her back part bursts out one or two rings of acid drops.
     * - "aiming": she shakes and aims at Seven: a ram comes. Before a smash (`smashLeft`), a mark on the floor shows
     *   where she stops.
     * - "ramming": her carriers ram her through the field in a straight line.
     * - "halting": in her smash, she stopped at the mark: her back part swells. Its skin is open.
     * - "blasting": in her smash, her back part bursts out a ring of acid. Then she rams on.
     * - "winding": her back part swells for her whirl: three faint lines show where her jets start. Its skin is open.
     * - "whirling": she sprays three jets of acid that turn around her. Its skin is open.
     * - "returning": after her ram, her carriers bring her back from the bottom to her next place. First she peeks
     *   in at the bottom edge: then her body does not hurt Seven. In her flight up, it hurts him.
     * - "commanding": she cries out and commands her soldiers. Nothing hurts her.
     * - "raging": her cry of rage at the start of each new phase. Nothing hurts her.
     * - "falling": all her carriers are dead: she falls out of the field at the bottom. Her body does not hurt Seven.
     * - "away": she is out of the field for a moment. Nothing hurts her.
     * - "rising": four new carriers bring her back from the bottom to her next place, as in "returning": first she
     *   peeks in, then her body hurts Seven in her flight up.
     */
    state:
      | "waiting"
      | "entering"
      | "roaring"
      | "flying"
      | "idle"
      | "bending"
      | "spraying"
      | "swelling"
      | "bursting"
      | "aiming"
      | "ramming"
      | "halting"
      | "blasting"
      | "winding"
      | "whirling"
      | "returning"
      | "commanding"
      | "raging"
      | "falling"
      | "away"
      | "rising";
    /** The ticks to her next attack, and the number of her attacks in this phase: her next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The direction of the middle of her sweep of acid (radians), and the drops of the sweep or the rings so far. */
    sprayAngle: number;
    sprayed: number;
    /** The number of soldiers that she sent: the places of her next soldiers follow it. */
    sent: number;
    /** The number of times that she called ants in this phase: the kind of her next ants follows it. */
    squads: number;
    /** The ticks until she calls her next ants. They run only while none of her ants lives. */
    squadTicks: number;
    /** The ticks since she called her last ants: after some time, she calls more, also while some of them live. */
    squadAge: number;
    /** The ticks that she still waits over the field for her court before her entrance (only in her hall). */
    gatherTicks: number;
    /** True in her hall: she comes out of the tunnel of the hill, not in from the top edge. */
    fromHill: boolean;
    /**
     * Her height over the floor, as a part of the height of her flight: 1, less while she comes up out of the tunnel,
     * 0 while she is in it. The picture draws her and her carriers smaller, and her carriers nearer to her.
     */
    rise: number;
    /**
     * Her tilt with her cap, in radians around the axis to the camera: more than 0 is to the left (counterclockwise).
     * Her carriers keep to the rim of the tilted cap.
     */
    tilt: number;
    /** The number of her places so far: her next place follows it. */
    places: number;
    /** Her flight: from this point to her place, in `flightTicks`. Her sway comes on top. */
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    flightTicks: number;
    /** The direction of her ram (a unit vector). */
    aimX: number;
    aimY: number;
    /** In the aim and the ram of her smash: the field units of her ram until she stops at the mark. Else null. */
    smashLeft: number | null;
    /** The number of her whirls so far: her jets turn to the left and to the right by turns. */
    whirls: number;
    /**
     * What she did when her cry of rage came: after the cry, she goes on with it. `null`: she flies on to her next
     * place.
     */
    rageFrom: "ramming" | "falling" | null;
    /** The ticks to the next drop of acid that falls from her in a flight. */
    dripTicks: number;
    /** For each place at the rim of her cap: the ticks until a new carrier comes, while the place is empty. */
    replaceTicks: number[];
  };

/** A carrier of the queen of the ants. See `BEARER` in `content/enemies.ts` and `sim/bearers.ts`. */
export type Bearer = EnemyBase & {
  kind: "bearer";
  /**
   * - "arriving": it comes for a dead carrier: it flies in from the top to its place at the rim of her cap.
   * - "carrying": it carries her at its place.
   * - "rushing": it carries her while she aims and rams: its wings beat faster.
   * - "fleeing": she is dead: it flies up and away.
   */
  state: "arriving" | "carrying" | "rushing" | "fleeing";
  /** Its place at the rim of her cap: the index in `BEARER.slots`. */
  slot: number;
  /** True while nothing hurts her (her entrance and her cries): then nothing hurts her carriers either. */
  shielded: boolean;
  /** True while her body does not hurt Seven: then the bodies of her carriers do not hurt him either. */
  harmless: boolean;
  /** A carrier that arrives flies from here to its place in `arriveTicks`. */
  fromX: number;
  fromY: number;
  arriveTicks: number;
  /** Her height (`AntQueen.rise`): the carrier lifts her, at the same height. */
  rise: number;
};

/** A soldier of the queen of the ants. See `SOLDIER` in `content/enemies.ts` and `sim/soldiers.ts`. */
export type Soldier = EnemyBase & {
  kind: "soldier";
  /**
   * - "waiting": it waits in the queen for its turn to fly out.
   * - "out": it flies out of the queen to its place over the field.
   * - "aiming": it waits at its place and aims at Seven.
   * - "diving": it dives in a straight line.
   * - "returning": out of the field at the bottom, it comes back from the top to a new place.
   */
  state: "waiting" | "out" | "aiming" | "diving" | "returning";
  /** Where it flies from, and to its place. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The direction of its dive, as a vector of length 1. */
  aimX: number;
  aimY: number;
  /** The number of its dives: its next place follows it. */
  dives: number;
};

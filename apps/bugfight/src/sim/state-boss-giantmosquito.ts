import type { PhaseNumber } from "../content/enemies.ts";
import type { Pitch } from "../content/giantmosquito.ts";
import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `giantmosquito` and its things.

/**
 * One mark of the needle of the giant mosquito on the water (`sim/mosquito-stabs.ts`). It strikes `at` ticks after it came,
 * and hurts for a moment. `kind`: a "stab" of her alone can stick in a leaf. A "stitch" of her seams and the stabs of the
 * "dance" in the mist tear the leaf. `slot`: the place of the dancer that strikes here (0 for the others).
 */
export type NeedleMark = {
  x: number;
  y: number;
  ticks: number;
  at: number;
  kind: "stab" | "stitch" | "dance";
  slot: number;
};

/** A ring of her whine (`sim/mosquito-song.ts`). `gap`: the angle of the middle of its gap. */
export type SongRing = {
  x: number;
  y: number;
  radius: number;
  pitch: Pitch;
  gap: number;
  /** The point at the height `gapY` to which its gap looks. */
  gapX: number;
  /** True if her mirror image sang it. */
  echo: boolean;
};

/**
 * A leaf of a water lily that drifts through her arena. `sinkTicks`: 0, or the ticks since it began to sink. `hole`: the
 * place of the hole of her needle, from its middle, or null.
 */
export type LilyPad = {
  id: number;
  x: number;
  y: number;
  speedX: number;
  ticks: number;
  sinkTicks: number;
  hole: { x: number; y: number } | null;
};

/** The place of a dancer in the mirror: one of four in a row. It flies from `from` to `slot` in an arc to `bow`. */
export type MirrorPlace = { slot: number; from: number; bow: 1 | -1 };

/**
 * The giant mosquito: the boss of chapter 4. See `GIANT_MOSQUITO` in `content/giantmosquito.ts` and `sim/giantmosquito.ts`.
 */
export type GiantMosquito = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "giantmosquito";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she is not there. Only her mirror image glides through the moon and waits in it. Nothing hurts her.
     * - "descending": she comes down out of the dark and unfolds her legs. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of each next phase. Nothing hurts her.
     * - "hovering": she floats over Seven and waits for her next attack.
     * - "aiming": the mark of her next stab shows. She hovers over it.
     * - "striking": she plunges, and her needle is in the water.
     * - "stuck": her needle sticks in a leaf of a water lily: a weak moment.
     * - "returning": she flies back to her line.
     * - "opening": her sheath bends back, and her six needles open.
     * - "shooting": her needles flew.
     * - "gathering": she flies to the side from which she glides over the water.
     * - "gliding": she glides over the water and lays her rafts.
     * - "raising": her legs open as a fan.
     * - "slapping": her legs slap on the water, one after the other.
     * - "breathing": she breathes in (and flies to her side, in a duet).
     * - "singing": a tone after the other comes out of her wings.
     * - "misting": the mist rises. Nothing hurts her while she becomes four.
     * - "dancing": she and her doubles change places.
     * - "posing": the marks of all four show.
     * - "thrusting": all four stab at the same time.
     * - "dizzy": Seven found the real one: a weak moment.
     * - "sinking": she flies to the moon in the water.
     * - "drinking": she drinks its light. Her belly fills.
     * - "spilling": she lost all that she drank: a weak moment.
     * - "threading": the rows of her seams show, and she flies to their start.
     * - "sewing": she sews one row after the other.
     * - "panting": she is out of breath after her seams: a weak moment.
     */
    state:
      | "waiting"
      | "entering"
      | "descending"
      | "roaring"
      | "raging"
      | "hovering"
      | "aiming"
      | "striking"
      | "stuck"
      | "returning"
      | "opening"
      | "shooting"
      | "gathering"
      | "gliding"
      | "raising"
      | "slapping"
      | "breathing"
      | "singing"
      | "misting"
      | "dancing"
      | "posing"
      | "thrusting"
      | "dizzy"
      | "sinking"
      | "drinking"
      | "spilling"
      | "threading"
      | "sewing"
      | "panting";
    /** The ticks to her next attack, and the number of her attacks in this phase: her next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The stabs, the volleys, the rafts, the fans, the tones or the patterns of this attack that came so far. */
    fired: number;
    /** The direction of her head and of her needle (a unit vector). */
    aimX: number;
    aimY: number;
    /** The time of her sway: it runs only while she hovers. */
    swayTicks: number;
    /** The marks of her needle on the water. */
    marks: NeedleMark[];
    /** The leaves of the water lilies, the ticks until the next one comes, and the number of leaves so far. */
    pads: LilyPad[];
    padTicks: number;
    padCount: number;
    /** The point to which her needles fly, or the side from which she glides or sings (its sign). */
    markX: number;
    markY: number;
    /** The rings of her whine, the ticks to the next tone, and the point to which the last gap looks. */
    rings: SongRing[];
    toneTicks: number;
    gapX: number;
    /** The height of her line. */
    homeY: number;
    /** Her place in the row of the mirror, and the damage that she took since the dance began. */
    place: MirrorPlace;
    found: number;
    /** The light of the moon in her belly, from 0 to 1. */
    belly: number;
    /** The hit points that she got back in this drink. */
    healed: number;
    /** The hits on her full belly: at a limit, she spills all. */
    spill: number;
    /** The spots that her needle stole from Seven. */
    stolen: number;
  };

/** One of her doubles. See `MOSQUITO_DOUBLE` and `sim/mosquito-brood.ts`. */
export type MosquitoDouble = EnemyBase & {
  kind: "mosquitodouble";
  /** - "fading": the mist takes it away: it is gone in a moment, and it hurts nobody. The others are as for her. */
  state: "waiting" | "dancing" | "posing" | "thrusting" | "fading";
  place: MirrorPlace;
  aimX: number;
  aimY: number;
};

/** A raft of eggs. See `EGG_RAFT`. */
export type EggRaft = EnemyBase & {
  kind: "eggraft";
  /** - "falling": it drops out of her onto the water. - "swimming": it swims and trembles more and more. */
  state: "waiting" | "falling" | "swimming";
  /** The speed of its drift, and how far it turned. */
  speedX: number;
  turn: number;
};

/** A larva of a mosquito. See `WRIGGLER`. */
export type Wriggler = EnemyBase & {
  kind: "wriggler";
  /** - "swimming": it jerks through the water, deep down. - "hanging": it hangs under the surface and breathes. */
  state: "waiting" | "swimming" | "hanging";
  /** Its way through the water. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  aimX: number;
  aimY: number;
};

/** A young mosquito. See `HATCHLING`. */
export type Hatchling = EnemyBase & {
  kind: "hatchling";
  /**
   * - "drying": it stands on its old skin on the water and dries its wings. - "rising": it flies up. - "aiming": it turns
   * to Seven. - "warning": it holds still and blinks. - "stinging": it flies along its line.
   */
  state: "waiting" | "drying" | "rising" | "aiming" | "warning" | "stinging";
  fromY: number;
  aimX: number;
  aimY: number;
};

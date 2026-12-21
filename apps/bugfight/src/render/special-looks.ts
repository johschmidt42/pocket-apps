import type { Group } from "three";
import type { SpecialWeapon } from "../content/weapons.ts";
import type { SpecialShot } from "../sim/state.ts";
import { BALSAM_LOOK } from "./balsam-look.ts";
import { BERRIES_LOOK } from "./berries-look.ts";
import { CORK_LOOK } from "./cork-look.ts";
import { DOLL_LOOK } from "./doll-look.ts";
import { FUNNEL_LOOK, SPRING_LOOK } from "./garden-tool-looks.ts";
import type { Burst } from "./particles.ts";
import { ROCKET_LOOK } from "./rocket-look.ts";
import { SILK_LOOK } from "./silk-look.ts";

/**
 * The look of each special weapon, in one record: its flight, its burst, its particles and the shake of the screen.
 * The record connects the special weapons to the parts of the picture that all of them share: `specials-view.ts`
 * (the shots in their flight), `special-bursts-view.ts` (the bursts), `effects.ts` (the particles and the shake) and
 * the hold of the game in `game/game.ts`. Each special weapon has its own file: `rocket-look.ts`,
 * `silk-look.ts`, `berries-look.ts`, `balsam-look.ts`, `cork-look.ts` and `doll-look.ts`.
 *
 * A new special weapon needs its own file and its entry here. The compiler shows a missing entry and each missing
 * field.
 */

/** The look of the shots of one special weapon in their flight, for one view. It owns its geometries and materials. */
export type FlightLook = {
  /**
   * Adds the parts of one shot to its picture, for example the flame of the rocket. `holder` stands at the place of
   * the shot, and `spin` holds the figure. Returns the move of the picture for each frame. `time` is the age of the
   * shot in seconds.
   */
  dress: (holder: Group, spin: Group) => (shot: SpecialShot, alpha: number, time: number) => void;
  dispose: () => void;
};

/** One burst in the picture. `move` gets the age of the burst in seconds and returns false at its end. */
export type BurstPicture = {
  group: Group;
  move: (seconds: number) => boolean;
  dispose: () => void;
};

/** The look of the bursts of one special weapon, for one view. It owns its geometries. */
export type BurstLook = {
  /** Makes a new burst at this place. */
  add: (x: number, y: number) => BurstPicture;
  dispose: () => void;
};

/** Particles behind a shot in its flight: this many per second, this far behind its middle. */
export type Trail = { burst: Burst; perSecond: number; behind: number };

/**
 * The look of one special weapon. Each field is required: the author of a new special weapon decides each one. `null`
 * means that the weapon has nothing special there.
 */
export type SpecialLook = {
  /** Makes the look of the flight for a new view of the shots. The figure of the shot is in `models/specials.ts`. */
  flight: () => FlightLook;
  /** Makes the look of the burst for a new view of the bursts. */
  burst: () => BurstLook;
  /** The particles when Seven fires the shot, at his head. `null` for a shot without them. */
  launch: Burst | null;
  /** The particles behind the shot in its flight, in this order. */
  trail: readonly Trail[];
  /** The particles of the burst, in this order. */
  burstParticles: readonly Burst[];
  /** The trauma of the screen at the burst: 0 is calm, 1 is the strongest shake. */
  trauma: number;
};

export const SPECIAL_LOOKS: Record<SpecialWeapon, SpecialLook> = {
  rocket: ROCKET_LOOK,
  silk: SILK_LOOK,
  berries: BERRIES_LOOK,
  balsam: BALSAM_LOOK,
  cork: CORK_LOOK,
  doll: DOLL_LOOK,
  spring: SPRING_LOOK,
  funnel: FUNNEL_LOOK,
};

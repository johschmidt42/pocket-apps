import { Group } from "three";
import type { PrimaryWeapon, SpecialWeapon } from "../content/weapons.ts";
import { ARMORY } from "../models/armory.ts";
import {
  BALSAM_TWIG_FIGURE,
  BERRY_TWIG_FIGURE,
  CORK_BOTTLE_FIGURE,
  SPECIAL_FIGURES,
} from "../models/specials.ts";
import type { Figure } from "../models/model.ts";
import { FIELD } from "../sim/field.ts";
import { createStand } from "./figure-stand.ts";
import { LAYER } from "./stage.ts";

/** The figure of each special weapon on its stand: a whole twig of snowberries or of the touch-me-not, not one berry, and the bottle of the cork. */
const STANDS: Record<SpecialWeapon, Figure> = {
  ...SPECIAL_FIGURES,
  berries: BERRY_TWIG_FIGURE,
  balsam: BALSAM_TWIG_FIGURE,
  cork: CORK_BOTTLE_FIGURE,
};

/** The weapons that the setup screen shows: the primary weapon and the special weapon. */
export type Armory = { primary: PrimaryWeapon; special: SpecialWeapon };

/**
 * The weapons of the next game on the setup screen: under the panel, in the place of Seven. The primary weapon is big,
 * and the special weapon is smaller beside it. They turn slowly, as on a stand in a shop. When the player chooses
 * another weapon, the new one pops into the picture.
 */
export type ArmoryView = {
  object: Group;
  /** Shows these weapons. `null` shows nothing. */
  update: (armory: Armory | null, seconds: number) => void;
  dispose: () => void;
};

/** The bottom of the field: under the panel of the setup screen. */
const BOTTOM = -FIELD.height / 2 + 100;
/**
 * The place of each weapon and the field units that it fills in its longer direction. The primary weapon is left of
 * the middle, the special weapon right of it.
 */
const PRIMARY_STAND = { x: -50, y: BOTTOM, fill: 160 };
const SPECIAL_STAND = { x: 105, y: BOTTOM - 6, fill: 72 };
/** The turn around the upright axis, in radians per second, and the tilt to the camera. */
const TURN_SPEED = 0.9;
const TILT = -0.35;

export function createArmoryView(): ArmoryView {
  const object = new Group();
  object.name = "armory";
  object.position.z = LAYER.player;
  // The special weapon turns a little ahead of the primary weapon: the two do not show the same side.
  const primary = createStand(object, PRIMARY_STAND, {
    turnShift: 0,
    speed: TURN_SPEED,
    tilt: TILT,
  });
  const special = createStand(object, SPECIAL_STAND, {
    turnShift: 1.4,
    speed: TURN_SPEED,
    tilt: TILT,
  });
  let time = 0;

  const clear = () => {
    primary.clear();
    special.clear();
  };

  return {
    object,
    update(armory, seconds) {
      time += seconds;
      if (armory === null) {
        clear();
        return;
      }
      primary.update(ARMORY[armory.primary], seconds, time);
      special.update(STANDS[armory.special], seconds, time);
    },
    dispose: clear,
  };
}
